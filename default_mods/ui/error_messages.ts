// The message of a refused or failed request, for the shared parts that
// show one. Each mod keeps its own copy for its own messages.

/** The message of an error a request rejected with, or the value as text. */
export function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
