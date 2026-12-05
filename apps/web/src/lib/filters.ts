/** Filter state kept in the URL, so filtered views can be shared: ?type=&tech=a,b&q= */
export interface FilterState {
  type?: 'professional' | 'personal';
  tech: string[];
  q?: string;
}

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseFilters(params: SearchParams): FilterState {
  const type = first(params.type);
  const q = first(params.q)?.trim().slice(0, 100);
  return {
    type: type === 'professional' || type === 'personal' ? type : undefined,
    tech: [
      ...new Set(
        (first(params.tech) ?? '')
          .split(',')
          .map((slug) => slug.trim().toLowerCase())
          .filter((slug) => /^[a-z0-9-]{1,120}$/.test(slug)),
      ),
    ].slice(0, 10),
    q: q || undefined,
  };
}

export function filterHref(pathname: string, state: FilterState): string {
  const params = new URLSearchParams();
  if (state.type) params.set('type', state.type);
  if (state.tech.length) params.set('tech', state.tech.join(','));
  if (state.q) params.set('q', state.q);
  const query = params.toString().replaceAll('%2C', ',');
  return query ? `${pathname}?${query}` : pathname;
}

export function toggleTech(state: FilterState, slug: string): FilterState {
  const tech = state.tech.includes(slug)
    ? state.tech.filter((item) => item !== slug)
    : [...state.tech, slug];
  return { ...state, tech };
}

export function hasFilters(state: FilterState): boolean {
  return Boolean(state.type || state.tech.length || state.q);
}
