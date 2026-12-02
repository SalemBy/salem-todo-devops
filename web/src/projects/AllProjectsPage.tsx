import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Link } from '@astryxdesign/core/Link'
import { Heading, Text } from '@astryxdesign/core/Text'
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

/** Your active projects as cards; archived ones never show in the web UI. */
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
  if (projects.isPending) body = null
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
        <Grid columns={{ minWidth: 280, max: 4 }} gap={4}>
          {projects.data.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </Grid>
      </VStack>
    )

  return (
    <>
      {body}
      <ProjectDialog isOpen={creating} onClose={() => setCreating(false)} />
    </>
  )
}

function ProjectCard({ project }: { project: ProjectResponse }) {
  return (
    <Card data-project-card>
      <VStack gap={2}>
        <HStack hAlign="between" vAlign="center" gap={2}>
          <Text color="secondary">{project.key}</Text>
          <HStack gap={1} vAlign="center">
            <Badge label={ROLE_LABEL[project.role]} />
            <ProjectMenu project={project} />
          </HStack>
        </HStack>
        <Heading level={2}>
          <Link href={`/projects/${project.key}/board`}>{project.name}</Link>
        </Heading>
        {project.description && (
          <Text color="secondary" maxLines={3}>
            {project.description}
          </Text>
        )}
      </VStack>
    </Card>
  )
}
