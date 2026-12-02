import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getCurrentSeasonYear } from '@/lib/season-context';

export default async function AdminCandidatesPage() {
  const seasonYear = await getCurrentSeasonYear();
  let candidates: {
    id: number;
    name: string;
    gender: 'MALE' | 'FEMALE';
    description: string;
    ownWords: string;
    votes: { userId: string; accept: boolean; note: string | null }[];
  }[] = [];
  let eligibleUsers: { id: string; name: string; email: string }[] = [];
  let votingUnavailable = false;

  try {
    [candidates, eligibleUsers] = await Promise.all([
      prisma.membershipCandidate.findMany({
        orderBy: { id: 'asc' },
        select: {
          id: true,
          name: true,
          gender: true,
          description: true,
          ownWords: true,
          votes: { select: { userId: true, accept: true, note: true } },
        },
      }),
      prisma.user.findMany({
        where: {
          seasonSurveySubmissions: {
            some: { seasonYear, response: 'YES' },
          },
        },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, email: true },
      }),
    ]);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      votingUnavailable = true;
    } else {
      throw error;
    }
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Hlasování o uchazečích</h1>
      <p className="mb-6 text-base-content/70">
        Výsledky hlasování pro ročník {seasonYear}. Hlasovat mohou členové, kteří
        potvrdili účast v tomto ročníku.
      </p>

      {votingUnavailable ? (
        <div className="alert alert-warning" role="status">
          <span>
            Hlasování není dostupné, protože v databázi chybí jeho tabulky.
            Aplikuj prosím databázovou migraci.
          </span>
        </div>
      ) : candidates.length === 0 ? (
        <div className="alert alert-info" role="status">
          <span>Zatím nejsou v databázi žádní uchazeči.</span>
        </div>
      ) : (
        <div className="space-y-6">
          {candidates.map((candidate) => {
            const votesByUser = new Map(
              candidate.votes.map(({ userId, accept }) => [userId, accept])
            );
            const notesByUser = new Map(
              candidate.votes.map(({ userId, note }) => [userId, note])
            );
            const yesCount = candidate.votes.filter(
              ({ accept }) => accept
            ).length;
            const noCount = candidate.votes.length - yesCount;

            return (
              <section
                key={candidate.id}
                className="overflow-hidden rounded-lg bg-base-100 shadow"
              >
                <div className="border-b border-base-300 p-5">
                  <h2 className="text-xl font-bold">{candidate.name}</h2>
                  <p className="mt-2 whitespace-pre-wrap">{candidate.description}</p>
                  <div className="mt-3">
                    <h3 className="font-semibold">Vlastní slova uchazeče</h3>
                    <p className="whitespace-pre-wrap">{candidate.ownWords}</p>
                  </div>
                  <p className="mt-3 text-sm text-base-content/70">
                    Ano: {yesCount} · Ne: {noCount} · Ještě nehlasovali:{' '}
                    {Math.max(eligibleUsers.length - candidate.votes.length, 0)}
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="table table-zebra">
                    <thead>
                      <tr>
                        <th>Člen</th>
                        <th>Email</th>
                        <th>Souhlasí s přijetím</th>
                        <th>Důvod při Ne</th>
                      </tr>
                    </thead>
                    <tbody>
                      {eligibleUsers.map((user) => {
                        const response = votesByUser.get(user.id);
                        return (
                          <tr key={user.id}>
                            <td>{user.name}</td>
                            <td>{user.email}</td>
                            <td>
                              {response === true ? (
                                <span className="badge badge-success">Ano</span>
                              ) : response === false ? (
                                <span className="badge badge-error">Ne</span>
                              ) : (
                                <span className="badge badge-ghost">
                                  Zatím nehlasoval
                                </span>
                              )}
                            </td>
                            <td className="max-w-md whitespace-pre-wrap">
                              {response === false
                                ? notesByUser.get(user.id) || '—'
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                      {eligibleUsers.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-center text-base-content/60">
                            Zatím není žádný způsobilý hlasující.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
