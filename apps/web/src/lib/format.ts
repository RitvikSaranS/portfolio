const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** "Jan 2024 – Present" style range for projects and experience. */
export function formatDateRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  return `${monthFormatter.format(new Date(start))} – ${end ? monthFormatter.format(new Date(end)) : 'Present'}`;
}

/** "Apr 2025 – Present" from "YYYY-MM" strings, as used in content/site.ts. */
export function formatMonthRange(start: string, end: string | null): string {
  const month = (value: string) => monthFormatter.format(new Date(`${value}-01T00:00:00Z`));
  return `${month(start)} – ${end ? month(end) : 'Present'}`;
}
