import { afterEach, describe, expect, it, vi } from 'vitest'
import { project } from '../test/fixtures'
import { json, problem } from '../test/renderApp'
import { landingPath } from './landing'

const STORED = 'salem.lastProjectId'

function answer(response?: () => Response | Promise<Response>) {
  const fetch = vi.fn<() => Promise<Response>>(async () =>
    response ? response() : problem(404, 'Not found'),
  )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('landingPath', () => {
  it('follows a deep link without asking about the last project', async () => {
    localStorage.setItem(STORED, '3')
    const fetch = answer()
    expect(await landingPath('/tasks?x=1')).toBe('/tasks?x=1')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('lands on the last project when it is still active', async () => {
    localStorage.setItem(STORED, '3')
    const fetch = answer(() => json(200, project({ id: 3, key: 'ALP' })))
    expect(await landingPath('/')).toBe('/projects/ALP/board')
    expect(fetch).toHaveBeenCalledWith('/api/projects/3', expect.anything())
  })

  it('forgets an archived last project', async () => {
    localStorage.setItem(STORED, '3')
    answer(() => json(200, project({ id: 3, active: false })))
    expect(await landingPath('/')).toBe('/')
    expect(localStorage.getItem(STORED)).toBeNull()
  })

  it('forgets a last project that is gone', async () => {
    localStorage.setItem(STORED, '3')
    answer(() => problem(404, 'Project not found'))
    expect(await landingPath('/')).toBe('/')
    expect(localStorage.getItem(STORED)).toBeNull()
  })

  it('keeps the last project when the server cannot be reached', async () => {
    localStorage.setItem(STORED, '3')
    answer(() => Promise.reject(new TypeError('offline')))
    expect(await landingPath('/')).toBe('/')
    expect(localStorage.getItem(STORED)).toBe('3')
  })

  it.each([500, 503, 429])('keeps the last project after a temporary %i', async (status) => {
    localStorage.setItem(STORED, '3')
    answer(() => problem(status, 'Try again later'))
    expect(await landingPath('/')).toBe('/')
    expect(localStorage.getItem(STORED)).toBe('3')
  })

  it('goes to All projects when nothing is remembered', async () => {
    const fetch = answer()
    expect(await landingPath('/')).toBe('/')
    expect(fetch).not.toHaveBeenCalled()
  })
})
