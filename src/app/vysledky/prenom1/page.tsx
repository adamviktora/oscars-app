import { headers } from 'next/headers';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Prenom1GuessesClient } from './client';
import {
  getSeasonSurveyParticipantWhere,
  resolveSeasonYear,
} from '@/lib/season-context';

export default async function Prenom1ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ seasonYear?: string }>;
}) {
  const { seasonYear: requestedYear } = await searchParams;
  const seasonYear = await resolveSeasonYear(requestedYear);
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // Get current user's final submission status
  const currentUser = session ? await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      seasonParticipations: {
        where: { seasonYear },
        select: { prenom1FinalSubmitted: true },
      },
    },
  }) : null;

  // Fetch all users with their ranked selections (ranking 1-10)
  const users = await prisma.user.findMany({
    where: {
      ...getSeasonSurveyParticipantWhere(seasonYear),
      email: { not: 'robinzon@skaut.cz' },
      seasonParticipations: { some: { seasonYear } },
    },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      email: true,
      seasonParticipations: {
        where: { seasonYear },
        select: { prenom1FinalSubmitted: true },
      },
      movieSelectionsPrenom: {
        where: { ranking: { not: null, lte: 10 }, movie: { seasonYear } },
        orderBy: { ranking: 'asc' },
        select: {
          ranking: true,
          movie: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  // Transform data for the client
  const usersData = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    finalSubmitted: user.seasonParticipations[0]?.prenom1FinalSubmitted ?? false,
    rankings: user.movieSelectionsPrenom.map((sel) => ({
      ranking: sel.ranking!,
      movieName: sel.movie.name,
    })),
  }));

  return (
    <Prenom1GuessesClient
      users={usersData}
      viewerFinalized={currentUser?.seasonParticipations[0]?.prenom1FinalSubmitted ?? false}
    />
  );
}
