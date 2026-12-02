import { useEffect } from 'react'

/** What a route shows in the shell header: an optional mono crumb (such as a project key) and the title. */
export interface PageHandle {
  title: string
  crumb?: string
  /** A route parameter to show as the crumb, such as `key` for a project's pages. */
  crumbParam?: string
}

/** Names the page in the window title, so tabs, history and screen readers can tell pages apart. */
export function usePageTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} · Salem Todo DevOps` : 'Salem Todo DevOps'
  }, [title])
}
