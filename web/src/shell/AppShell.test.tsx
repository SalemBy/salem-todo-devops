import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ada, project } from '../test/fixtures'
import { json, problem, renderApp } from '../test/renderApp'

const PROJECTS = 'GET /api/projects?active=true'
const alpha = project({ id: 3, key: 'ALP', name: 'Alpha' })
const zeta = project({ id: 4, key: 'ZET', name: 'Zeta' })

const nav = () => screen.findByRole('navigation')

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the sidebar', () => {
  it('lists your active projects by name', async () => {
    renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [zeta, alpha]),
    })
    const sidebar = within(await nav())
    await sidebar.findByRole('link', { name: /Alpha/ })
    const names = sidebar
      .getAllByRole('link')
      .map((link) => link.textContent)
      .filter((text) => /Alpha|Zeta/.test(text ?? ''))
    expect(names).toEqual([expect.stringContaining('Alpha'), expect.stringContaining('Zeta')])
    expect(sidebar.getByRole('link', { name: /Alpha/ })).toHaveAttribute(
      'href',
      '/projects/ALP/board',
    )
    expect(sidebar.getByRole('link', { name: 'All projects' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows the Board link only under the open project', async () => {
    renderApp('/projects/ALP/board', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [alpha, zeta]),
    })
    const sidebar = within(await nav())
    const board = await sidebar.findByRole('link', { name: 'Board' })
    expect(board).toHaveAttribute('href', '/projects/ALP/board')
    expect(board).toHaveAttribute('aria-current', 'page')
    expect(sidebar.getAllByRole('link', { name: 'Board' })).toHaveLength(1)
    expect(sidebar.getByRole('link', { name: 'All projects' })).not.toHaveAttribute('aria-current')
  })

  it(
    'says when the projects could not be loaded and tries again',
    { timeout: 10_000 },
    async () => {
      let calls = 0
      const { sent } = renderApp('/', {
        'GET /api/auth/me': () => json(200, ada),
        // A 5xx is retried twice before the query gives up.
        [PROJECTS]: () => (++calls <= 3 ? problem(500, 'Boom') : json(200, [alpha])),
      })
      const sidebar = within(await nav())
      expect(
        await sidebar.findByText('Projects could not be loaded.', {}, { timeout: 6000 }),
      ).toBeInTheDocument()
      await userEvent.click(sidebar.getByRole('button', { name: 'Try again' }))
      expect(await sidebar.findByRole('link', { name: /Alpha/ })).toBeInTheDocument()
      expect(sent(PROJECTS)).toHaveLength(4)
      // The rest of the shell keeps working.
      expect(screen.getByRole('button', { name: 'Account: Ada Lovelace' })).toBeInTheDocument()
    },
  )

  it('shows placeholder rows while the projects load', async () => {
    renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => new Promise<Response>(() => {}),
    })
    const sidebar = await nav()
    await waitFor(() =>
      expect(sidebar.querySelector('[aria-busy="true"]')).toHaveAccessibleName('Loading projects'),
    )
  })

  it('opens the new project dialog', async () => {
    renderApp('/', { 'GET /api/auth/me': () => json(200, ada), [PROJECTS]: () => json(200, []) })
    await userEvent.click(within(await nav()).getByRole('button', { name: 'New project' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'New project' })).toBeVisible())
  })
})
