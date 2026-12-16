export interface Vector3 {
  x: number
  y: number
  z: number
}

export interface WristMotion {
  speed: number
  acceleration: number
  speedingUp: boolean
  extending: boolean
}

function difference(a: Vector3, b: Vector3, seconds = 1): Vector3 {
  return { x: (a.x - b.x) / seconds, y: (a.y - b.y) / seconds, z: (a.z - b.z) / seconds }
}

function smooth(previous: Vector3, next: Vector3, seconds: number, timeConstant: number): Vector3 {
  const weight = 1 - Math.exp(-seconds / timeConstant)
  return {
    x: previous.x + (next.x - previous.x) * weight,
    y: previous.y + (next.y - previous.y) * weight,
    z: previous.z + (next.z - previous.z) * weight,
  }
}

const zero = { x: 0, y: 0, z: 0 }
const magnitude = ({ x, y, z }: Vector3) => Math.hypot(x, y, z)
const dot = (a: Vector3, b: Vector3) => a.x * b.x + a.y * b.y + a.z * b.z

export class WristMotionTracker {
  private previous?: { position: Vector3; velocity: Vector3; acceleration: Vector3; time: number }

  reset() {
    this.previous = undefined
  }

  update(wrist: Vector3, head: Vector3, shoulder: Vector3, time: number): WristMotion | undefined {
    const relative = difference(wrist, head)
    const previous = this.previous
    const seconds = previous ? (time - previous.time) / 1000 : 0
    if (!previous || seconds <= 0 || seconds > 0.25) {
      this.previous = { position: relative, velocity: zero, acceleration: zero, time }
      return
    }

    const position = smooth(previous.position, relative, seconds, 0.035)
    const velocity = difference(position, previous.position, seconds)
    const rawAcceleration = difference(velocity, previous.velocity, seconds)
    const acceleration = smooth(previous.acceleration, rawAcceleration, seconds, 0.045)
    this.previous = { position, velocity, acceleration, time }

    return {
      speed: magnitude(velocity),
      acceleration: magnitude(acceleration),
      speedingUp: dot(velocity, acceleration) > 0,
      extending: dot(velocity, difference(wrist, shoulder)) > 0,
    }
  }
}
