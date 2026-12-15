import type { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

interface Prenom1MovieData {
  id: number;
  name: string;
}

export async function seedPrenom1(
  prisma: PrismaClient,
  seasonYear: number,
  moviesPath = path.join(__dirname, '..', 'movies.json'),
) {
  const movies: Prenom1MovieData[] = JSON.parse(fs.readFileSync(moviesPath, 'utf-8'));

  console.log(`\nSeeding Prenom 1.0 movies for season ${seasonYear}...`);

  for (const movie of movies) {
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
        },
      });
    } else {
      await prisma.movie.create({
        data: {
          name: movie.name,
          prenom1Order: movie.id,
          seasonYear,
        },
      });
    }
    console.log(`  Added/Updated: ${movie.name}`);
  }
}
