import type { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

interface CategoryData {
  name: string;
  slug: string;
  order: number;
  movies: string[];
}

export async function seedPrenom2(
  prisma: PrismaClient,
  seasonYear: number,
  categoriesPath = path.join(__dirname, '..', 'prenom2-categories.json'),
) {
  const categories: CategoryData[] = JSON.parse(fs.readFileSync(categoriesPath, 'utf-8'));

  console.log(`\nSeeding Prenom 2.0 categories and movies for season ${seasonYear}...`);

  for (const categoryData of categories) {
    const category = await prisma.category.upsert({
      where: { seasonYear_slug: { seasonYear, slug: categoryData.slug } },
      update: {
        name: categoryData.name,
        order: categoryData.order,
        isPrenom2: true,
      },
      create: {
        name: categoryData.name,
        slug: categoryData.slug,
        order: categoryData.order,
        isPrenom2: true,
        seasonYear,
      },
    });
    console.log(`\nCategory: ${category.name}`);

    for (const movieName of categoryData.movies) {
      let movie = await prisma.movie.findFirst({
        where: { name: movieName, seasonYear },
      });

      if (!movie) {
        movie = await prisma.movie.create({
          data: { name: movieName, seasonYear },
        });
        console.log(`  Created movie: ${movieName}`);
      }

      await prisma.shortlistNomination.upsert({
        where: {
          categoryId_movieId: {
            categoryId: category.id,
            movieId: movie.id,
          },
        },
        update: {},
        create: {
          categoryId: category.id,
          movieId: movie.id,
        },
      });
      console.log(`  Linked: ${movieName}`);
    }
  }
}
