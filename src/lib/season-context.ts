import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { SEASON_SURVEY_REQUIRED_FROM_YEAR } from '@/lib/constants';
import prisma from '@/lib/prisma';

export async function getCurrentSeasonYear(): Promise<number> {
  const seasons = await prisma.oscarSeason.findMany({
    where: { isCurrent: true },
    orderBy: { year: 'desc' },
    select: { year: true },
    take: 2,
  });

  if (seasons.length !== 1) {
    throw new Error(`Expected exactly one current Oscar season, found ${seasons.length}`);
  }

  return seasons[0].year;
}

export async function resolveSeasonYear(
  requestedYear?: string | string[],
): Promise<number> {
  const yearValue = Array.isArray(requestedYear) ? requestedYear[0] : requestedYear;
  const year = yearValue === undefined ? await getCurrentSeasonYear() : Number(yearValue);

  if (!Number.isInteger(year) || year < 1900 || year > 2200) {
    throw new Error('Invalid Oscar season year');
  }

  const season = await prisma.oscarSeason.findUnique({
    where: { year },
    select: { year: true },
  });

  if (!season) {
    throw new Error(`Oscar season ${year} does not exist`);
  }

  return season.year;
}

export async function getSeasonYearFromRequest(request: Request): Promise<number> {
  const url = new URL(request.url);
  const requestedYear =
    url.searchParams.get('seasonYear') ??
    url.searchParams.get('year') ??
    getRefererSeasonYear(request.headers.get('referer'));

  return resolveSeasonYear(requestedYear ?? undefined);
}

export async function getWritableSeasonYear(request: Request): Promise<number> {
  const seasonYear = await getSeasonYearFromRequest(request);
  const season = await prisma.oscarSeason.findUnique({
    where: { year: seasonYear },
    select: { isCurrent: true },
  });

  if (!season?.isCurrent) {
    throw new ArchivedSeasonError();
  }

  return seasonYear;
}

export async function ensureSeasonParticipation(
  userId: string,
  seasonYear: number,
): Promise<void> {
  await assertSeasonSurveyParticipation(userId, seasonYear);
  await prisma.userSeasonParticipation.upsert({
    where: { userId_seasonYear: { userId, seasonYear } },
    update: {},
    create: { userId, seasonYear },
  });
}

export function getSeasonSurveyParticipantWhere(
  seasonYear: number,
): Prisma.UserWhereInput {
  if (seasonYear < SEASON_SURVEY_REQUIRED_FROM_YEAR) return {};

  return {
    seasonSurveySubmissions: {
      some: { seasonYear, response: 'YES' },
    },
  };
}

export async function assertSeasonSurveyParticipation(
  userId: string,
  seasonYear: number,
): Promise<void> {
  if (seasonYear < SEASON_SURVEY_REQUIRED_FROM_YEAR) return;

  const submission = await prisma.seasonSurveySubmission.findUnique({
    where: { userId_seasonYear: { userId, seasonYear } },
    select: { response: true },
  });

  if (submission?.response !== 'YES') {
    throw new SeasonSurveyParticipationRequiredError();
  }
}

export class SeasonSurveyParticipationRequiredError extends Error {
  constructor() {
    super('A YES response is required to participate in this Oscar season');
    this.name = 'SeasonSurveyParticipationRequiredError';
  }
}

function getRefererSeasonYear(referer: string | null): string | null {
  if (!referer) return null;

  try {
    const url = new URL(referer);
    return url.searchParams.get('seasonYear') ?? url.searchParams.get('year');
  } catch {
    return null;
  }
}

export class ArchivedSeasonError extends Error {
  constructor() {
    super('Archived Oscar seasons are read-only');
    this.name = 'ArchivedSeasonError';
  }
}

export function getSeasonContextError(error: unknown): { message: string; status: number } | null {
  if (error instanceof ArchivedSeasonError) {
    return { message: error.message, status: 403 };
  }

  if (error instanceof SeasonSurveyParticipationRequiredError) {
    return { message: error.message, status: 403 };
  }

  if (error instanceof Error && error.message === 'Invalid Oscar season year') {
    return { message: error.message, status: 400 };
  }

  if (error instanceof Error && error.message.startsWith('Oscar season ')) {
    return { message: error.message, status: 404 };
  }

  return null;
}

export function seasonContextErrorResponse(error: unknown): NextResponse | null {
  const seasonError = getSeasonContextError(error);
  return seasonError
    ? NextResponse.json({ error: seasonError.message }, { status: seasonError.status })
    : null;
}
