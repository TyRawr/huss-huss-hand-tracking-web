import punchUrl from './huss-huss-huss/assets/huss-sound-effect.mp3'

export class PunchAudio {
  private context?: AudioContext
  private buffer?: AudioBuffer

  private loading?: Promise<AudioBuffer>

  get ready() { return this.context?.state === 'running' && !!this.buffer }

  async prepare() {
    const context = this.context ??= new AudioContext()
    const resume = context.resume()
    this.loading ??= this.load(context).catch(error => {
      this.loading = undefined
      throw error
    })
    const [buffer] = await Promise.all([this.loading, resume])
    this.buffer = buffer
  }

  private async load(context: AudioContext) {

    const response = await fetch(punchUrl)
    if (!response.ok) throw new Error(`Failed to load punch sound (${response.status})`)
    return context.decodeAudioData(await response.arrayBuffer())
  }

  play() {
    if (this.context?.state !== 'running' || !this.buffer) return
    const source = this.context.createBufferSource()
    source.buffer = this.buffer
    source.connect(this.context.destination)
    source.start()
  }
}
