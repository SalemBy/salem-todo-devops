import { Button } from '@astryxdesign/core/Button'
import { IconButton } from '@astryxdesign/core/IconButton'
import { VStack } from '@astryxdesign/core/Layout'
import { SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { Plus } from 'lucide-react'
import { matchPath, useLocation } from 'react-router'
import { useProjects } from '../projects/queries'

/**
 * Your active projects, by name. The open project shows its pages under it: only Board for now,
 * with no placeholders for pages that do not exist yet.
 */
export function ProjectNav({ onCreate }: { onCreate: () => void }) {
  const projects = useProjects()
  const { pathname } = useLocation()
  const openKey = matchPath('/projects/:key/*', pathname)?.params.key
  const create = (
    <IconButton
      label="New project"
      icon={<Plus aria-hidden size={16} />}
      variant="ghost"
      size="sm"
      onClick={onCreate}
    />
  )

  if (projects.isError) {
    return (
      <SideNavSection title="Projects" endContent={create}>
        <VStack gap={2} padding={2}>
          <Text color="secondary">Projects could not be loaded.</Text>
          <Button
            label="Try again"
            size="sm"
            variant="secondary"
            onClick={() => void projects.refetch()}
            isLoading={projects.isFetching}
          />
        </VStack>
      </SideNavSection>
    )
  }

  if (projects.isPending) {
    return (
      <SideNavSection title="Projects" endContent={create}>
        <VStack gap={2} padding={2} aria-busy="true" aria-label="Loading projects">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} width="80%" height={16} />
          ))}
        </VStack>
      </SideNavSection>
    )
  }

  return (
    <SideNavSection title="Projects" endContent={create}>
      {projects.data.map((project) => {
        const base = `/projects/${project.key}`
        return (
          <SideNavItem
            key={project.id}
            label={project.name}
            href={`${base}/board`}
            endContent={<Text color="secondary">{project.key}</Text>}
          >
            {project.key === openKey && (
              <SideNavItem
                label="Board"
                href={`${base}/board`}
                isSelected={pathname === `${base}/board`}
              />
            )}
          </SideNavItem>
        )
      })}
    </SideNavSection>
  )
}
