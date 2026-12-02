import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'

export function NotFoundPage() {
  return (
    <Text as="p" color="secondary">
      This address does not match any page. <Link href="/">Go to all projects</Link>
    </Text>
  )
}
