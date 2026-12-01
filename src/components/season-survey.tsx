'use client';

import { FormEvent, useRef, useState } from 'react';

type SeasonSurveyResponse = 'YES' | 'NO_STAY' | 'NO_LEAVE';

const RESPONSE_MESSAGES: Record<SeasonSurveyResponse, string> = {
  YES: 'Super, už se těšíme na tvé letošní tipy!',
  NO_STAY: 'Nevadí, budeme se těšit za rok.',
  NO_LEAVE: 'Díky za předešlé ročníky, byla to jízda.',
};

export function SeasonSurvey({ seasonYear }: { seasonYear: number }) {
  const [answer, setAnswer] = useState<'YES' | 'NO'>('YES');
  const [noResponse, setNoResponse] = useState<'NO_STAY' | 'NO_LEAVE' | null>(
    null
  );
  const [note, setNote] = useState('');
  const [savedResponse, setSavedResponse] =
    useState<SeasonSurveyResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const modalRef = useRef<HTMLDialogElement>(null);

  async function saveResponse(response: SeasonSurveyResponse) {
    setSubmitting(true);
    setError(null);
    modalRef.current?.close();

    try {
      const result = await fetch('/api/season-survey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          response,
          note: response === 'YES' ? null : note,
        }),
      });
      const payload: unknown = await result.json();

      if (!result.ok) {
        const message =
          payload &&
          typeof payload === 'object' &&
          'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'Odpověď se nepodařilo odeslat.';
        throw new Error(message);
      }

      setSavedResponse(response);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Odpověď se nepodařilo odeslat.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (answer === 'YES') {
      void saveResponse('YES');
      return;
    }

    if (!noResponse) {
      setError('Vyber prosím, zda chceš zůstat členem asociace.');
      return;
    }

    setError(null);
    modalRef.current?.showModal();
  }

  return (
    <section className="card mx-auto mt-8 max-w-2xl border border-base-300 bg-base-200 text-left shadow-sm">
      <div className="card-body">
        <h3 className="card-title justify-center text-center">
          Zúčastním se Oscarových sázek {seasonYear}?
        </h3>

        {savedResponse ? (
          <div className="alert alert-success mt-2" role="status">
            <span>{RESPONSE_MESSAGES[savedResponse]}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-2 space-y-5">
            <fieldset className="flex flex-wrap justify-center gap-6">
              <legend className="sr-only">
                Zúčastním se Oscarových sázek {seasonYear}?
              </legend>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="participation"
                  className="radio radio-primary"
                  checked={answer === 'YES'}
                  onChange={() => {
                    setAnswer('YES');
                    setError(null);
                  }}
                />
                Ano
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="participation"
                  className="radio radio-primary"
                  checked={answer === 'NO'}
                  onChange={() => {
                    setAnswer('NO');
                    setNoResponse((current) => current ?? 'NO_STAY');
                    setError(null);
                  }}
                />
                Ne
              </label>
            </fieldset>

            {answer === 'NO' && (
              <>
                <fieldset
                  className="space-y-3"
                  aria-label="Možnost při neúčasti"
                >
                  <label className="flex cursor-pointer items-start gap-2">
                    <input
                      type="radio"
                      name="noResponse"
                      className="radio radio-primary mt-0.5"
                      checked={noResponse === 'NO_STAY'}
                      onChange={() => setNoResponse('NO_STAY')}
                      required
                    />
                    <span>
                      Vynechám ročník {seasonYear} (chci nadále zůstat členem
                      asociace)
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2">
                    <input
                      type="radio"
                      name="noResponse"
                      className="radio radio-primary mt-0.5"
                      checked={noResponse === 'NO_LEAVE'}
                      onChange={() => setNoResponse('NO_LEAVE')}
                    />
                    <span>Chci opustit asociaci</span>
                  </label>
                </fieldset>

                <label className="form-control">
                  <textarea
                    placeholder="Chceš nám něco vzkázat? (nepovinné)"
                    className="textarea textarea-bordered w-full"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={1000}
                    rows={3}
                  />
                </label>
              </>
            )}

            {error && (
              <div className="alert alert-error" role="alert">
                <span>{error}</span>
              </div>
            )}

            <div className="text-center mt-4">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Odesílám...' : 'Odeslat'}
              </button>
            </div>
          </form>
        )}
      </div>

      <dialog ref={modalRef} className="modal">
        <div className="modal-box">
          <h4 className="text-lg font-bold">Potvrdit odpověď</h4>
          <p className="py-4">
            Opravdu chceš odeslat odpověď, že se letos nezúčastníš?
          </p>
          <div className="modal-action">
            <button
              type="button"
              className="btn"
              onClick={() => modalRef.current?.close()}
            >
              Zpět
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => noResponse && void saveResponse(noResponse)}
            >
              Potvrdit a odeslat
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
