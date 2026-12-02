import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { auth } from '@/lib/auth';
import { getCurrentSeasonYear } from '@/lib/season-context';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const submittedVotes = (payload as Record<string, unknown>).votes;
    if (!Array.isArray(submittedVotes)) {
      return NextResponse.json({ error: 'Invalid ballot' }, { status: 400 });
    }

    const votes: { candidateId: number; accept: boolean; note: string | null }[] = [];
    for (const submittedVote of submittedVotes) {
      if (
        !submittedVote ||
        typeof submittedVote !== 'object' ||
        Array.isArray(submittedVote)
      ) {
        return NextResponse.json({ error: 'Invalid ballot' }, { status: 400 });
      }

      const { candidateId, accept, note } = submittedVote as Record<string, unknown>;
      if (
        typeof candidateId !== 'number' ||
        !Number.isInteger(candidateId) ||
        typeof accept !== 'boolean' ||
        (note !== undefined && note !== null && typeof note !== 'string')
      ) {
        return NextResponse.json({ error: 'Invalid ballot' }, { status: 400 });
      }
      votes.push({
        candidateId,
        accept,
        note:
          accept || typeof note !== 'string' || !note.trim()
            ? null
            : note.trim(),
      });
    }

    const seasonYear = await getCurrentSeasonYear();
    const participation = await prisma.seasonSurveySubmission.findUnique({
      where: {
        userId_seasonYear: { userId: session.user.id, seasonYear },
      },
      select: { response: true },
    });
    if (participation?.response !== 'YES') {
      return NextResponse.json({ error: 'Voting is not available' }, { status: 403 });
    }

    const submissionResult = await prisma.$transaction(async (transaction) => {
      const candidates = await transaction.membershipCandidate.findMany({
        select: { id: true },
      });
      const submittedCandidateIds = new Set(
        votes.map(({ candidateId }) => candidateId)
      );
      if (
        candidates.length === 0 ||
        submittedCandidateIds.size !== votes.length ||
        submittedCandidateIds.size !== candidates.length ||
        candidates.some(({ id }) => !submittedCandidateIds.has(id))
      ) {
        return 'incomplete';
      }

      const previousVoteCount =
        await transaction.membershipCandidateVote.count({
          where: { userId: session.user.id },
        });
      if (previousVoteCount === candidates.length) return 'already-submitted';

      await transaction.membershipCandidateVote.deleteMany({
        where: { userId: session.user.id },
      });
      await transaction.membershipCandidateVote.createMany({
        data: votes.map(({ candidateId, accept, note }) => ({
          candidateId,
          userId: session.user.id,
          accept,
          note,
        })),
      });
      return 'submitted';
    });

    if (submissionResult === 'already-submitted') {
      return NextResponse.json(
        { error: 'Ballot has already been submitted' },
        { status: 409 }
      );
    }
    if (submissionResult === 'incomplete') {
      return NextResponse.json(
        { error: 'A vote must be provided for every candidate' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        { error: 'Ballot has already been submitted' },
        { status: 409 }
      );
    }
    console.error('Error saving candidate vote:', error);
    return NextResponse.json(
      { error: 'Failed to submit candidate ballot' },
      { status: 500 }
    );
  }
}
