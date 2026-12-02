'use client';

import { useRef, useState } from 'react';

type Candidate = {
  id: number;
  name: string;
  gender: 'MALE' | 'FEMALE';
  description: string;
  ownWords: string;
  vote: boolean | null;
  note: string | null;
};

export function CandidateVoting({ candidates }: { candidates: Candidate[] }) {
  const [selections, setSelections] = useState(
    () => {
      const initialSelections = new Map<number, boolean>();
      for (const { id, vote } of candidates) {
        if (vote !== null) initialSelections.set(id, vote);
      }
      return initialSelections;
    }
  );
  const [notes, setNotes] = useState(() => {
    const initialNotes = new Map<number, string>();
    for (const { id, note } of candidates) {
      if (note !== null) initialNotes.set(id, note);
    }
    return initialNotes;
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmationRef = useRef<HTMLDialogElement>(null);

  async function submitBallot() {
    const votes = candidates.map(({ id }) => ({
      candidateId: id,
      accept: selections.get(id),
      note:
        selections.get(id) === false
          ? notes.get(id)?.trim() || null
          : null,
    }));
    if (votes.some(({ accept }) => typeof accept !== 'boolean')) {
      setError('Vyber prosím Ano nebo Ne u každého kandidáta.');
      confirmationRef.current?.close();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const result = await fetch('/api/candidate-votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ votes }),
      });
      const payload: unknown = await result.json();

      if (!result.ok) {
        const message =
          payload &&
          typeof payload === 'object' &&
          'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'Hlasování se nepodařilo odeslat.';
        throw new Error(message);
      }

      confirmationRef.current?.close();
      setSubmitted(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Hlasování se nepodařilo odeslat.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (candidates.length === 0) return null;
  if (submitted) {
    return (
      <section className="mx-auto mt-8 max-w-3xl">
        <div className="alert alert-success" role="status">
          <span>Děkujeme za hlasování. Tvůj hlas byl zaznamenán.</span>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto mt-8 max-w-3xl space-y-4 text-left">
      <h3 className="text-xl font-bold text-center">Přijetí nových členů</h3>
      {candidates.map((candidate) => {
        const selected = selections.get(candidate.id);

        return (
          <article
            key={candidate.id}
            className="card border border-base-300 bg-base-200 shadow-sm"
          >
            <div className="card-body">
              <h4 className="card-title">{candidate.name}</h4>
              <details className="rounded-lg border border-base-300 p-3">
                <summary className="cursor-pointer font-medium">
                  {candidate.gender === 'FEMALE'
                    ? 'Více o kandidátce'
                    : 'Více o kandidátovi'}
                </summary>
                <div className="mt-3 space-y-3">
                  <p className="whitespace-pre-wrap">
                    {candidate.description}
                  </p>
                  <p className="whitespace-pre-wrap italic">
                    „{candidate.ownWords}“
                  </p>
                </div>
              </details>
              <p className="font-medium">
                Souhlasím s přijetím{' '}
                {candidate.gender === 'FEMALE' ? 'kandidátky' : 'kandidáta'} do
                asociace?
              </p>
              <div className="flex flex-wrap gap-3">
                {([true, false] as const).map((accept) => (
                  <button
                    key={String(accept)}
                    type="button"
                    className={`btn ${selected === accept ? 'btn-primary' : 'btn-outline'}`}
                    disabled={submitting}
                    aria-pressed={selected === accept}
                    onClick={() => {
                      setSelections((current) =>
                        new Map(current).set(candidate.id, accept)
                      );
                      if (accept) {
                        setNotes((current) => {
                          const next = new Map(current);
                          next.delete(candidate.id);
                          return next;
                        });
                      }
                      setError(null);
                    }}
                  >
                    {accept ? 'Ano' : 'Ne'}
                  </button>
                ))}
              </div>
              {selected === false && (
                <label className="form-control mt-3">
                  <textarea
                    className="textarea textarea-bordered w-full"
                    placeholder="uveďte prosím důvod"
                    value={notes.get(candidate.id) ?? ''}
                    disabled={submitting}
                    onChange={(event) => {
                      setNotes((current) =>
                        new Map(current).set(candidate.id, event.target.value)
                      );
                    }}
                    rows={3}
                  />
                </label>
              )}
            </div>
          </article>
        );
      })}
      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}
      <div className="text-center">
        <button
          type="button"
          className="btn btn-primary"
          disabled={submitting}
          onClick={() => {
            if (selections.size !== candidates.length) {
              setError('Vyber prosím Ano nebo Ne u každého kandidáta.');
              return;
            }
            setError(null);
            confirmationRef.current?.showModal();
          }}
        >
          Hlasovat
        </button>
      </div>

      <dialog ref={confirmationRef} className="modal">
        <div className="modal-box">
          <h4 className="text-lg font-bold">Potvrdit hlasování</h4>
          <p className="py-4">
            Po odeslání už nebude možné hlas změnit. Opravdu chceš hlasování
            potvrdit?
          </p>
          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          )}
          <div className="modal-action">
            <button
              type="button"
              className="btn"
              disabled={submitting}
              onClick={() => confirmationRef.current?.close()}
            >
              Zpět
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => void submitBallot()}
            >
              {submitting ? 'Odesílám...' : 'Potvrdit hlasování'}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button type="submit">Zavřít</button>
        </form>
      </dialog>
    </section>
  );
}
