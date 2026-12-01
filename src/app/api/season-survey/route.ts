import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getCurrentSeasonYear } from '@/lib/season-context';

const VALID_RESPONSES = ['YES', 'NO_STAY', 'NO_LEAVE'] as const;

function isSeasonSurveyResponse(
  value: unknown
): value is (typeof VALID_RESPONSES)[number] {
  return (
    typeof value === 'string' &&
    VALID_RESPONSES.some((validResponse) => validResponse === value)
  );
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;
    const response = payload.response;
    const note = payload.note;

    if (!isSeasonSurveyResponse(response)) {
      return NextResponse.json({ error: 'Invalid participation response' }, { status: 400 });
    }

    if (note !== undefined && note !== null && typeof note !== 'string') {
      return NextResponse.json({ error: 'Invalid note' }, { status: 400 });
    }

    if (typeof note === 'string' && note.length > 1000) {
      return NextResponse.json(
        { error: 'Note must be 1000 characters or fewer' },
        { status: 400 }
      );
    }

    const seasonYear = await getCurrentSeasonYear();
    const normalizedNote =
      response === 'YES' || typeof note !== 'string' || !note.trim()
        ? null
        : note.trim();

    await prisma.seasonSurveySubmission.upsert({
      where: {
        userId_seasonYear: { userId: session.user.id, seasonYear },
      },
      update: { response, note: normalizedNote },
      create: {
        userId: session.user.id,
        seasonYear,
        response,
        note: normalizedNote,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving season survey response:', error);
    return NextResponse.json(
      { error: 'Failed to save participation response' },
      { status: 500 }
    );
  }
}
