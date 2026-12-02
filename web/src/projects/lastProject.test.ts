import { afterEach, describe, expect, it, vi } from 'vitest'
import { forgetProject, lastProjectId, rememberProject } from './lastProject'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('last project', () => {
  it('remembers a project ID', () => {
    rememberProject(7)
    expect(lastProjectId()).toBe(7)
    expect(localStorage.getItem('salem.lastProjectId')).toBe('7')
  })

  it('forgets only the project it is told about', () => {
    rememberProject(7)
    forgetProject(8)
    expect(lastProjectId()).toBe(7)
    forgetProject(7)
    expect(lastProjectId()).toBeUndefined()
  })

  it('forgets whatever is stored when no ID is given', () => {
    rememberProject(7)
    forgetProject()
    expect(lastProjectId()).toBeUndefined()
  })

  it('reads a value that is not an ID as nothing', () => {
    localStorage.setItem('salem.lastProjectId', 'abc')
    expect(lastProjectId()).toBeUndefined()
  })

  it('treats blocked storage as no last project', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => rememberProject(7)).not.toThrow()
    expect(lastProjectId()).toBeUndefined()
    expect(() => forgetProject()).not.toThrow()
  })
})
