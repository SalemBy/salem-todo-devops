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
// The page's link to a project, not the sidebar's.
const link = (name: string) => {
  const links = main()
    .getAllByRole('link', { name: new RegExp(name) })
    .filter((element) => !element.closest('nav'))
  expect(links).toHaveLength(1)
  return links[0] as HTMLElement
}
// A project row: the list item holding the link that opens the project.
const row = (name: string) => link(name).closest('li') as HTMLElement

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('All projects', () => {
  it('lists each project as a row with its key, description and your role', async () => {
    renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [owned, viewed]),
    })
    await screen.findAllByRole('link', { name: /Owned/ })
    const own = within(row('Owned'))
    expect(own.getByText('OWN')).toBeInTheDocument()
    expect(own.getByText('Mine')).toBeInTheDocument()
    expect(own.getByText('Owner')).toBeInTheDocument()
    expect(link('Owned')).toHaveAttribute('href', '/projects/OWN/board')
    expect(within(row('Viewed')).getByText('Viewer')).toBeInTheDocument()
    // The role is plain text: Astryx keeps badges for counts.
    expect(own.getByText('Owner').closest('.astryx-badge')).toBeNull()
  })

  it('gives only owners the actions menu', async () => {
    renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, [owned, managed, member, viewed]),
    })
    await screen.findAllByRole('link', { name: /Owned/ })
    expect(main().getByRole('button', { name: 'Actions for Owned' })).toBeInTheDocument()
    for (const name of ['Managed', 'Membered', 'Viewed'])
      expect(main().queryByRole('button', { name: `Actions for ${name}` })).toBeNull()
  })

  it('invites you to create your first project', async () => {
    renderApp('/', { 'GET /api/auth/me': () => json(200, ada), [PROJECTS]: () => json(200, []) })
    // Under the page's h1, so the outline does not skip a level.
    expect(
      await screen.findByRole('heading', { level: 2, name: 'No projects yet' }),
    ).toBeInTheDocument()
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
        'It disappears from the app for everyone in the project. Its tasks and history are kept.',
      ),
    ).toBeInTheDocument()
    expect(sent('DELETE /api/projects/3')).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Archive project' }))
    await waitFor(() => expect(sent('DELETE /api/projects/3')).toHaveLength(1))
    await waitFor(() =>
      expect(
        main()
          .queryAllByRole('link', { name: /Owned/ })
          .filter((e) => !e.closest('nav')),
      ).toHaveLength(0),
    )
  })

  it('says so when you can no longer archive a project you were removed from', async () => {
    let removed = false
    renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, removed ? [] : [owned]),
      'DELETE /api/projects/3': () => {
        removed = true
        return problem(404, 'Project not found')
      },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Owned' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Archive project' }))
    // The refetched list drops the project, so the message must outlive its row and dialog.
    expect(
      await screen.findByText('Owned is no longer available to you.', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
  })

  it('forgets the archived project even when its row is already gone', async () => {
    localStorage.setItem('salem.lastProjectId', '3')
    let archived = false
    let finishDelete: (response: Response) => void = () => {}
    const { queryClient } = renderApp('/', {
      'GET /api/auth/me': () => json(200, ada),
      [PROJECTS]: () => json(200, archived ? [] : [owned]),
      'DELETE /api/projects/3': () => {
        archived = true
        return new Promise<Response>((resolve) => (finishDelete = resolve))
      },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Owned' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Archive project' }))
    // The list refreshes (window focus, another tab) while the archive is in flight: the row
    // and its dialog are gone before the server answers.
    await queryClient.refetchQueries({ queryKey: ['projects'] })
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Actions for Owned' })).toBeNull(),
    )
    finishDelete(new Response(null, { status: 204 }))
    await waitFor(() => expect(localStorage.getItem('salem.lastProjectId')).toBeNull())
    expect(await screen.findByText('Owned archived')).toBeInTheDocument()
    localStorage.clear()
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
