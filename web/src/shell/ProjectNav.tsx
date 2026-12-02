import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Layout'
import { SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { Text } from '@astryxdesign/core/Text'
import { matchPath, useLocation } from 'react-router'
import { useProjects } from '../projects/queries'

/**
 * Your active projects, by name. The open project shows its pages under it: only Board for now,
 * with no placeholders for pages that do not exist yet.
 */
export function ProjectNav() {
  const projects = useProjects()
  const { pathname } = useLocation()
  const openKey = matchPath('/projects/:key/*', pathname)?.params.key

  if (projects.isError) {
    return (
      <SideNavSection title="Your projects" isHeaderHidden>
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

  return (
    <SideNavSection title="Your projects" isHeaderHidden>
      {projects.data?.map((project) => {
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
