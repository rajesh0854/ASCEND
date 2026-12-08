import { useCallback, useEffect, useState } from 'react'

/** Browser speech synthesis for AI voices, plus a cheap mic level meter. */

export function useMicLevel(stream: MediaStream | null) {
  const [level, setLevel] = useState(0)
  useEffect(() => {
    if (!stream || !stream.getAudioTracks().length) return
    const ctx = new AudioContext()
    const src = ctx.createMediaStreamSource(stream)
    const an = ctx.createAnalyser()
    an.fftSize = 1024
    src.connect(an)
    const buf = new Float32Array(an.fftSize)
    let raf = 0
    let last = 0
    const tick = (t: number) => {
      if (t - last > 60) {
        an.getFloatTimeDomainData(buf)
        let s = 0
        for (const v of buf) s += v * v
        setLevel(Math.sqrt(s / buf.length))
        last = t
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); ctx.close() }
  }, [stream])
  return level
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const vs = window.speechSynthesis?.getVoices() ?? []
  const pref = ['Google US English', 'Samantha', 'Microsoft Aria', 'Microsoft Jenny', 'Google UK English Female']
  return pref.map((n) => vs.find((v) => v.name.includes(n))).find(Boolean) ?? vs.find((v) => v.lang.startsWith('en') && v.localService) ?? vs.find((v) => v.lang.startsWith('en'))
}

export function useInterviewerVoice(enabled: boolean) {
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => {
    window.speechSynthesis?.getVoices()
    return () => window.speechSynthesis?.cancel()
  }, [])
  const speak = useCallback((text: string) => new Promise<void>((resolve) => {
    if (!enabled || !window.speechSynthesis) { resolve(); return }
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    const v = pickVoice()
    if (v) u.voice = v
    u.rate = 1.02
    u.onstart = () => setSpeaking(true)
    u.onend = u.onerror = () => { setSpeaking(false); resolve() }
    window.speechSynthesis.speak(u)
  }), [enabled])
  const stop = useCallback(() => { window.speechSynthesis?.cancel(); setSpeaking(false) }, [])
  return { speaking, speak, stop }
}

