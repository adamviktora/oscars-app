import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { isAdmin } from '@/lib/constants';
import prisma from '@/lib/prisma';
import { emitWinnerAnnounced } from '@/lib/oscar-events';
import { getWritableSeasonYear, seasonContextErrorResponse } from '@/lib/season-context';

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !isAdmin(session.user.email)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const seasonYear = await getWritableSeasonYear(request);
    const { categoryId, nominationId } = await request.json();

    if (!categoryId) {
      return NextResponse.json(
        { error: 'categoryId is required' },
        { status: 400 }
      );
    }

    const category = await prisma.category.findFirst({
      where: { id: categoryId, seasonYear },
      select: { slug: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    if (nominationId) {
      await prisma.oscarWinner.deleteMany({
        where: { categoryId, nominationId, seasonYear },
      });
    } else {
      await prisma.oscarWinner.deleteMany({
        where: { categoryId, seasonYear },
      });
    }

    emitWinnerAnnounced(category.slug);

    return NextResponse.json({ success: true });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error removing oscar winner:', error);
    return NextResponse.json(
      { error: 'Failed to remove oscar winner' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !isAdmin(session.user.email)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const seasonYear = await getWritableSeasonYear(request);
    const { categoryId, nominationId } = await request.json();

    if (!categoryId || !nominationId) {
      return NextResponse.json(
        { error: 'categoryId and nominationId are required' },
        { status: 400 }
      );
    }

    const category = await prisma.category.findFirst({
      where: { id: categoryId, seasonYear },
      select: { slug: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    const nomination = await prisma.nomination.findFirst({
      where: { id: nominationId, categoryId, seasonYear },
      select: { id: true },
    });
    if (!nomination) {
      return NextResponse.json(
        { error: 'Nomination not found in this season category' },
        { status: 404 }
      );
    }

    await prisma.oscarWinner.create({
      data: { categoryId, nominationId, seasonYear },
    });

    emitWinnerAnnounced(category.slug);

    return NextResponse.json({ success: true });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error saving oscar winner:', error);
    return NextResponse.json(
      { error: 'Failed to save oscar winner' },
      { status: 500 }
    );
  }
}
