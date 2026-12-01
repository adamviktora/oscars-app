import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { ensureSeasonParticipation, getWritableSeasonYear, seasonContextErrorResponse } from '@/lib/season-context';

interface SelectionKey {
  categoryId: number;
  movieId: number;
}

interface BatchRequest {
  toAdd: SelectionKey[];
  toRemove: SelectionKey[];
}

// POST - Batch uložení a smazání výběrů pro Prenom 2.0
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const seasonYear = await getWritableSeasonYear(request);
    await ensureSeasonParticipation(session.user.id, seasonYear);
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        seasonParticipations: {
          where: { seasonYear },
          select: { prenom2FinalSubmitted: true },
        },
      },
    });

    if (user?.seasonParticipations[0]?.prenom2FinalSubmitted) {
      return NextResponse.json(
        { error: 'Final submission already completed' },
        { status: 403 }
      );
    }

    const body: BatchRequest = await request.json();
    const { toAdd, toRemove } = body;
    const userId = session.user.id;
    const requestedCategoryIds = [...new Set([...toAdd, ...toRemove].map((item) => item.categoryId))];
    const validCategories = await prisma.category.count({
      where: { id: { in: requestedCategoryIds }, seasonYear, isPrenom2: true },
    });
    if (validCategories !== requestedCategoryIds.length) {
      return NextResponse.json({ error: 'Category not found in this season' }, { status: 404 });
    }

    // Validate: no more than 5 per category after changes
    const categoryAddCounts = new Map<number, number>();
    toAdd.forEach(item => {
      categoryAddCounts.set(item.categoryId, (categoryAddCounts.get(item.categoryId) || 0) + 1);
    });

    // Check current counts for affected categories
    for (const [categoryId, addCount] of categoryAddCounts) {
      const currentCount = await prisma.userPrenom2Selection.count({
        where: { userId, categoryId, category: { seasonYear } },
      });
      
      // Calculate how many we're removing from this category
      const removeCount = toRemove.filter(r => r.categoryId === categoryId).length;
      
      if (currentCount - removeCount + addCount > 5) {
        return NextResponse.json(
          { error: `Maximum 5 selections per category (category ${categoryId})` },
          { status: 400 }
        );
      }
    }

    // Use a transaction
    await prisma.$transaction(async (tx) => {
      // Delete selections
      for (const item of toRemove) {
        await tx.userPrenom2Selection.deleteMany({
          where: {
            userId,
            categoryId: item.categoryId,
            movieId: item.movieId,
            category: { seasonYear },
          },
        });
      }

      // Add selections
      for (const item of toAdd) {
        const movie = await tx.shortlistNomination.findFirst({
          where: {
            categoryId: item.categoryId,
            movieId: item.movieId,
            category: { seasonYear },
            movie: { seasonYear },
          },
          select: { id: true },
        });
        if (!movie) {
          throw new Error(`Movie ${item.movieId} is not shortlisted in category ${item.categoryId}`);
        }
        await tx.userPrenom2Selection.upsert({
          where: {
            userId_categoryId_movieId: {
              userId,
              categoryId: item.categoryId,
              movieId: item.movieId,
            },
          },
          update: {},
          create: {
            userId,
            categoryId: item.categoryId,
            movieId: item.movieId,
          },
        });
      }
    });

    return NextResponse.json({ 
      success: true,
      added: toAdd.length,
      removed: toRemove.length,
    });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error batch saving prenom2 selections:', error);
    return NextResponse.json(
      { error: 'Failed to save selections' },
      { status: 500 }
    );
  }
}
