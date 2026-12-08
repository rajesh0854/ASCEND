import workletUrl from './recorder-worklet.js?url'
import type { Word } from '../types'

export type FinalTranscript = { text: string; words: Word[]; duration: number; audio_id: string | null }
export type RecorderCallbacks = {
  onLevel?: (rms: number) => void
  onPartial?: (seq: number, text: string) => void
  onError?: (msg: string) => void
  onSpeaking?: (speaking: boolean) => void
}

const CHUNK = 1600 // 100 ms at 16 kHz
const MIN_SEG_S = 4
const MAX_SEG_S = 22
const SILENCE_CUT_MS = 650

function toPcm16(chunks: Float32Array[]) {
  const len = chunks.reduce((n, c) => n + c.length, 0)
  const out = new Int16Array(len)
  let o = 0
  for (const c of chunks) {
    for (let i = 0; i < c.length; i++) {
      const s = Math.max(-1, Math.min(1, c[i]))
      out[o++] = s < 0 ? s * 0x8000 : s * 0x7fff
    }
  }
  return out.buffer
}

/**
 * Captures the microphone, cuts speech into segments at natural pauses and streams them to the local
 * speech-recognition service over a WebSocket. Partial transcripts arrive per segment; stop() resolves
 * with the full transcript, word timings and the saved recording id.
 */
export class StreamRecorder {
  private ctx?: AudioContext
  private node?: AudioWorkletNode
  private src?: MediaStreamAudioSourceNode
  private ws?: WebSocket
  private ownStream = false
  private stream?: MediaStream
  private seg: Float32Array[] = []
  private segHasSpeech = false
  private silenceMs = 0
  private noise = 0.004
  private finalResolve?: (t: FinalTranscript) => void
  private finalReject?: (e: Error) => void
  private startedAt = 0
  private cb: RecorderCallbacks
  private save: boolean
  private speaking = false
  active = false

  constructor(cb: RecorderCallbacks = {}, opts: { save?: boolean } = {}) {
    this.cb = cb
    this.save = opts.save ?? true
  }

  get elapsed() {
    return this.active ? (performance.now() - this.startedAt) / 1000 : 0
  }

  async start(stream?: MediaStream) {
    if (this.active) return
    this.stream = stream ?? (await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }))
    this.ownStream = !stream
    const proto = location.protocol === 'https:' ? 'wss' : 'ws'
    const ws = new WebSocket(`${proto}://${location.host}/api/stt/stream`)
    ws.binaryType = 'arraybuffer'
    this.ws = ws
    await new Promise<void>((res, rej) => {
      ws.onopen = () => res()
      ws.onerror = () => rej(new Error('Could not connect to the speech service'))
      setTimeout(() => rej(new Error('Speech service timed out')), 8000)
    })
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data as string)
      if (m.type === 'partial') this.cb.onPartial?.(m.seq, m.text)
      else if (m.type === 'error') this.cb.onError?.(m.message)
      else if (m.type === 'final') this.finalResolve?.({ text: m.text, words: m.words, duration: m.duration, audio_id: m.audio_id })
    }
    ws.onclose = () => this.finalReject?.(new Error('Speech connection closed'))
    ws.send(JSON.stringify({ type: 'start', save: this.save }))

    this.ctx = new AudioContext()
    await this.ctx.audioWorklet.addModule(workletUrl)
    this.src = this.ctx.createMediaStreamSource(this.stream)
    this.node = new AudioWorkletNode(this.ctx, 'recorder-16k')
    this.node.port.onmessage = (e) => this.onChunk(e.data as Float32Array)
    this.src.connect(this.node)
    // keep the graph pulling without producing sound
    const mute = this.ctx.createGain()
    mute.gain.value = 0
    this.node.connect(mute).connect(this.ctx.destination)
    this.seg = []
    this.segHasSpeech = false
    this.silenceMs = 0
    this.startedAt = performance.now()
    this.active = true
  }

  private onChunk(chunk: Float32Array) {
    if (!this.active) return
    let sum = 0
    for (let i = 0; i < chunk.length; i++) sum += chunk[i] * chunk[i]
    const rms = Math.sqrt(sum / chunk.length)
    this.cb.onLevel?.(rms)
    const threshold = Math.max(0.012, this.noise * 3)
    const isSpeech = rms > threshold
    if (!isSpeech) this.noise = this.noise * 0.95 + rms * 0.05
    if (isSpeech !== this.speaking) {
      this.speaking = isSpeech
      this.cb.onSpeaking?.(isSpeech)
    }
    this.seg.push(chunk)
    if (isSpeech) {
      this.segHasSpeech = true
      this.silenceMs = 0
    } else {
      this.silenceMs += 100
    }
    const segS = (this.seg.length * CHUNK) / 16000
    if ((segS >= MIN_SEG_S && this.silenceMs >= SILENCE_CUT_MS && this.segHasSpeech) || segS >= MAX_SEG_S) this.flush()
    else if (!this.segHasSpeech && segS >= 8) {
      // drop long leading silence
      this.seg = this.seg.slice(-5)
    }
  }

  private flush() {
    if (this.seg.length && this.segHasSpeech && this.ws?.readyState === WebSocket.OPEN) this.ws.send(toPcm16(this.seg))
    this.seg = []
    this.segHasSpeech = false
    this.silenceMs = 0
  }

  /** Stop capturing and wait for the final transcript. */
  async stop(): Promise<FinalTranscript & { elapsed: number }> {
    const elapsed = this.elapsed
    if (!this.active) return { text: '', words: [], duration: 0, audio_id: null, elapsed }
    this.active = false
    this.flush()
    const result = new Promise<FinalTranscript>((res, rej) => {
      this.finalResolve = res
      this.finalReject = rej
      setTimeout(() => rej(new Error('Transcription timed out')), 120_000)
    })
    this.ws?.send(JSON.stringify({ type: 'stop' }))
    this.teardownAudio()
    try {
      const r = await result
      return { ...r, elapsed }
    } finally {
      this.finalReject = undefined
      this.ws?.close()
    }
  }

  /** Abort without waiting for a transcript. */
  cancel() {
    this.active = false
    this.teardownAudio()
    this.finalReject = undefined
    this.ws?.close()
  }

  private teardownAudio() {
    try { this.src?.disconnect(); this.node?.disconnect() } catch { /* ignore */ }
    this.ctx?.close().catch(() => undefined)
    if (this.ownStream) this.stream?.getTracks().forEach((t) => t.stop())
    this.cb.onLevel?.(0)
  }
}
