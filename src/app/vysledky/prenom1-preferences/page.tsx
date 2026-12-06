import prisma from '@/lib/prisma';
import { Prenom1PreferencesClient } from './client';
import {
  getSeasonSurveyParticipantWhere,
  resolveSeasonYear,
} from '@/lib/season-context';

interface MovieStats {
  id: number;
  name: string;
  points: number;
  frequency: number;
  bestPosition: number; // Best (lowest) ranking position
  position: number; // Display position (can be same for ties)
}

export default async function Prenom1PreferencesPage({
  searchParams,
}: {
  searchParams: Promise<{ seasonYear?: string }>;
}) {
  const { seasonYear: requestedYear } = await searchParams;
  const seasonYear = await resolveSeasonYear(requestedYear);
  // Get all movies that are in prenom1 (have prenom1Order)
  const movies = await prisma.movie.findMany({
    where: {
      seasonYear,
      prenom1Order: { not: null },
    },
    select: {
      id: true,
      name: true,
    },
  });

  // Get all selections with ranking 1-10 from users who have finalized
  const selections = await prisma.userMovieSelectionPrenom.findMany({
    where: {
      ranking: { not: null, lte: 10 },
      movie: { seasonYear },
      user: {
        ...getSeasonSurveyParticipantWhere(seasonYear),
        seasonParticipations: {
          some: { seasonYear, prenom1FinalSubmitted: true },
        },
        email: { not: 'robinzon@skaut.cz' },
      },
    },
    select: {
      movieId: true,
      ranking: true,
    },
  });

  // Count users who finalized prenom1
  const finalizedUsersCount = await prisma.user.count({
    where: {
      ...getSeasonSurveyParticipantWhere(seasonYear),
      seasonParticipations: {
        some: { seasonYear, prenom1FinalSubmitted: true },
      },
      email: { not: 'robinzon@skaut.cz' },
    },
  });

  // Calculate points, frequency, and best position for each movie
  const movieStatsMap = new Map<
    number,
    { points: number; frequency: number; bestPosition: number }
  >();

  // Initialize all movies with 0 points, 0 frequency, and worst position (11)
  movies.forEach((movie) => {
    movieStatsMap.set(movie.id, { points: 0, frequency: 0, bestPosition: 11 });
  });

  // Calculate stats from selections
  selections.forEach((selection) => {
    const stats = movieStatsMap.get(selection.movieId);
    if (stats && selection.ranking) {
      // Points: rank 1 = 10 points, rank 2 = 9 points, ..., rank 10 = 1 point
      const points = 11 - selection.ranking;
      stats.points += points;
      stats.frequency += 1;
      // Track best (lowest) position
      if (selection.ranking < stats.bestPosition) {
        stats.bestPosition = selection.ranking;
      }
    }
  });

  // Create sorted array of movie stats (excluding movies with 0 points)
  const sortedMovies = movies
    .map((movie) => {
      const stats = movieStatsMap.get(movie.id) || {
        points: 0,
        frequency: 0,
        bestPosition: 11,
      };
      return {
        id: movie.id,
        name: movie.name,
        points: stats.points,
        frequency: stats.frequency,
        bestPosition: stats.bestPosition,
        position: 0,
      };
    })
    .filter((movie) => movie.points > 0)
    .sort((a, b) => {
      if (b.points !== a.points) {
        return b.points - a.points;
      }
      if (b.frequency !== a.frequency) {
        return b.frequency - a.frequency;
      }
      return a.bestPosition - b.bestPosition;
    });

  // Assign display positions (same position for identical stats)
  const movieStats: MovieStats[] = sortedMovies.reduce<MovieStats[]>(
    (acc, movie, index) => {
      let position = 1;
      if (index > 0) {
        const prev = acc[index - 1];
        if (
          movie.points === prev.points &&
          movie.frequency === prev.frequency &&
          movie.bestPosition === prev.bestPosition
        ) {
          position = prev.position;
        } else {
          position = prev.position + 1;
        }
      }
      acc.push({ ...movie, position });
      return acc;
    },
    []
  );

  return (
    <Prenom1PreferencesClient
      movies={movieStats}
      maxFrequency={finalizedUsersCount}
    />
  );
}
