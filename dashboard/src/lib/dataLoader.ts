import type { MetaPayload, ResearchDataset, ScopePayload } from '../types/research';

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch "${url}" (${response.status} ${response.statusText})`);
  }
  return (await response.json()) as T;
}

export async function loadResearchDataset(): Promise<ResearchDataset> {
  const [strict, sensitivity, meta] = await Promise.all([
    fetchJson<ScopePayload>('./data/strict.json'),
    fetchJson<ScopePayload>('./data/sensitivity.json'),
    fetchJson<MetaPayload>('./data/meta.json'),
  ]);

  return { strict, sensitivity, meta };
}
