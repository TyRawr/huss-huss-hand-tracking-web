import type { WristMotion } from './motion'

export interface PunchSettings {
  speed: number
  acceleration: number
  cooldown: number
}

export class PunchDetector {
  private lastPunch = -Infinity
  private armed = true

  update(motion: WristMotion | undefined, settings: PunchSettings, time: number): boolean {
    if (!motion) return false
    if (motion.speed < settings.speed * 0.65) this.armed = true
    if (
      !this.armed || time - this.lastPunch < settings.cooldown ||
      motion.speed < settings.speed || motion.acceleration < settings.acceleration ||
      !motion.speedingUp || !motion.extending
    ) return false

    this.armed = false
    this.lastPunch = time
    return true
  }
}
