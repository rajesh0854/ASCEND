import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { Meta, SystemStatus, User } from './types'

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: () => api.get<User>('/api/auth/me'), retry: false, staleTime: 60_000 })
}

export function useMeta() {
  return useQuery({ queryKey: ['meta'], queryFn: () => api.get<Meta>('/api/system/meta'), staleTime: Infinity })
}

export function useStatus() {
  return useQuery({
    queryKey: ['status'],
    queryFn: () => api.get<SystemStatus>('/api/system/status'),
    refetchInterval: (q) => (q.state.data?.stt.state === 'loading' || q.state.data?.enrichment.running ? 3000 : 30000),
  })
}
