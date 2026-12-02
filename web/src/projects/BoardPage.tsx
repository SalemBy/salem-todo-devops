import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Layout'
import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'
import { useEffect } from 'react'
import { useParams } from 'react-router'
import { ApiError } from '../api/client'
import { ApiErrorBanner } from '../components/ApiErrorBanner'
import { rememberProject } from './lastProject'
import { useProjectByKey } from './queries'

/**
 * A project's board. #77 gives it its address and frame; the columns arrive with #78. A key that
 * is not among your active projects (unknown, not yours, or archived) is simply not found.
 */
export function BoardPage() {
  const { key = '' } = useParams()
  const { project, isPending, isError, error, refetch } = useProjectByKey(key)

  useEffect(() => {
    if (project) rememberProject(project.id)
  }, [project])

  if (isPending) return null
  if (isError)
    return (
      <VStack gap={4} maxWidth={520}>
        <ApiErrorBanner
          error={
            error instanceof ApiError ? error : 'The project could not be loaded. Try again later.'
          }
        />
        <Button label="Try again" onClick={() => void refetch()} />
      </VStack>
    )
  // The shell's header says "Project not found"; the page says why and offers a way back.
  if (!project)
    return (
      <Text color="secondary">
        It may have been archived, or you are no longer a member.{' '}
        <Link href="/">Go to all projects</Link>
      </Text>
    )

  return <Text color="secondary">The board arrives in the next update.</Text>
}
