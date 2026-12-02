import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProjectResponse } from '../api/types'
import { project } from '../test/fixtures'
import { json, problem, renderApp } from '../test/renderApp'
import { ProjectDialog } from './ProjectDialog'

const KEY_RULE = 'Key must contain 2 to 10 uppercase letters or digits and start with a letter'

function open(answers: Parameters<typeof renderApp>[1], existing?: ProjectResponse) {
  return renderApp('/', answers, [
    { path: '/', element: <ProjectDialog isOpen onClose={() => {}} project={existing} /> },
    { path: '/projects/:key/board', element: <p>Board page</p> },
  ])
}

async function fill(name: string, key: string) {
  if (name) await userEvent.type(await screen.findByLabelText(/^Name/), name)
  if (key) await userEvent.type(screen.getByLabelText(/^Key/), key)
}

const create = () => userEvent.click(screen.getByRole('button', { name: 'Create project' }))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ProjectDialog, creating', () => {
  it('shows the key rule before anything is typed', async () => {
    open({})
    expect(await screen.findByText(KEY_RULE)).toBeInTheDocument()
  })

  it('upper-cases the key as it is typed', async () => {
    open({})
    await fill('', '')
    await userEvent.type(await screen.findByLabelText(/^Key/), 'ab1')
    expect(screen.getByLabelText(/^Key/)).toHaveValue('AB1')
  })

  it.each(['A', '1AB', 'A-B'])('refuses the key %s without sending it', async (key) => {
    const { sent } = open({})
    await fill('Alpha', key)
    await create()
    expect(await screen.findByRole('textbox', { name: /^Key/ })).toHaveAccessibleDescription(
      expect.stringContaining(KEY_RULE),
    )
    expect(screen.getByLabelText(/^Key/)).toHaveAttribute('aria-invalid', 'true')
    expect(sent('POST /api/projects')).toHaveLength(0)
  })

  it('checks the key when you leave the field', async () => {
    open({})
    await userEvent.type(await screen.findByLabelText(/^Key/), 'a-b')
    await userEvent.tab()
    expect(screen.getByLabelText(/^Key/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('asks for a name without sending anything', async () => {
    const { sent } = open({})
    await fill('', 'ALP')
    await create()
    expect(await screen.findByRole('textbox', { name: /^Name/ })).toHaveAccessibleDescription(
      expect.stringContaining('Name is required'),
    )
    expect(sent('POST /api/projects')).toHaveLength(0)
  })

  it('shows a taken key on the key field', async () => {
    open({ 'POST /api/projects': () => problem(409, 'Project key already exists') })
    await fill('Alpha', 'ALP')
    await create()
    expect(
      await screen.findByText('That key is already used by another project.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Key/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('drops the taken-key message once you change the key', async () => {
    open({ 'POST /api/projects': () => problem(409, 'Project key already exists') })
    await fill('Alpha', 'ALP')
    await create()
    await screen.findByText('That key is already used by another project.')
    await userEvent.type(screen.getByLabelText(/^Key/), 'X')
    // The field itself, not the page-wide announcer, which keeps earlier words.
    const key = screen.getByLabelText(/^Key/)
    expect(key).not.toHaveAccessibleDescription(expect.stringContaining('already used'))
    expect(key).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('places a refused field on that field', async () => {
    open({
      'POST /api/projects': () =>
        problem(400, 'Validation failed', [
          { field: 'name', message: 'Name must contain at most 200 characters' },
        ]),
    })
    await fill('Alpha', 'ALP')
    await create()
    expect(await screen.findByText('Name must contain at most 200 characters')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('creates the project and opens its board', async () => {
    const { router, sent } = open({
      'POST /api/projects': () => json(201, project({ key: 'AB1', name: 'Alpha' })),
    })
    await fill('  Alpha  ', 'ab1')
    await create()
    await waitFor(() => expect(router.state.location.pathname).toBe('/projects/AB1/board'))
    expect(sent('POST /api/projects')[0]?.body).toEqual({
      name: 'Alpha',
      key: 'AB1',
      description: null,
    })
  })
})

describe('ProjectDialog, editing', () => {
  it('shows the key read-only and sends only name and description', async () => {
    const { sent } = open({ 'PUT /api/projects/5': () => json(200, project()) }, project())
    const name = await screen.findByLabelText(/^Name/)
    expect(name).toHaveValue('Alpha')
    const key = screen.getByRole('textbox', { name: /^Key/ })
    expect(key).toHaveValue('ALP')
    expect(key).toHaveAttribute('readonly')
    expect(key).toHaveAccessibleDescription(expect.stringContaining('Keys cannot change.'))
    await userEvent.clear(name)
    await userEvent.type(name, 'Alpha two')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(sent('PUT /api/projects/5')).toHaveLength(1))
    expect(sent('PUT /api/projects/5')[0]?.body).toEqual({
      name: 'Alpha two',
      description: 'First',
    })
  })
})
