import { useToast } from '@astryxdesign/core/Toast'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api } from '../api/client'
import { forgetProject } from './lastProject'
import type { CreateProjectRequest, ProjectResponse, UpdateProjectRequest } from '../api/types'

/**
 * Projects as the web UI sees them: active only. Archived projects never reach the UI (owner rule),
 * although the API still serves them.
 */
export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get<ProjectResponse[]>('/projects?active=true'),
    select: (projects) => projects.toSorted((a, b) => a.name.localeCompare(b.name)),
  })
}

/** The active project with this key; an unknown, foreign or archived key resolves to undefined. */
export function useProjectByKey(key: string) {
  const projects = useProjects()
  return {
    project: projects.data?.find((project) => project.key === key),
    isPending: projects.isPending,
    isError: projects.isError,
    error: projects.error,
    refetch: projects.refetch,
  }
}

export const fetchProject = (id: number) => api.get<ProjectResponse>(`/projects/${id}`)

function useRefreshProjects() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['projects'] }),
      queryClient.invalidateQueries({ queryKey: ['project'] }),
    ])
}

export function useCreateProject() {
  const refresh = useRefreshProjects()
  return useMutation({
    mutationFn: (body: CreateProjectRequest) => api.post<ProjectResponse>('/projects', body),
    onSuccess: refresh,
  })
}

export function useUpdateProject(id: number) {
  const refresh = useRefreshProjects()
  return useMutation({
    mutationFn: (body: UpdateProjectRequest) => api.put<ProjectResponse>(`/projects/${id}`, body),
    onSuccess: refresh,
  })
}

/**
 * Archives a project. What follows an archive (forgetting it as the last project, the toast,
 * `onGone` leaving its page) lives here rather than in per-call `mutate` callbacks: those are
 * skipped once the menu unmounts, which a list refresh can do while the request is in flight.
 * A 404 means you were removed from the project, so it is gone for you too.
 */
export function useArchiveProject(project: ProjectResponse, onGone?: () => void) {
  const refresh = useRefreshProjects()
  const showToast = useToast()
  return useMutation({
    mutationFn: () => api.delete(`/projects/${project.id}`),
    onSuccess: () => {
      forgetProject(project.id)
      showToast({ body: `${project.name} archived` })
      onGone?.()
    },
    onError: (error) => {
      const gone = error instanceof ApiError && error.status === 404
      showToast({
        type: 'error',
        body: gone
          ? `${project.name} is no longer available to you.`
          : error instanceof ApiError
            ? error.detail
            : 'Something went wrong. Try again in a moment.',
      })
      if (gone) {
        forgetProject(project.id)
        onGone?.()
      }
    },
    // Any answer, a refusal too, means the list may be out of date.
    onSettled: refresh,
  })
}
