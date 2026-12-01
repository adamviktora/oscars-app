import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { Suspense } from 'react';
import { ResultsNav } from './results-nav';

export default async function VysledkyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // Redirect to signin if not authenticated
  if (!session) {
    redirect('/signin');
  }

  return (
    <div className="min-h-screen bg-base-200">
      {/* Results Header */}
      <div className="bg-base-300 border-b border-base-content/10">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="text-xl">📊</span>
            <h2 className="font-semibold text-lg">Výsledky</h2>
            <Suspense fallback={null}>
              <ResultsNav />
            </Suspense>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">{children}</div>
    </div>
  );
}
