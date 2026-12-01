import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getCurrentSeasonYear } from '@/lib/season-context';

export default async function AdminUsersPage() {
  const [seasonYear, users] = await Promise.all([
    getCurrentSeasonYear(),
    prisma.user.findMany({
      where: {
        email: { not: 'robinzon@skaut.cz' },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    }),
  ]);
  let surveyResponses: {
    userId: string;
    response: 'YES' | 'NO_STAY' | 'NO_LEAVE';
  }[] = [];
  let surveyUnavailable = false;

  try {
    surveyResponses = await prisma.seasonSurveySubmission.findMany({
      where: {
        seasonYear,
        userId: { in: users.map((user) => user.id) },
      },
      select: { userId: true, response: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      surveyUnavailable = true;
    } else {
      throw error;
    }
  }

  const surveyResponseByUser = new Map(
    surveyResponses.map(({ userId, response }) => [userId, response])
  );

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Registrovaní uživatelé</h1>

      {surveyUnavailable && (
        <div className="alert alert-warning mb-4" role="status">
          <span>
            Účast v ročníku {seasonYear} není dostupná, protože v databázi chybí
            tabulka ankety. Aplikuj prosím databázovou migraci.
          </span>
        </div>
      )}

      <div className="bg-base-100 rounded-lg shadow overflow-x-auto">
        <table className="table table-zebra">
          <thead>
            <tr>
              <th>Jméno</th>
              <th>Email</th>
              <th>Registrace</th>
              <th>Účast {seasonYear}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const response = surveyResponseByUser.get(user.id);

              return (
                <tr key={user.id}>
                  <td className="font-medium">{user.name}</td>
                  <td>{user.email}</td>
                  <td className="text-base-content/60">
                    {new Date(user.createdAt).toLocaleDateString('cs-CZ', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </td>
                  <td>
                    {surveyUnavailable ? (
                      <span className="badge badge-ghost">Nedostupné</span>
                    ) : response === 'YES' ? (
                      <span className="badge badge-success">Ano</span>
                    ) : response === 'NO_STAY' ? (
                      <span className="badge badge-warning whitespace-normal">
                        Ne — vynechá tento ročník, zůstává členem
                      </span>
                    ) : response === 'NO_LEAVE' ? (
                      <span className="badge badge-error whitespace-normal">
                        Ne — chce opustit asociaci
                      </span>
                    ) : (
                      <span className="badge badge-ghost">Bez odpovědi</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 text-base-content/60">
        Celkem: {users.length} uživatelů
      </div>
    </div>
  );
}
