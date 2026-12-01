import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { ensureSeasonParticipation, getWritableSeasonYear, seasonContextErrorResponse } from '@/lib/season-context';

interface RankingUpdate {
  nominationId: number;
  ranking: number;
}

interface BatchRequest {
  rankings: RankingUpdate[];
}

// POST - Batch save/update nomination rankings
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
          select: { nominationFinalSubmitted: true },
        },
      },
    });

    if (user?.seasonParticipations[0]?.nominationFinalSubmitted) {
      return NextResponse.json(
        { error: 'Final submission already completed' },
        { status: 403 }
      );
    }

    const body: BatchRequest = await request.json();
    const { rankings } = body;
    const userId = session.user.id;

    if (!rankings || !Array.isArray(rankings)) {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const submittedNominationIds = rankings.map((r) => r.nominationId);
    const validNominationCount = await prisma.nomination.count({
      where: { id: { in: submittedNominationIds }, seasonYear },
    });
    if (validNominationCount !== new Set(submittedNominationIds).size) {
      return NextResponse.json({ error: 'Nomination not found in this season' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      // Delete rankings that were cleared by the user
      if (submittedNominationIds.length > 0) {
        await tx.userNominationRanking.deleteMany({
          where: {
            userId,
            nominationId: { notIn: submittedNominationIds },
            nomination: { seasonYear },
          },
        });
      } else {
        await tx.userNominationRanking.deleteMany({
          where: { userId, nomination: { seasonYear } },
        });
      }

      for (const item of rankings) {
        await tx.userNominationRanking.upsert({
          where: {
            userId_nominationId: {
              userId,
              nominationId: item.nominationId,
            },
          },
          update: {
            ranking: item.ranking,
          },
          create: {
            userId,
            nominationId: item.nominationId,
            ranking: item.ranking,
          },
        });
      }
    });

    return NextResponse.json({
      success: true,
      updated: rankings.length,
    });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error batch saving nomination rankings:', error);
    return NextResponse.json(
      { error: 'Failed to save rankings' },
      { status: 500 }
    );
  }
}
