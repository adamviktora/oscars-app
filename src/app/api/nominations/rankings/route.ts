import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { getSeasonYearFromRequest, seasonContextErrorResponse } from '@/lib/season-context';

// GET user's nomination rankings
export async function GET(request: NextRequest) {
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

    const seasonYear = await getSeasonYearFromRequest(request);
    const rankings = await prisma.userNominationRanking.findMany({
      where: {
        userId: session.user.id,
        nomination: { seasonYear },
      },
      select: {
        id: true,
        nominationId: true,
        ranking: true,
      },
    });

    return NextResponse.json(rankings);
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error fetching nomination rankings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch rankings' },
      { status: 500 }
    );
  }
}
