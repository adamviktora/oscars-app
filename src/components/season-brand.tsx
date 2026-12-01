'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export function SeasonBrand({ currentYear }: { currentYear: number }) {
  const searchParams = useSearchParams();
  const seasonYear = searchParams.get('seasonYear') ?? String(currentYear);
  const isArchive = seasonYear !== String(currentYear);

  return (
    <Link href="/" className="min-w-0">
      <h1 className="text-base sm:text-xl md:text-3xl font-bold text-gray-900 truncate">
        <span className="hidden sm:inline">
          🏆 Oscars predictions {seasonYear}{isArchive ? ' · Archiv' : ''}
        </span>
        <span className="sm:hidden">🏆 Oscars {seasonYear}</span>
      </h1>
    </Link>
  );
}
