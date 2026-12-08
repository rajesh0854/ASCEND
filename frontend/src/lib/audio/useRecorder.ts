import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { StreamRecorder, type FinalTranscript } from './streamRecorder'

export type RecorderState = 'idle' | 'starting' | 'recording' | 'finishing'

/** React wrapper around StreamRecorder with live captions, level meter and elapsed time. */
export function useRecorder(opts: { save?: boolean } = {}) {
  const rec = useRef<StreamRecorder | null>(null)
  const [state, setState] = useState<RecorderState>('idle')
  const [partials, setPartials] = useState<string[]>([])
  const [level, setLevel] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const errShown = useRef(false)

  useEffect(() => {
    if (state !== 'recording') return
    const t = setInterval(() => setElapsed(rec.current?.elapsed ?? 0), 250)
    return () => clearInterval(t)
  }, [state])

  useEffect(() => () => rec.current?.cancel(), [])

  const start = useCallback(async (stream?: MediaStream) => {
    if (rec.current?.active) return
    setState('starting')
    setPartials([])
    setElapsed(0)
    errShown.current = false
    const r = new StreamRecorder({
      onLevel: (l) => setLevel(l),
      onSpeaking: setSpeaking,
      onPartial: (seq, text) => setPartials((p) => { const n = [...p]; n[seq] = text; return n }),
      onError: (m) => { if (!errShown.current) { errShown.current = true; toast.error(m) } },
    }, { save: opts.save })
    rec.current = r
    try {
      await r.start(stream)
      setState('recording')
    } catch (e) {
      setState('idle')
      rec.current = null
      const msg = (e as Error).name === 'NotAllowedError' ? 'Microphone permission was denied' : (e as Error).message
      toast.error(msg)
      throw e
    }
  }, [opts.save])

  const stop = useCallback(async (): Promise<(FinalTranscript & { elapsed: number }) | null> => {
    const r = rec.current
    if (!r) return null
    setState('finishing')
    try {
      return await r.stop()
    } catch (e) {
      toast.error((e as Error).message)
      return null
    } finally {
      rec.current = null
      setState('idle')
      setSpeaking(false)
    }
  }, [])

  const cancel = useCallback(() => {
    rec.current?.cancel()
    rec.current = null
    setState('idle')
    setPartials([])
  }, [])

  return { state, partials, liveText: partials.filter(Boolean).join(' '), level, speaking, elapsed, start, stop, cancel }
}
