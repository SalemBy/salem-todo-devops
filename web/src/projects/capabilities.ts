import type { ProjectRole } from '../api/types'

/** What the caller may do in a project. Components ask for a capability, never a role name. */
export type Capability = 'editProject' | 'archiveProject'

// Mirrors ProjectRole.java on the server: only OWNER holds PROJECT_MANAGE (#69). The API stays the authority.
const CAPABILITIES: Record<ProjectRole, ReadonlySet<Capability>> = {
  OWNER: new Set(['editProject', 'archiveProject']),
  MANAGER: new Set(),
  MEMBER: new Set(),
  VIEWER: new Set(),
}

export function can(role: ProjectRole, capability: Capability): boolean {
  return CAPABILITIES[role].has(capability)
}
