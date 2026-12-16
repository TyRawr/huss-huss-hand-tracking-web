import type { Landmark } from '@mediapipe/tasks-vision'
import type { WristMotion } from './motion'
import { hands, joints, visible } from './pose'
import type { Hand } from './pose'
import type { PunchSettings } from './punch'

const colors = { left: '#49e4cd', right: '#ff895d' }
const labels = { left: 'Left hand', right: 'Right hand' }
const connections = [[0, 11], [0, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16]]
const overlayHoldMs = 90
const steadySmoothingMs = 120
const fastSmoothingMs = 15

type ScreenPoint = Pick<Landmark, 'x' | 'y'>

function smoothJoint(previous: ScreenPoint, next: ScreenPoint, elapsedMs: number): ScreenPoint {
  const distance = Math.hypot(next.x - previous.x, next.y - previous.y)
  const movement = Math.min(1, Math.max(0, (distance - 0.008) / 0.052))
  const smoothingMs = steadySmoothingMs + (fastSmoothingMs - steadySmoothingMs) * movement
  const weight = 1 - Math.exp(-elapsedMs / smoothingMs)
  return {
    x: previous.x + (next.x - previous.x) * weight,
    y: previous.y + (next.y - previous.y) * weight,
  }
}

export function createUI(app: HTMLElement) {
  app.innerHTML = `
    <main class="landing">
      <header>
        <div>
          <h1>Huss Huss Huss</h1>
          <p>In this town, everybody goes out partying except me.</p>
        </div>
        <div id="town" role="img" aria-label="A miniature western town with a saloon, sheriff’s office and general store"></div>
        <div class="actions">
          <button id="sound" hidden>Enable sound</button>
          <button id="start">Start camera</button>
          <button id="stop" disabled>Stop camera</button>
        </div>
      </header>
      <div class="layout">
        <section class="camera" aria-label="Camera preview">
          <div class="stage">
            <video muted playsinline></video>
            <canvas aria-hidden="true"></canvas>
            <div id="placeholder">Start the camera to begin tracking</div>
          </div>
          <div class="camera-footer">
            <span id="status" role="status">Camera off</span>
            <span>Mirrored preview</span>
          </div>
        </section>
        <section class="hands" aria-label="Hand motion and detection settings">
          ${hands.map((hand) => `
            <section class="hand ${hand}" id="${hand}">
              <div class="hand-heading">
                <h2>${labels[hand]}</h2>
                <span class="feedback" role="status"></span>
              </div>
              <div class="metrics">
                <div><span>Velocity</span><strong class="speed">—</strong><small>m/s</small></div>
                <div><span>Acceleration</span><strong class="acceleration">—</strong><small>m/s²</small></div>
              </div>
              <div class="settings">
                <label>Velocity threshold <span class="input"><input name="speed" type="number" min="0.1" step="0.1" value="1.6"><small>m/s</small></span></label>
                <label>Acceleration threshold <span class="input"><input name="acceleration" type="number" min="0.1" step="0.1" value="10"><small>m/s²</small></span></label>
                <label>Cooldown <span class="input"><input name="cooldown" type="number" min="0" step="10" value="350"><small>ms</small></span></label>
              </div>
            </section>
          `).join('')}
        </section>
      </div>
    </main>
  `

  const main = app.querySelector('main')!
  const townHost = app.querySelector<HTMLElement>('#town')!
  void Promise.all([import('./town'), document.fonts.load('32px Rye')])
    .then(([module]) => module.town(townHost))
    .catch(error => console.warn('Town unavailable', error))

  const video = app.querySelector('video')!
  const canvas = app.querySelector('canvas')!
  const context = canvas.getContext('2d')!
  const start = app.querySelector<HTMLButtonElement>('#start')!
  const stop = app.querySelector<HTMLButtonElement>('#stop')!
  const status = app.querySelector<HTMLElement>('#status')!
  const placeholder = app.querySelector<HTMLElement>('#placeholder')!

  function showHuss(wrist: ScreenPoint, shoulder: ScreenPoint) {
    // Match the mirrored video, including letterboxing from object-fit: contain.
    const scale = Math.min(video.clientWidth / video.videoWidth, video.clientHeight / video.videoHeight)
    const x = video.clientWidth / 2 + (0.5 - wrist.x) * video.videoWidth * scale
    const y = video.clientHeight / 2 + (wrist.y - 0.5) * video.videoHeight * scale
    const dx = (shoulder.x - wrist.x) * video.videoWidth
    const dy = (wrist.y - shoulder.y) * video.videoHeight
    animateHuss(video.parentElement!, x, y, dx, dy)
  }

  function animateHuss(stage: HTMLElement, x: number, y: number, dx: number, dy: number) {
    const label = document.createElement('span')
    label.className = 'huss'
    label.setAttribute('aria-hidden', 'true')
    let hue = Math.random() * 360
    for (const letter of 'Huss') {
      const span = document.createElement('span')
      span.textContent = letter
      span.style.color = `hsl(${hue} 95% 57%)`
      label.append(span)
      hue = (hue + 70 + Math.random() * 220) % 360
    }

    const direction = dx || dy ? Math.atan2(dy, dx) : -Math.PI / 2
    // Keep leftward punches readable while preserving their direction of travel.
    const tilt = dx < 0 ? Math.atan2(-dy, -dx) : direction
    label.style.setProperty('--tilt', `${tilt}rad`)
    label.style.setProperty('--travel-x', `${48 * Math.cos(direction)}px`)
    label.style.setProperty('--travel-y', `${48 * Math.sin(direction)}px`)
    label.style.left = `clamp(68px, ${x}px, calc(100% - 68px))`
    label.style.top = `clamp(68px, ${y - 38}px, calc(100% - 68px))`
    label.addEventListener('animationend', () => label.remove(), { once: true })
    stage.append(label)
  }

  const panels = Object.fromEntries(hands.map((hand) => {
    const panel = app.querySelector<HTMLElement>(`#${hand}`)!
    const speed = panel.querySelector<HTMLElement>('.speed')!
    const acceleration = panel.querySelector<HTMLElement>('.acceleration')!
    const feedback = panel.querySelector<HTMLElement>('.feedback')!
    const settings: PunchSettings = { speed: 1.6, acceleration: 10, cooldown: 350 }
    for (const input of panel.querySelectorAll('input')) {
      const key = input.name as keyof PunchSettings
      input.addEventListener('input', () => {
        if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
          settings[key] = input.valueAsNumber
        }
      })
      input.addEventListener('blur', () => { input.value = String(settings[key]) })
    }
    return [hand, { panel, speed, acceleration, feedback, settings, punchedAt: -Infinity }] as const
  })) as Record<Hand, {
    panel: HTMLElement
    speed: HTMLElement
    acceleration: HTMLElement
    feedback: HTMLElement
    settings: PunchSettings
    punchedAt: number
  }>

  function showMotion(hand: Hand, motion: WristMotion | undefined, punched: boolean, time: number) {
    const view = panels[hand]
    if (punched) view.punchedAt = time
    if (!motion) view.punchedAt = -Infinity
    view.speed.textContent = motion ? motion.speed.toFixed(2) : '—'
    view.acceleration.textContent = motion ? motion.acceleration.toFixed(1) : '—'
    const highlight = time - view.punchedAt < 220
    view.panel.classList.toggle('punched', highlight)
    const message = highlight ? 'Punch detected' : ''
    if (view.feedback.textContent !== message) view.feedback.textContent = message
  }

  const armOverlay: Partial<Record<Hand, { elbow: ScreenPoint; wrist: ScreenPoint; time: number }>> = {}

  function draw(points: Landmark[] = [], tracked?: ReadonlySet<Hand>, time = 0) {
    const drawPoints: Array<ScreenPoint | undefined> = points.map((point) => visible(point) ? point : undefined)
    for (const hand of hands) {
      const { elbow, wrist } = joints[hand]
      const previous = armOverlay[hand]
      const elapsedMs = previous ? time - previous.time : Infinity
      if (!points.length || elapsedMs < 0 || elapsedMs > overlayHoldMs) delete armOverlay[hand]
      if (tracked?.has(hand)) {
        const current = armOverlay[hand]
        armOverlay[hand] = {
          elbow: current ? smoothJoint(current.elbow, points[elbow], elapsedMs) : points[elbow],
          wrist: current ? smoothJoint(current.wrist, points[wrist], elapsedMs) : points[wrist],
          time,
        }
      }
      drawPoints[elbow] = armOverlay[hand]?.elbow
      drawPoints[wrist] = armOverlay[hand]?.wrist
    }

    if (video.videoWidth && video.videoHeight) {
      if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth
      if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight
    }
    const { width, height } = canvas
    context.clearRect(0, 0, width, height)
    context.lineWidth = Math.max(2, width / 220)
    context.lineCap = 'round'
    for (const [from, to] of connections) {
      const hand = to % 2 ? 'left' : 'right'
      const a = drawPoints[from]
      const b = drawPoints[to]
      if (!a || !b) continue
      context.strokeStyle = to < 13 ? '#f2f5fb' : colors[hand]
      context.beginPath()
      context.moveTo(a.x * width, a.y * height)
      context.lineTo(b.x * width, b.y * height)
      context.stroke()
    }

    const drawJoint = (index: number, color: string) => {
      const point = drawPoints[index]
      if (!point) return
      context.beginPath()
      context.arc(point.x * width, point.y * height, Math.max(4, width / 135), 0, Math.PI * 2)
      context.fillStyle = color
      context.fill()
      context.strokeStyle = '#101820'
      context.stroke()
    }

    drawJoint(joints.head, '#f2f5fb')
    for (const hand of hands) {
      const { shoulder, elbow, wrist } = joints[hand]
      drawJoint(shoulder, colors[hand])
      drawJoint(elbow, colors[hand])
      drawJoint(wrist, colors[hand])
    }
  }

  return {
    sound: app.querySelector<HTMLButtonElement>('#sound')!,
    video, start, stop, townHost, animateHuss, draw, showMotion, showHuss,
    settings: (hand: Hand) => panels[hand].settings,
    setState(state: 'idle' | 'starting' | 'live', message: string) {
      app.querySelectorAll('.huss').forEach(label => label.remove())
      main.classList.toggle('landing', state === 'idle')
      townHost.dataset.message = message === 'Camera off' ? '' : message
      start.disabled = state !== 'idle'
      stop.disabled = state === 'idle'
      placeholder.hidden = state === 'live'
      placeholder.textContent = state === 'starting' ? 'Starting camera and pose tracking…' : 'Start the camera to begin tracking'
      this.setStatus(message)
    },
    setStatus(message: string) {
      if (status.textContent !== message) status.textContent = message
    },
  }
}
