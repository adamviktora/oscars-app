'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

const groups = [
  {
    label: 'Nominační:',
    links: [
      ['Žebříček', '/vysledky/nomination-leaderboard'],
      ['Tipy účastníků', '/vysledky/nominations'],
      ['Statistiky', '/vysledky/nomination-stats'],
    ],
  },
  {
    label: 'Prenominační:',
    links: [
      ['Tipy účastníků', '/vysledky/prenom1'],
      ['Preference filmů', '/vysledky/prenom1-preferences'],
      ['Žebříček', '/vysledky/prenom1-leaderboard'],
    ],
  },
  {
    label: 'Prenominační 2.0:',
    links: [
      ['Tipy účastníků', '/vysledky/prenom2'],
      ['Statistiky kategorií', '/vysledky/prenom2-stats'],
      ['Žebříček', '/vysledky/prenom2-leaderboard'],
      ['Výsledné zisky', '/vysledky/prenom2-earnings'],
    ],
  },
];

export function ResultsNav() {
  const searchParams = useSearchParams();
  const seasonYear = searchParams.get('seasonYear');

  return (
    <nav className="flex items-center gap-2 ml-4 flex-wrap">
      {seasonYear && (
        <span className="badge badge-warning">
          Archivní ročník {seasonYear} · pouze ke čtení
        </span>
      )}
      {groups.map((group) => (
        <div
          key={group.label}
          className="flex items-center gap-1 bg-base-200 rounded-lg px-2 py-1"
        >
          <span className="text-xs text-base-content/50 mr-1">{group.label}</span>
          {group.links.map(([label, href]) => (
            <Link
              key={href}
              href={seasonYear ? `${href}?seasonYear=${seasonYear}` : href}
              className="btn btn-ghost btn-xs"
            >
              {label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
