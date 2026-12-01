import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';

const archivePages = [
  { label: 'Žebříček nominací', href: '/vysledky/nomination-leaderboard' },
  { label: 'Tipy účastníků na nominace', href: '/vysledky/nominations' },
  { label: 'Statistiky nominací', href: '/vysledky/nomination-stats' },
  { label: 'Žebříček prenominačního kola', href: '/vysledky/prenom1-leaderboard' },
  { label: 'Tipy účastníků v prenominačním kole', href: '/vysledky/prenom1' },
  { label: 'Preference filmů', href: '/vysledky/prenom1-preferences' },
  { label: 'Žebříček prenominačního kola 2.0', href: '/vysledky/prenom2-leaderboard' },
  { label: 'Výsledné zisky v prenominačním kole 2.0', href: '/vysledky/prenom2-earnings' },
  { label: 'Tipy účastníků v prenominačním kole 2.0', href: '/vysledky/prenom2' },
  { label: 'Statistiky kategorií v prenominačním kole 2.0', href: '/vysledky/prenom2-stats' },
];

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

  return (
    <div className="container mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold mb-2">Archiv Oscarů {season.year}</h2>
      <p className="text-base-content/70 mb-6">
        Výsledky archivovaného ročníku jsou pouze ke čtení.
      </p>
      <ul className="menu bg-base-200 rounded-box max-w-xl">
        {archivePages.map(({ label, href }) => (
          <li key={href}>
            <Link href={`${href}?seasonYear=${season.year}`}>{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
