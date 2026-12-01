import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { getSeasonYearFromRequest, seasonContextErrorResponse } from '@/lib/season-context';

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
    const user = await prisma.userSeasonParticipation.findUnique({
      where: { userId_seasonYear: { userId: session.user.id, seasonYear } },
      select: {
        prenom1FinalSubmitted: true,
        prenom2FinalSubmitted: true,
        nominationFinalSubmitted: true,
      },
    });

    return NextResponse.json({
      prenom1FinalSubmitted: user?.prenom1FinalSubmitted ?? false,
      prenom2FinalSubmitted: user?.prenom2FinalSubmitted ?? false,
      nominationFinalSubmitted: user?.nominationFinalSubmitted ?? false,
    });
  } catch (error) {
    const seasonError = seasonContextErrorResponse(error);
    if (seasonError) return seasonError;
    console.error('Error fetching final submission status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch final submission status' },
      { status: 500 }
    );
  }
}
