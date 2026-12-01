import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { isAdmin } from '@/lib/constants';
import prisma from '@/lib/prisma';
import { getWritableSeasonYear, seasonContextErrorResponse } from '@/lib/season-context';

export async function POST(request: NextRequest) {
  try {
    // Check if user is admin
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !isAdmin(session.user.email)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const seasonYear = await getWritableSeasonYear(request);
    const { categoryId, movieIds } = await request.json();

    if (!categoryId || !Array.isArray(movieIds)) {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      );
    }

    if (movieIds.length > 10) {
      return NextResponse.json(
        { error: 'Maximum 10 nominations allowed' },
        { status: 400 }
      );
    }

    const [category, movieCount] = await Promise.all([
      prisma.category.findFirst({ where: { id: categoryId, seasonYear }, select: { id: true } }),
      prisma.movie.count({ where: { id: { in: movieIds }, seasonYear } }),
    ]);
    if (!category || movieCount !== new Set(movieIds).size) {
      return NextResponse.json({ error: 'Category or movie not found in this season' }, { status: 404 });
    }

    // Delete existing nominations for this category
    await prisma.nomination.deleteMany({
      where: { categoryId, seasonYear },
    });

    // Create new nominations
    if (movieIds.length > 0) {
      await prisma.nomination.createMany({
        data: movieIds.map((movieId: number) => ({
          categoryId,
          movieId,
          seasonYear,
        })),
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error saving nominations:', error);
    return NextResponse.json(
      { error: 'Failed to save nominations' },
      { status: 500 }
    );
  }
}
