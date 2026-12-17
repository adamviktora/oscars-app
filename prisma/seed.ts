import { PrismaClient } from '@prisma/client';
import { seedPrenom1 } from './seeds/prenom1';
import { seedPrenom2 } from './seeds/prenom2';

const prisma = new PrismaClient();

type Round = 'all' | 'prenom1' | 'prenom2';

function getArgument(name: string) {
  const prefix = `--${name}=`;
  return process.argv.find((argument) => argument.startsWith(prefix))?.slice(prefix.length);
}

async function main() {
  const positionalRound = process.argv[2]?.startsWith('--') ? undefined : process.argv[2];
  const round = (getArgument('round') ?? positionalRound ?? 'prenom2') as Round;
  const seasonArgument = getArgument('season');
  const seasonYear = seasonArgument ? Number(seasonArgument) : undefined;

  if (!['all', 'prenom1', 'prenom2'].includes(round)) {
    throw new Error(`Unknown round "${round}". Use: prenom1, prenom2, or all`);
  }
  if (seasonYear !== undefined && (!Number.isInteger(seasonYear) || seasonYear <= 0)) {
    throw new Error(`Invalid season year "${seasonArgument}"`);
  }

  const season = seasonYear
    ? await prisma.oscarSeason.findUnique({ where: { year: seasonYear }, select: { year: true } })
    : await prisma.oscarSeason.findFirst({ where: { isCurrent: true }, select: { year: true } });

  if (!season) {
    throw new Error(seasonYear
      ? `Oscar season ${seasonYear} is not configured`
      : 'No current Oscar season is configured');
  }

  await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('category', 'id'), COALESCE((SELECT MAX(id) FROM category), 0) + 1, false)`;
  await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('movie', 'id'), COALESCE((SELECT MAX(id) FROM movie), 0) + 1, false)`;
  await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('shortlist_nomination', 'id'), COALESCE((SELECT MAX(id) FROM shortlist_nomination), 0) + 1, false)`;

  if (round === 'prenom1' || round === 'all') {
    await seedPrenom1(prisma, season.year);
  }
  if (round === 'prenom2' || round === 'all') {
    await seedPrenom2(prisma, season.year);
  }

  console.log('\nSeeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
