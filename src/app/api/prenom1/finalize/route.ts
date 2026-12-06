import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import {
  assertSeasonSurveyParticipation,
  getWritableSeasonYear,
  seasonContextErrorResponse,
} from '@/lib/season-context';

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const seasonYear = await getWritableSeasonYear(request);
    await assertSeasonSurveyParticipation(session.user.id, seasonYear);
    await prisma.userSeasonParticipation.upsert({
      where: { userId_seasonYear: { userId: session.user.id, seasonYear } },
      update: { prenom1FinalSubmitted: true },
      create: {
        userId: session.user.id,
        seasonYear,
        prenom1FinalSubmitted: true,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error finalizing prenom1 submission:', error);
    return NextResponse.json(
      { error: 'Failed to finalize prenom1 submission' },
      { status: 500 }
    );
  }
}
