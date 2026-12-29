type LiveQuery = { error?: Error; updatedAt?: Date };

/** Combines live queries: the first error, and whether any has yet to load. */
export function queryStatus(...queries: LiveQuery[]) {
  const error = queries.find((query) => query.error)?.error;
  return { error, isLoading: !error && queries.some((query) => !query.updatedAt) };
}
