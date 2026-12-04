/** Serializes an optional date to an ISO string (or null) for API responses. */
export function toIso(date: Date | null | undefined): string | null {
  return date ? date.toISOString() : null;
}
