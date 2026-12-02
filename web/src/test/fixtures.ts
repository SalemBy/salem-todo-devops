import type { AccountResponse, ProjectResponse } from '../api/types'

export const ada: AccountResponse = {
  id: 1,
  email: 'ada@example.com',
  displayName: 'Ada Lovelace',
  active: true,
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: '2026-11-01T10:00:00Z',
  emailVerified: true,
}

export const project = (overrides: Partial<ProjectResponse> = {}): ProjectResponse => ({
  id: 5,
  name: 'Alpha',
  key: 'ALP',
  description: 'First',
  active: true,
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: '2026-11-01T10:00:00Z',
  createdByAccountId: 1,
  role: 'OWNER',
  ...overrides,
})
