/**
 * Compares the ids saved today with the ids the person just chose.
 * Saving only the difference (add the new ones, then remove the old ones)
 * means a dropped connection half-way never leaves someone with nothing,
 * which "delete everything, then insert" would.
 */
export function diffIds(current: readonly string[], next: readonly string[]) {
  const currentSet = new Set(current);
  const nextSet = new Set(next);
  return {
    toAdd: [...nextSet].filter((id) => !currentSet.has(id)),
    toRemove: [...currentSet].filter((id) => !nextSet.has(id)),
  };
}
