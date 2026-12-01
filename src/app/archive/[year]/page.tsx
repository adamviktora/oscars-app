import { notFound, redirect } from 'next/navigation';
import prisma from '@/lib/prisma';

export default async function SeasonArchivePage({
  params,
}: {
  params: Promise<{ year: string }>;
}) {
  const { year: yearParam } = await params;
  const year = Number(yearParam);
  if (!Number.isInteger(year)) notFound();

  const season = await prisma.oscarSeason.findUnique({
    where: { year },
    select: { year: true, isCurrent: true },
  });

  if (!season || season.isCurrent) notFound();

  redirect(`/vysledky/nomination-leaderboard?seasonYear=${season.year}`);
}
