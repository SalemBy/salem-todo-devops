import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { List, ListItem } from '@astryxdesign/core/List'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '../api/client'
import type { ProjectResponse, ProjectRole } from '../api/types'
import { SalemCat } from '../brand/SalemCat'
import { ApiErrorBanner } from '../components/ApiErrorBanner'
import { ProjectDialog } from './ProjectDialog'
import { ProjectMenu } from './ProjectMenu'
import { useProjects } from './queries'

const ROLE_LABEL: Record<ProjectRole, string> = {
  OWNER: 'Owner',
  MANAGER: 'Manager',
  MEMBER: 'Member',
  VIEWER: 'Viewer',
}

/** Your active projects, one row each; archived ones never show in the web UI. */
export function AllProjectsPage() {
  const projects = useProjects()
  const [creating, setCreating] = useState(false)
  const newProject = (label: string) => (
    <Button
      label={label}
      variant="primary"
      icon={<Plus aria-hidden size={16} />}
      onClick={() => setCreating(true)}
    />
  )

  let body
  if (projects.isPending)
    body = (
      <List hasDividers aria-busy="true" aria-label="Loading projects">
        {[1, 2, 3].map((n) => (
          <ListItem key={n} label={<Skeleton width={220} height={16} />} />
        ))}
      </List>
    )
  else if (projects.isError)
    body = (
      <VStack gap={4} maxWidth={520}>
        <ApiErrorBanner
          error={
            projects.error instanceof ApiError
              ? projects.error
              : 'Your projects could not be loaded. Try again in a moment.'
          }
        />
        <Button
          label="Try again"
          onClick={() => void projects.refetch()}
          isLoading={projects.isFetching}
        />
      </VStack>
    )
  else if (projects.data.length === 0)
    body = (
      <EmptyState
        headingLevel={2}
        icon={<SalemCat pose="asleep" size={140} />}
        title="No projects yet"
        description="Salem is napping until there is work to do. A project holds its own board, tasks and team."
        actions={newProject('Create your first project')}
      />
    )
  else
    body = (
      <VStack gap={4}>
        <HStack hAlign="end">{newProject('New project')}</HStack>
        <List hasDividers>
          {projects.data.map((project) => (
            <ProjectRow key={project.id} project={project} />
          ))}
        </List>
      </VStack>
    )

  return (
    <>
      {body}
      <ProjectDialog isOpen={creating} onClose={() => setCreating(false)} />
    </>
  )
}

function ProjectRow({ project }: { project: ProjectResponse }) {
  return (
    <ListItem
      href={`/projects/${project.key}/board`}
      startContent={
        // A minimum, not a fixed width: short keys line up, a long one (up to 10 characters) pushes
        // the name over instead of running under it.
        <HStack style={{ minWidth: 'calc(var(--spacing-8) * 2)' }}>
          <Text color="secondary">{project.key}</Text>
        </HStack>
      }
      label={<Text weight="semibold">{project.name}</Text>}
      description={project.description ?? undefined}
      endContent={
        // A fixed width keeps the role column aligned whether or not the row has a menu.
        <HStack gap={2} vAlign="center" hAlign="between" width={112}>
          <Text color="secondary">{ROLE_LABEL[project.role]}</Text>
          <ProjectMenu project={project} />
        </HStack>
      }
    />
  )
}
