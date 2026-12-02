import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ada, project } from '../test/fixtures'
import { json, renderApp } from '../test/renderApp'

const PROJECTS = 'GET /api/projects?active=true'
const alpha = project({ id: 3, key: 'ALP', name: 'Alpha', role: 'OWNER' })
const viewed = project({ id: 7, key: 'VIE', name: 'Viewed', role: 'VIEWER' })
const STORED = 'salem.lastProjectId'

const main = async () => within(await screen.findByRole('main'))

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('the Board page', () => {
  it('opens an active project and remembers it', async () => {
    renderApp('/projects/ALP/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [alpha]),
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Board' })).toBeInTheDocument()
    expect(await (await main()).findByText('The board arrives in the next update.')).toBeVisible()
    expect(screen.getByText('ALP /')).toBeInTheDocument()
    await waitFor(() => expect(localStorage.getItem(STORED)).toBe('3'))
    await waitFor(() => expect(document.title).toBe('Board · Salem Todo DevOps'))
  })

  it('treats an unknown or archived key as a missing project', async () => {
    localStorage.setItem(STORED, '3')
    renderApp('/projects/OLD/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [alpha]),
    })
    const page = await main()
    expect(await page.findByText('Project not found')).toBeInTheDocument()
    expect(page.getByRole('link', { name: 'Go to all projects' })).toHaveAttribute('href', '/')
    expect(page.queryByText('The board arrives in the next update.')).toBeNull()
    expect(localStorage.getItem(STORED)).toBe('3')
  })

  it('gives owners the actions menu and viewers none', async () => {
    renderApp('/projects/VIE/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [alpha, viewed]),
    })
    const page = await main()
    await page.findByText('The board arrives in the next update.')
    expect(page.queryByRole('button', { name: 'Actions for Viewed' })).toBeNull()
  })

  it('goes to All projects after archiving the open project', async () => {
    let archived = false
    const { router } = renderApp('/projects/ALP/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, archived ? [] : [alpha]),
      'DELETE /api/projects/3': () => {
        archived = true
        return new Response(null, { status: 204 })
      },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Alpha' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Archive project' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(localStorage.getItem(STORED)).toBeNull()
  })
})
