/** Prisma relation input for a cover image on create: connect it, or leave it empty. */
export function coverOnCreate(id: number | null | undefined) {
  return id ? { connect: { id } } : undefined;
}

/** On update: undefined keeps the cover, null removes it, an id replaces it. */
export function coverOnUpdate(id: number | null | undefined) {
  if (id === undefined) return undefined;
  return id === null ? { disconnect: true } : { connect: { id } };
}
