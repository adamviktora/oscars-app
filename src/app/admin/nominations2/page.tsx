import prisma from '@/lib/prisma';
import { Nominations2Client } from './client';
import { getCurrentSeasonYear } from '@/lib/season-context';

export default async function AdminNominations2Page() {
  const seasonYear = await getCurrentSeasonYear();
  // Fetch all categories with their movies (only prenom2 categories)
  const categories = await prisma.category.findMany({
    where: {
      seasonYear,
      isPrenom2: true,
    },
    orderBy: { order: 'asc' },
    include: {
      shortlistNominations: {
        where: { movie: { seasonYear } },
        include: {
          movie: true,
        },
      },
      nominations: {
        where: { seasonYear },
        select: {
          movieId: true,
        },
      },
    },
  });

  // Transform data for client
  const categoriesData = categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    movies: cat.shortlistNominations.map((sn) => ({
      id: sn.movie.id,
      name: sn.movie.name,
    })),
    nominatedMovieIds: cat.nominations.map((n) => n.movieId),
  }));

  return <Nominations2Client categories={categoriesData} />;
}
