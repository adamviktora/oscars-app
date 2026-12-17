import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import Link from 'next/link';
import {
  CANDIDATE_VOTING_ENABLED,
  isAdmin,
  REGISTRATION_OPEN,
} from '@/lib/constants';
import { getCurrentSeasonYear } from '@/lib/season-context';
import { Archive, Film, ListOrdered } from 'lucide-react';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { SeasonSurvey } from '@/components/season-survey';
import { CandidateVoting } from '@/components/candidate-voting';

export default async function Home() {
  const seasonYear = await getCurrentSeasonYear();
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">
            Vítejte v Oscars Predictions
          </h2>
          <p className="text-base-content/70 mb-6">
            Přihlaste se a začněte tipovat Oscary {seasonYear}!
          </p>
          {/* <div className="mb-6">
            <Link href="/live" className="btn btn-warning btn-lg">
              🏆 LIVE výsledky
            </Link>
          </div> */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center">
            <Link href="/signin" className="btn btn-outline w-full sm:w-auto">
              Přihlásit se
            </Link>
            {REGISTRATION_OPEN && (
              <Link href="/signup" className="btn btn-primary w-full sm:w-auto">
                Registrovat se
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const userIsAdmin = isAdmin(session.user.email);
  let seasonSurvey: { id: number; response: string } | null = null;
  let seasonSurveyUnavailable = false;
  let candidateVotingUnavailable = false;
  let candidateBallotSubmitted = false;
  let candidates: {
    id: number;
    name: string;
    gender: 'MALE' | 'FEMALE';
    description: string;
    ownWords: string;
    vote: boolean | null;
    note: string | null;
  }[] = [];

  try {
    seasonSurvey = await prisma.seasonSurveySubmission.findUnique({
      where: {
        userId_seasonYear: { userId: session.user.id, seasonYear },
      },
      select: { id: true, response: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      seasonSurveyUnavailable = true;
    } else {
      throw error;
    }
  }

  if (CANDIDATE_VOTING_ENABLED && seasonSurvey?.response === 'YES') {
    try {
      const [candidateRows, votes] = await Promise.all([
        prisma.membershipCandidate.findMany({
          orderBy: { id: 'asc' },
          select: {
            id: true,
            name: true,
            gender: true,
            description: true,
            ownWords: true,
          },
        }),
        prisma.membershipCandidateVote.findMany({
          where: { userId: session.user.id },
          select: { candidateId: true, accept: true, note: true },
        }),
      ]);
      candidateBallotSubmitted =
        candidateRows.length > 0 && votes.length === candidateRows.length;

      if (!candidateBallotSubmitted) {
        const voteByCandidate = new Map(
          votes.map(({ candidateId, accept, note }) => [
            candidateId,
            { accept, note },
          ])
        );
        candidates = candidateRows.map((candidate) => ({
          ...candidate,
          vote: voteByCandidate.get(candidate.id)?.accept ?? null,
          note: voteByCandidate.get(candidate.id)?.note ?? null,
        }));
      }
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2021'
      ) {
        candidateVotingUnavailable = true;
      } else {
        throw error;
      }
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-4">Vítej, {session.user.name}!</h2>
        <div className="mx-auto my-10 max-w-2xl rounded-2xl border-2 border-primary/40 bg-primary/10 p-6 shadow-lg sm:p-8">
          <h3 className="mb-6 text-2xl font-bold sm:text-3xl">
            Prenominační kola jsou tu!
          </h3>
          <div className="flex flex-col gap-6">
            <div>
              <h4 className="mb-3 font-semibold">Prenominační kolo</h4>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Link
                  href="/prenomination"
                  className="btn btn-primary btn-lg gap-3"
                >
                  <Film size={22} aria-hidden="true" />
                  Tipovat filmy
                </Link>
                <Link
                  href="/prenomination/ordering"
                  className="btn btn-primary btn-lg btn-outline gap-3"
                >
                  <ListOrdered size={22} aria-hidden="true" />
                  Seřadit TOP 10 filmů
                </Link>
              </div>
            </div>
            <div>
              <h4 className="mb-3 font-semibold">Prenominační kolo 2.0</h4>
              <Link href="/prenomination2" className="btn btn-secondary gap-2">
                <Film size={18} aria-hidden="true" />
                Tipovat filmy v kole 2.0
              </Link>
            </div>
          </div>
        </div>
        {seasonSurveyUnavailable ? (
          <div
            className="alert alert-warning mx-auto mt-8 max-w-2xl"
            role="status"
          >
            <span>Anketa bude dostupná po aplikování databázové migrace.</span>
          </div>
        ) : (
          !seasonSurvey && <SeasonSurvey seasonYear={seasonYear} />
        )}
        {CANDIDATE_VOTING_ENABLED &&
          seasonSurvey?.response === 'YES' &&
          !candidateBallotSubmitted &&
          (candidateVotingUnavailable ? (
            <div
              className="alert alert-warning mx-auto mt-8 max-w-2xl"
              role="status"
            >
              <span>
                Hlasování o uchazečích bude dostupné po aplikování databázové
                migrace.
              </span>
            </div>
          ) : (
            <CandidateVoting candidates={candidates} />
          ))}
        {/* Live Oscar results - main CTA */}
        {/* <div className="mb-8 p-6 bg-linear-to-r from-amber-500/20 to-yellow-500/20 rounded-xl border border-amber-500/30">
          <h3 className="text-xl font-bold mb-3 flex items-center justify-center gap-2">
            🏆 Oscary {seasonYear}
          </h3>
          <p className="text-base-content/70 mb-4">
            Vyhlášení Oscarů je tu! Sledujte výsledky v reálném čase!
          </p>
          <Link href="/live" className="btn btn-warning btn-lg">
            LIVE výsledky
          </Link>
        </div> */}

        <div className="my-6">
          <Link href="/archive" className="btn btn-outline gap-2">
            <Archive size={18} aria-hidden="true" />
            Archiv předchozích ročníků
          </Link>
        </div>

        {/* Admin section */}
        {userIsAdmin && (
          <div className="mb-8">
            <h3 className="text-lg font-bold mb-4 text-warning">🔧 Admin</h3>
            <div className="flex flex-row gap-3 justify-center flex-wrap">
              <Link href="/admin/oscar-winners" className="btn btn-warning">
                🏆 Vyhlášení výsledků
              </Link>
              <Link
                href="/admin/nominations"
                className="btn btn-warning btn-outline"
              >
                🎬 Nejlepší film
              </Link>
              <Link
                href="/admin/nominations2"
                className="btn btn-warning btn-outline"
              >
                📋 Prenominační 2.0
              </Link>
              <Link
                href="/admin/candidates"
                className="btn btn-warning btn-outline"
              >
                🗳️ Hlasování o uchazečích
              </Link>
            </div>
          </div>
        )}

        {/* <h3 className="text-lg font-bold mb-4 mt-6">Nominační kolo</h3>
        <div className="flex flex-col gap-3 items-center">
          <Link
            href="/vysledky/nomination-stats"
            className="btn btn-warning btn-outline"
          >
            Statistiky
          </Link>
          <Link
            href="/vysledky/nominations"
            className="btn btn-warning btn-outline"
          >
            Tipy účastníků
          </Link>
        </div> */}

        {/* <h3 className="text-lg font-bold mb-4 mt-6">Prenominační kolo</h3>
        <div className="flex flex-col gap-3 items-center">
          <Link
            href="/vysledky/prenom1-leaderboard"
            className="btn btn-primary"
          >
            🏆 Žebříček
          </Link>
          <Link
            href="/vysledky/prenom1"
            className="btn btn-primary btn-outline"
          >
            Tipy účastníků
          </Link>
          <Link
            href="/vysledky/prenom1-preferences"
            className="btn btn-primary btn-outline"
          >
            Celková preference filmů
          </Link>
        </div> */}

        {/* <h3 className="text-lg font-bold mb-4 mt-6">Prenominační kolo 2.0</h3>
        <div className="flex flex-col gap-3 items-center">
          <Link
            href="/vysledky/prenom2-leaderboard"
            className="btn btn-secondary"
          >
            🏆 Žebříček
          </Link>
          <Link href="/vysledky/prenom2-earnings" className="btn btn-secondary">
            💰 Výsledné zisky
          </Link>
          <Link
            href="/vysledky/prenom2"
            className="btn btn-secondary btn-outline"
          >
            Tipy účastníků
          </Link>
          <Link
            href="/vysledky/prenom2-stats"
            className="btn btn-secondary btn-outline"
          >
            Statistiky kategorií
          </Link>
        </div> */}
      </div>
    </div>
  );
}
