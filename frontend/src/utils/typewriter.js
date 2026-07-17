class TypewriterQueue {
  constructor(onChar) {
    this.buffer = ''
    this.onChar = onChar
    this.running = false
    this.frameId = null
  }

  push(text) {
    this.buffer += text
    this._ensureRunning()
  }

  stop() {
    if (this.frameId) cancelAnimationFrame(this.frameId)
    this.running = false
    this.buffer = ''
  }

  _ensureRunning() {
    if (this.running) return
    this.running = true

    const tick = () => {
      if (!this.buffer) {
        this.running = false
        return
      }
      // Drena en ~8 frames independiente del tamaño del lote: ráfagas grandes
      // de red se ven fluidas, ráfagas chicas se ven como tipeo natural.
      const take = Math.max(1, Math.ceil(this.buffer.length / 8))
      const piece = this.buffer.slice(0, take)
      this.buffer = this.buffer.slice(take)
      this.onChar(piece)
      this.frameId = requestAnimationFrame(tick)
    }

    this.frameId = requestAnimationFrame(tick)
  }
}

export { TypewriterQueue }
