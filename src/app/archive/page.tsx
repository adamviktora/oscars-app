import Link from 'next/link';
import prisma from '@/lib/prisma';

export default async function ArchivePage() {
  const seasons = await prisma.oscarSeason.findMany({
    where: { isCurrent: false },
    orderBy: { year: 'desc' },
    select: { year: true },
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold mb-6">Archiv ročníků Oscarů</h2>
      {seasons.length === 0 ? (
        <p className="text-base-content/70">
          Zatím zde nejsou žádné archivované ročníky.
        </p>
      ) : (
        <ul className="menu bg-base-200 rounded-box max-w-md">
          {seasons.map(({ year }) => (
            <li key={year}>
              <Link href={`/vysledky/nomination-leaderboard?seasonYear=${year}`}>
                🏆 Oscars {year}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
