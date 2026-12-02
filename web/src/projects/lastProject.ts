/**
 * The last project opened, by ID, so login can land there. Not a secret, so browser storage is
 * fine; storage that throws (a private window, blocked site data) simply means "no last project".
 */
const KEY = 'salem.lastProjectId'

export function rememberProject(id: number): void {
  try {
    localStorage.setItem(KEY, String(id))
  } catch {
    // Nothing to remember with.
  }
}

export function lastProjectId(): number | undefined {
  try {
    const value = localStorage.getItem(KEY)
    return value !== null && /^\d+$/.test(value) ? Number(value) : undefined
  } catch {
    return undefined
  }
}

/** Forgets the stored project, or only when it is `id`, so a stale page cannot erase a newer choice. */
export function forgetProject(id?: number): void {
  try {
    if (id === undefined || lastProjectId() === id) localStorage.removeItem(KEY)
  } catch {
    // Nothing stored that could be read either.
  }
}
