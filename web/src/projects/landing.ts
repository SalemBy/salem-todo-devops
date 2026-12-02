import { ApiError } from '../api/client'
import { forgetProject, lastProjectId } from './lastProject'
import { fetchProject } from './queries'

/**
 * Where logging in goes. A page to return to (`next`) always wins; otherwise the last project
 * opened, while it is still active. A project that is archived or gone (404) is forgotten; after
 * any other failure it is kept for next time. Either way you land on All projects.
 */
export async function landingPath(next: string): Promise<string> {
  if (next !== '/') return next
  const id = lastProjectId()
  if (id === undefined) return '/'
  try {
    const project = await fetchProject(id)
    if (project.active) return `/projects/${project.key}/board`
    forgetProject(id)
  } catch (error) {
    // Only a 404 says the project is gone (or no longer yours). Anything else, a server error, a
    // 429 or no connection, is temporary: keep it so the next login can try again.
    if (error instanceof ApiError && error.status === 404) forgetProject(id)
  }
  return '/'
}
