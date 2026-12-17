import type { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

interface Prenom1MovieData {
  id: number;
  name: string;
  country?: string;
  countryId?: number;
}

export async function seedPrenom1(
  prisma: PrismaClient,
  seasonYear: number,
  moviesPath = path.join(__dirname, '..', 'movies.json'),
) {
  const movies: Prenom1MovieData[] = JSON.parse(fs.readFileSync(moviesPath, 'utf-8'));

  console.log(`\nSeeding Prenom 1.0 movies for season ${seasonYear}...`);

  for (const movie of movies) {
    let countryId: number | undefined;
    if (movie.countryId) {
      const country = await prisma.country.findUnique({
        where: { id: movie.countryId },
        select: { id: true },
      });
      if (country) countryId = country.id;
    } else if (movie.country) {
      const country = await prisma.country.upsert({
        where: { name: movie.country },
        update: {},
        create: { name: movie.country },
      });
      countryId = country.id;
    }

    const existingMovie = await prisma.movie.findFirst({
      where: { name: movie.name, seasonYear },
    });

    if (existingMovie) {
      await prisma.movie.update({
        where: { id: existingMovie.id },
        data: {
          name: movie.name,
          prenom1Order: movie.id,
          seasonYear,
          countryId,
        },
      });
    } else {
      await prisma.movie.create({
        data: {
          name: movie.name,
          prenom1Order: movie.id,
          seasonYear,
          countryId,
        },
      });
    }
    console.log(`  Added/Updated: ${movie.name}`);
  }
}
