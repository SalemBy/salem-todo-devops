import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { fieldErrors } from '../api/fieldErrors'
import type { ProjectResponse } from '../api/types'
import { fieldStatus } from '../auth/fieldStatus'
import { ApiErrorBanner } from '../components/ApiErrorBanner'
import { useCreateProject, useUpdateProject } from './queries'

// The API's own wording, shown up front so nobody has to fail to learn it.
const KEY_RULE = 'Key must contain 2 to 10 uppercase letters or digits and start with a letter'
const KEY_PATTERN = /^[A-Z][A-Z0-9]{1,9}$/
const KEY_TAKEN = 'That key is already used by another project.'
const FIELDS = ['name', 'key', 'description'] as const

/**
 * Creates a project, or edits one when `project` is given. The key is chosen once: editing shows
 * it but cannot change it. A new project opens on its board.
 */
export function ProjectDialog({
  isOpen,
  onClose,
  project,
}: {
  isOpen: boolean
  onClose: () => void
  project?: ProjectResponse
}) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} purpose="form" width={480}>
      {/* Remounting per opening starts every opening from the project's current values. */}
      {isOpen && <ProjectForm onClose={onClose} project={project} />}
    </Dialog>
  )
}

function ProjectForm({ onClose, project }: { onClose: () => void; project?: ProjectResponse }) {
  const navigate = useNavigate()
  const showToast = useToast()
  const create = useCreateProject()
  const update = useUpdateProject(project?.id ?? 0)
  const save = project ? update : create
  const [name, setName] = useState(project?.name ?? '')
  const [key, setKey] = useState('')
  const [description, setDescription] = useState(project?.description ?? '')
  const [invalid, setInvalid] = useState<{ name?: string; key?: string }>({})

  const refused = fieldErrors(save.error, FIELDS)
  const taken = save.error instanceof ApiError && save.error.status === 409
  const nameError = invalid.name ?? refused.byField.name
  const keyError = invalid.key ?? (taken ? KEY_TAKEN : refused.byField.key)
  const descriptionError = refused.byField.description
  const formError =
    save.error && !taken && Object.keys(refused.byField).length === 0
      ? save.error instanceof ApiError
        ? save.error
        : 'Something went wrong. Try again in a moment.'
      : undefined

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    const trimmed = name.trim()
    const checks = {
      name: trimmed ? undefined : 'Name is required',
      key: project || KEY_PATTERN.test(key) ? undefined : KEY_RULE,
    }
    setInvalid(checks)
    if (checks.name || checks.key) return
    const text = description.trim() ? description : null
    if (project) {
      update.mutate(
        { name: trimmed, description: text },
        {
          onSuccess: () => {
            onClose()
            showToast({ body: 'Saved' })
          },
        },
      )
    } else {
      create.mutate(
        { name: trimmed, key, description: text },
        {
          onSuccess: (created) => {
            onClose()
            void navigate(`/projects/${created.key}/board`)
          },
        },
      )
    }
  }

  return (
    <VStack gap={4}>
      <DialogHeader
        title={project ? `Edit ${project.name}` : 'New project'}
        onOpenChange={(open) => !open && onClose()}
      />
      <form onSubmit={submit} noValidate>
        <VStack gap={4}>
          <TextInput
            label="Name"
            htmlName="name"
            isRequired
            value={name}
            onChange={setName}
            status={fieldStatus(nameError)}
          />
          {project ? (
            <TextInput
              label="Key"
              htmlName="key"
              isReadOnly
              description="Keys cannot change."
              value={project.key}
            />
          ) : (
            <TextInput
              label="Key"
              htmlName="key"
              isRequired
              autoComplete="off"
              description={keyError ? undefined : KEY_RULE}
              value={key}
              onChange={(value) => {
                setKey(value.toUpperCase())
                // A new key answers the old refusal (taken, or breaking the rule).
                create.reset()
                setInvalid((current) => ({ ...current, key: undefined }))
              }}
              // Checked on leaving the field too, so a bad key shows before submitting.
              onBlur={() =>
                key &&
                setInvalid((current) => ({
                  ...current,
                  key: KEY_PATTERN.test(key) ? undefined : KEY_RULE,
                }))
              }
              status={fieldStatus(keyError)}
            />
          )}
          <TextArea
            label="Description"
            htmlName="description"
            isOptional
            value={description}
            onChange={setDescription}
            status={fieldStatus(descriptionError)}
          />
          {formError && <ApiErrorBanner error={formError} />}
          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="secondary" onClick={onClose} />
            <Button
              type="submit"
              variant="primary"
              label={project ? 'Save changes' : 'Create project'}
              isLoading={save.isPending}
            />
          </HStack>
        </VStack>
      </form>
    </VStack>
  )
}
