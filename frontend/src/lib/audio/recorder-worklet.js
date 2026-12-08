// AudioWorklet: downsample mic input to 16 kHz mono float32 with a box low-pass, post 100 ms chunks.
class Recorder16k extends AudioWorkletProcessor {
  constructor() {
    super()
    this.ratio = sampleRate / 16000
    this.pos = 0
    this.buf = new Float32Array(1600)
    this.n = 0
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (!ch) return true
    const r = this.ratio
    let pos = this.pos
    while (pos < ch.length) {
      const start = Math.floor(pos)
      const end = Math.min(ch.length, Math.max(start + 1, Math.floor(pos + r)))
      let sum = 0
      for (let i = start; i < end; i++) sum += ch[i]
      this.buf[this.n++] = sum / (end - start)
      if (this.n === this.buf.length) {
        this.port.postMessage(this.buf.slice(0))
        this.n = 0
      }
      pos += r
    }
    this.pos = pos - ch.length
    return true
  }
}
registerProcessor('recorder-16k', Recorder16k)
