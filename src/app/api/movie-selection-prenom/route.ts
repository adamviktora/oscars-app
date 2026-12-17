import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { ensureSeasonParticipation, getSeasonYearFromRequest, getWritableSeasonYear, seasonContextErrorResponse } from '@/lib/season-context';

// GET - Načíst všechny výběry aktuálního uživatele
export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const seasonYear = await getSeasonYearFromRequest(request);
    const selections = await prisma.userMovieSelectionPrenom.findMany({
      where: {
        userId: session.user.id,
        movie: { seasonYear },
      },
      include: {
        movie: true,
      },
    });

    return NextResponse.json(selections);
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error fetching movie selections:', error);
    return NextResponse.json(
      { error: 'Failed to fetch selections' },
      { status: 500 }
    );
  }
}

// POST - Uložit nebo aktualizovat výběr
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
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
          select: { prenom1FinalSubmitted: true },
        },
      },
    });

    if (user?.seasonParticipations[0]?.prenom1FinalSubmitted) {
      return NextResponse.json(
        { error: 'Final submission already completed' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { movieId, rating, ranking } = body;

    if (!movieId || !rating) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const movie = await prisma.movie.findFirst({
      where: { id: Number(movieId), seasonYear },
      select: { id: true },
    });
    if (!movie) {
      return NextResponse.json({ error: 'Movie not found in this season' }, { status: 404 });
    }

    // Upsert - vytvoř nebo aktualizuj
    const selection = await prisma.userMovieSelectionPrenom.upsert({
      where: {
        userId_movieId: {
          userId: session.user.id,
          movieId: parseInt(movieId),
        },
      },
      update: {
        rating,
        ranking: ranking ? parseInt(ranking) : null,
        updatedAt: new Date(),
      },
      create: {
        userId: session.user.id,
        movieId: parseInt(movieId),
        rating,
        ranking: ranking ? parseInt(ranking) : null,
      },
    });

    return NextResponse.json(selection);
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error saving movie selection:', error);
    return NextResponse.json(
      { error: 'Failed to save selection' },
      { status: 500 }
    );
  }
}

// DELETE - Odstranit výběr filmu
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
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
          select: { prenom1FinalSubmitted: true },
        },
      },
    });

    if (user?.seasonParticipations[0]?.prenom1FinalSubmitted) {
      return NextResponse.json(
        { error: 'Final submission already completed' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const movieId = searchParams.get('movieId');

    if (!movieId) {
      await prisma.userMovieSelectionPrenom.deleteMany({
        where: {
          userId: session.user.id,
          movie: { seasonYear },
        },
      });
      return NextResponse.json({ success: true, deletedAll: true });
    }

    await prisma.userMovieSelectionPrenom.deleteMany({
      where: {
        userId: session.user.id,
        movieId: parseInt(movieId),
        movie: { seasonYear },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error deleting movie selection:', error);
    return NextResponse.json(
      { error: 'Failed to delete selection' },
      { status: 500 }
    );
  }
}
