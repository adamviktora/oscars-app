import { getCurrentSeasonYear, resolveSeasonYear } from '@/lib/season-context';
import { LiveResultsClient } from '@/app/live/client';

export default async function NominationLeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ seasonYear?: string }>;
}) {
  const { seasonYear: requestedYear } = await searchParams;
  const [seasonYear, currentSeasonYear] = await Promise.all([
    resolveSeasonYear(requestedYear),
    getCurrentSeasonYear(),
  ]);

  return (
    <LiveResultsClient
      isArchive={seasonYear !== currentSeasonYear}
      seasonYear={seasonYear}
    />
  );
}
