import { describe, expect, it } from 'vitest'
import type { ProjectRole } from '../api/types'
import { can, type Capability } from './capabilities'

// Mirrors ProjectRole.java: only OWNER holds PROJECT_MANAGE; MANAGER lost it in #69.
const cases: Array<[ProjectRole, Capability, boolean]> = [
  ['OWNER', 'editProject', true],
  ['OWNER', 'archiveProject', true],
  ['MANAGER', 'editProject', false],
  ['MANAGER', 'archiveProject', false],
  ['MEMBER', 'editProject', false],
  ['MEMBER', 'archiveProject', false],
  ['VIEWER', 'editProject', false],
  ['VIEWER', 'archiveProject', false],
]

describe('can', () => {
  it.each(cases)('%s may %s: %s', (role, capability, allowed) => {
    expect(can(role, capability)).toBe(allowed)
  })
})
