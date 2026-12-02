import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ada, project } from '../test/fixtures'
import { json, problem, renderApp } from '../test/renderApp'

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
  it('leaves for All projects after archiving, even if the list refreshed first', async () => {
    let archived = false
    let finishDelete: (response: Response) => void = () => {}
    const { router, queryClient } = renderApp('/projects/ALP/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, archived ? [] : [alpha]),
      'DELETE /api/projects/3': () => {
        archived = true
        return new Promise<Response>((resolve) => (finishDelete = resolve))
      },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Alpha' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Archive project' }))
    await queryClient.refetchQueries({ queryKey: ['projects'] })
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Actions for Alpha' })).toBeNull(),
    )
    finishDelete(new Response(null, { status: 204 }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(localStorage.getItem(STORED)).toBeNull()
  })

  it('leaves for All projects when the archive finds the project gone', async () => {
    let removed = false
    const { router } = renderApp('/projects/ALP/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, removed ? [] : [alpha]),
      'DELETE /api/projects/3': () => {
        removed = true
        return problem(404, 'Project not found')
      },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Alpha' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Archive project' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it(
    'says the projects could not be loaded, not that the project is gone',
    { timeout: 10_000 },
    async () => {
      renderApp('/projects/ALP/board', {
        'GET /api/auth/me': () => json(200, ada),
        [PROJECTS]: () => problem(500, 'Boom'),
      })
      // A 5xx is retried twice before the query gives up.
      expect(
        await (await main()).findByRole('button', { name: 'Try again' }, { timeout: 6000 }),
      ).toBeVisible()
      expect(screen.queryByRole('heading', { name: 'Project not found' })).toBeNull()
      expect(document.title).not.toContain('Project not found')
    },
  )

  it('opens an active project and remembers it', async () => {
    renderApp('/projects/ALP/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [alpha]),
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Board' })).toBeInTheDocument()
    expect(await (await main()).findByText('The board arrives in the next update.')).toBeVisible()
    // The crumb is the project's name, linking to it; the page does not repeat the name.
    expect(screen.getByRole('link', { name: 'Alpha' })).toHaveAttribute(
      'href',
      '/projects/ALP/board',
    )
    expect(screen.getByRole('button', { name: 'Actions for Alpha' })).toBeInTheDocument()
    expect((await main()).queryByRole('heading', { name: 'Alpha' })).toBeNull()
    await waitFor(() => expect(localStorage.getItem(STORED)).toBe('3'))
    await waitFor(() => expect(document.title).toBe('Board · Salem Todo DevOps'))
  })

  it('treats an unknown or archived key as a missing project', async () => {
    localStorage.setItem(STORED, '3')
    renderApp('/projects/OLD/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [alpha]),
    })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Project not found' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/OLD/)).toBeNull()
    await waitFor(() => expect(document.title).toBe('Project not found · Salem Todo DevOps'))
    const page = await main()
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
