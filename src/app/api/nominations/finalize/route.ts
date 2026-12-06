import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import {
  assertSeasonSurveyParticipation,
  getWritableSeasonYear,
  seasonContextErrorResponse,
} from '@/lib/season-context';

// POST - Finalize nomination rankings submission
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
    await assertSeasonSurveyParticipation(session.user.id, seasonYear);
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        seasonParticipations: {
          where: { seasonYear },
          select: { nominationFinalSubmitted: true },
        },
      },
    });

    if (user?.seasonParticipations[0]?.nominationFinalSubmitted) {
      return NextResponse.json(
        { error: 'Already finalized' },
        { status: 400 }
      );
    }

    // Update user's final submission status
    await prisma.userSeasonParticipation.upsert({
      where: { userId_seasonYear: { userId: session.user.id, seasonYear } },
      update: { nominationFinalSubmitted: true },
      create: {
        userId: session.user.id,
        seasonYear,
        nominationFinalSubmitted: true,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error finalizing nomination rankings:', error);
    return NextResponse.json(
      { error: 'Failed to finalize' },
      { status: 500 }
    );
  }
}
