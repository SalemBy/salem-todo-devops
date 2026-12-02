import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { Ellipsis } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '../api/client'
import type { ProjectResponse } from '../api/types'
import { ApiErrorBanner } from '../components/ApiErrorBanner'
import { can } from './capabilities'
import { forgetProject } from './lastProject'
import { ProjectDialog } from './ProjectDialog'
import { useArchiveProject } from './queries'

/**
 * The ⋯ menu for a project: Edit and Archive, each shown only when your role allows it, and
 * nothing at all when it allows neither.
 */
export function ProjectMenu({
  project,
  onArchived,
}: {
  project: ProjectResponse
  onArchived?: () => void
}) {
  const [open, setOpen] = useState<'edit' | 'archive' | null>(null)
  const items = [
    ...(can(project.role, 'editProject')
      ? [{ label: 'Edit', onClick: () => setOpen('edit') }]
      : []),
    ...(can(project.role, 'archiveProject')
      ? [{ label: 'Archive', variant: 'destructive' as const, onClick: () => setOpen('archive') }]
      : []),
  ]
  if (items.length === 0) return null

  return (
    <>
      <DropdownMenu
        button={{
          label: `Actions for ${project.name}`,
          icon: <Ellipsis aria-hidden size={16} />,
          isIconOnly: true,
          variant: 'ghost',
          size: 'sm',
        }}
        items={items}
      />
      <ProjectDialog isOpen={open === 'edit'} onClose={() => setOpen(null)} project={project} />
      <ArchiveDialog
        isOpen={open === 'archive'}
        onClose={() => setOpen(null)}
        project={project}
        onArchived={onArchived}
      />
    </>
  )
}

function ArchiveDialog({
  isOpen,
  onClose,
  project,
  onArchived,
}: {
  isOpen: boolean
  onClose: () => void
  project: ProjectResponse
  onArchived?: () => void
}) {
  const archive = useArchiveProject(project.id)
  const showToast = useToast()
  const close = () => {
    archive.reset()
    onClose()
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={(next) => !next && close()}>
      <VStack gap={4}>
        <DialogHeader
          title={`Archive ${project.name}?`}
          onOpenChange={(next) => !next && close()}
        />
        <Text>
          It disappears from the app for everyone in the project. Its tasks and history are kept.
        </Text>
        {archive.isError && (
          <ApiErrorBanner
            error={
              archive.error instanceof ApiError
                ? archive.error
                : 'Something went wrong. Try again in a moment.'
            }
          />
        )}
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" variant="secondary" onClick={close} />
          <Button
            label="Archive project"
            variant="destructive"
            isLoading={archive.isPending}
            onClick={() =>
              archive.mutate(undefined, {
                onSuccess: () => {
                  forgetProject(project.id)
                  showToast({ body: `${project.name} archived` })
                  close()
                  onArchived?.()
                },
              })
            }
          />
        </HStack>
      </VStack>
    </Dialog>
  )
}
