import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ada, project } from '../test/fixtures'
import { json, problem, renderApp } from '../test/renderApp'

const PROJECTS = 'GET /api/projects?active=true'
const owned = project({ id: 3, key: 'OWN', name: 'Owned', description: 'Mine', role: 'OWNER' })
const managed = project({ id: 4, key: 'MAN', name: 'Managed', role: 'MANAGER' })
const member = project({ id: 6, key: 'MEM', name: 'Membered', role: 'MEMBER' })
const viewed = project({ id: 7, key: 'VIE', name: 'Viewed', role: 'VIEWER' })

const main = () => within(screen.getByRole('main'))
const card = (name: string) =>
  main().getByRole('heading', { name }).closest('[data-project-card]') as HTMLElement

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('All projects', () => {
  it('shows each project as a card with its key, description and your role', async () => {
    renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [owned, viewed]),
    })
    await screen.findByRole('heading', { name: 'Owned' })
    const own = within(card('Owned'))
    expect(own.getByText('OWN')).toBeInTheDocument()
    expect(own.getByText('Mine')).toBeInTheDocument()
    expect(own.getByText('Owner')).toBeInTheDocument()
    expect(own.getByRole('link', { name: 'Owned' })).toHaveAttribute('href', '/projects/OWN/board')
    expect(within(card('Viewed')).getByText('Viewer')).toBeInTheDocument()
  })

  it('gives only owners the actions menu', async () => {
    renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [owned, managed, member, viewed]),
    })
    await screen.findByRole('heading', { name: 'Owned' })
    expect(main().getByRole('button', { name: 'Actions for Owned' })).toBeInTheDocument()
    for (const name of ['Managed', 'Membered', 'Viewed'])
      expect(main().queryByRole('button', { name: `Actions for ${name}` })).toBeNull()
  })

  it('invites you to create your first project', async () => {
    renderApp('/', { 'GET /api/auth/me': () => json(200, ada), [PROJECTS]: () => json(200, []) })
    expect(await screen.findByRole('heading', { name: 'No projects yet' })).toBeInTheDocument()
    await userEvent.click(main().getByRole('button', { name: 'Create your first project' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'New project' })).toBeVisible())
  })

  it('archives a project after you confirm', async () => {
    let archived = false
    const { sent } = renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, archived ? [] : [owned]),
      'DELETE /api/projects/3': () => {
        archived = true
        return new Response(null, { status: 204 })
      },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Owned' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    expect(await screen.findByRole('heading', { name: 'Archive Owned?' })).toBeVisible()
    expect(
      screen.getByText(
        'It disappears from the app for everyone in the project. Restoring archived projects comes later.',
      ),
    ).toBeInTheDocument()
    expect(sent('DELETE /api/projects/3')).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Archive project' }))
    await waitFor(() => expect(sent('DELETE /api/projects/3')).toHaveLength(1))
    await waitFor(() => expect(main().queryByRole('heading', { name: 'Owned' })).toBeNull())
  })

  it('says why an archive was refused and refreshes the list', async () => {
    const { sent } = renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [owned]),
      'DELETE /api/projects/3': () => problem(409, 'Project is already archived'),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Owned' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Archive project' }))
    expect(
      (await screen.findAllByText('Project is already archived')).length,
    ).toBeGreaterThanOrEqual(1)
    await waitFor(() => expect(sent(PROJECTS).length).toBeGreaterThanOrEqual(2))
  })

  it('opens edit from the actions menu', async () => {
    renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [owned]),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Owned' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))
    expect(await screen.findByRole('heading', { name: 'Edit Owned' })).toBeVisible()
  })
})
