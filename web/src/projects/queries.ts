import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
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

export function useArchiveProject(id: number) {
  const refresh = useRefreshProjects()
  return useMutation({
    mutationFn: () => api.delete(`/projects/${id}`),
    // A 409 or 404 also means the list is out of date.
    onSettled: refresh,
  })
}
