'use client';

export function fetchForSeason(
  input: string | URL | Request,
  init?: RequestInit,
): Promise<Response> {
  if (typeof window === 'undefined') return fetch(input, init);

  const requestUrl = input instanceof Request ? input.url : input.toString();
  const url = new URL(requestUrl, window.location.origin);
  const seasonYear = new URLSearchParams(window.location.search).get('seasonYear');

  if (url.origin === window.location.origin && seasonYear) {
    url.searchParams.set('seasonYear', seasonYear);
  }

  return fetch(url, init);
}
