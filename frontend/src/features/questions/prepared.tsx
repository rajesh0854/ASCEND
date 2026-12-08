import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Circle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

/** Mark a question prepared (hidden from "To prepare" and from random picks), with an Undo toast. */
export function useSetPrepared() {
  const qc = useQueryClient()
  const refresh = (id: number) => {
    qc.invalidateQueries({ queryKey: ['questions'] })
    qc.invalidateQueries({ queryKey: ['question', id] })
    qc.invalidateQueries({ queryKey: ['question', String(id)] })
  }
  return async (id: number, prepared: boolean) => {
    await api.post(`/api/questions/${id}/prepared`, { prepared })
    refresh(id)
    if (prepared) {
      toast.success('Moved to Prepared', {
        description: "It won't show up in your list or random picks.",
        action: { label: 'Undo', onClick: async () => { await api.post(`/api/questions/${id}/prepared`, { prepared: false }); refresh(id) } },
      })
    } else toast('Back in To prepare')
  }
}

export function PreparedButton({ id, prepared, size = 'sm' }: { id: number; prepared: boolean; size?: 'sm' | 'md' }) {
  const set = useSetPrepared()
  return (
    <Button size={size} variant={prepared ? 'subtle' : 'secondary'} onClick={() => set(id, !prepared)}>
      {prepared ? <CheckCircle2 /> : <Circle />}{prepared ? 'Prepared' : 'Mark prepared'}
    </Button>
  )
}
