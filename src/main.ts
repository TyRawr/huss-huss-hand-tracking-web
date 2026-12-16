import '@fontsource/rye/latin-400.css'
import '@fontsource/cherry-bomb-one/latin-400.css'
import './style.css'
import { PunchAudio } from './audio'
import { WristMotionTracker } from './motion'
import { armInFrame, createPoseTracker, hands, joints, visible } from './pose'
import type { Hand } from './pose'
import { PunchDetector } from './punch'
import { createUI } from './ui'

const ui = createUI(document.querySelector<HTMLElement>('#app')!)
const audio = new PunchAudio()

interface Capture {
  stream?: MediaStream
  tracker?: Awaited<ReturnType<typeof createPoseTracker>>
  frame?: number
}

let active: Capture | undefined

function stop(message = 'Camera off') {
  const capture = active
  active = undefined
  if (capture?.frame !== undefined) cancelAnimationFrame(capture.frame)
  capture?.stream?.getTracks().forEach((track) => track.stop())
  ui.video.pause()
  ui.video.srcObject = null
  capture?.tracker?.close()
  ui.draw()
  for (const hand of hands) ui.showMotion(hand, undefined, false, 0)
  ui.setState('idle', message)
}

async function start() {
  const capture: Capture = {}
  active = capture
  ui.setState('starting', 'Starting…')
  let audioAvailable = true
  void audio.prepare().catch(() => { audioAvailable = false })

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera access requires HTTPS or localhost.')
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    })
    if (active !== capture) {
      stream.getTracks().forEach((track) => track.stop())
      return
    }

    capture.stream = stream
    for (const track of stream.getVideoTracks()) {
      track.addEventListener('ended', () => {
        if (active === capture) stop('Camera disconnected')
      }, { once: true })
    }
    ui.video.srcObject = stream
    await ui.video.play()
    if (active !== capture) return

    ui.setState('live', 'Camera on · Loading pose tracker…')
    const tracker = await createPoseTracker()
    if (active !== capture) {
      tracker.close()
      return
    }
    capture.tracker = tracker

    const motion = { left: new WristMotionTracker(), right: new WristMotionTracker() }
    const detector = { left: new PunchDetector(), right: new PunchDetector() }
    let previousTime = -1
    ui.setState('live', 'Looking for a pose')

    function render() {
      if (active !== capture) return
      try {
        const time = ui.video.currentTime * 1000
        if (ui.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && time > previousTime) {
          previousTime = time
          const result = tracker.detectForVideo(ui.video, time)
          const points = result.worldLandmarks[0]
          const head = points?.[joints.head]
          const imagePoints = result.landmarks[0]

          const tracked = new Set<Hand>()
          for (const hand of hands) {
            const wrist = points?.[joints[hand].wrist]
            const shoulder = points?.[joints[hand].shoulder]
            const usable = armInFrame(imagePoints, hand) &&
              visible(head) && visible(wrist) && visible(shoulder)
            if (usable) tracked.add(hand)
            else motion[hand].reset()
            const reading = usable ? motion[hand].update(wrist, head, shoulder, time) : undefined
            const punched = detector[hand].update(reading, ui.settings(hand), time)
            if (punched) {
              audio.play()
              ui.showHuss(imagePoints[joints[hand].wrist], imagePoints[joints[hand].shoulder])
            }
            ui.showMotion(hand, reading, punched, time)
          }
          ui.draw(imagePoints, tracked, time)
          const status = tracked.size === 2 ? 'Tracking both hands' :
            tracked.size === 1 ? 'Tracking one hand' : 'Keep your head and arms in frame'
          ui.setStatus(audioAvailable ? status : `${status} · Audio unavailable`)
        }
        capture.frame = requestAnimationFrame(render)
      } catch (error) {
        console.error(error)
        stop('Pose tracking stopped after an error')
      }
    }

    capture.frame = requestAnimationFrame(render)
  } catch (error) {
    if (active !== capture) return
    console.error(error)
    const message = error instanceof Error ? error.message : 'Unable to load the pose tracker.'
    stop(`Could not start tracking. ${message}`)
  }
}

ui.start.addEventListener('click', () => { if (!active) void start() })
ui.stop.addEventListener('click', () => stop())
window.addEventListener('pagehide', () => stop())

// Measure movement over a short window so high-frequency mouse events and
// single-pixel jitter don't trigger a burst of sounds.
let sample: PointerEvent | undefined
let lastHuss = -Infinity
const speedThreshold = 1200 // CSS pixels per second
const cooldown = 350

function enableSound() {
  void audio.prepare().then(() => { ui.sound.hidden = true }).catch(() => {
    ui.sound.hidden = false
  })
}

ui.sound.addEventListener('click', enableSound)
window.addEventListener('pointerdown', event => {
  if (!active && event.target !== ui.start && event.target !== ui.sound && !audio.ready) enableSound()
}, { once: true })
document.addEventListener('pointerleave', () => { sample = undefined })
window.addEventListener('pointermove', event => {
  if (active || event.pointerType !== 'mouse') return
  const previous = sample
  const elapsed = event.timeStamp - (previous?.timeStamp ?? 0)
  if (previous && elapsed < 16) return
  sample = event
  if (!previous || elapsed > 150 || event.timeStamp - lastHuss < cooldown) return
  const dx = event.clientX - previous.clientX
  const dy = event.clientY - previous.clientY
  if (Math.hypot(dx, dy) * 1000 < speedThreshold * elapsed) return

  lastHuss = event.timeStamp
  const rect = ui.townHost.getBoundingClientRect()
  const halfWidth = Math.min(rect.width / 2, rect.height * .72)
  const center = rect.width / 2
  const x = Math.max(center - halfWidth, Math.min(center + halfWidth, event.clientX - rect.left))
  ui.animateHuss(ui.townHost, x, event.clientY - rect.top, dx, dy)
  if (audio.ready) audio.play()
  else if (ui.sound.hidden) {
    // Autoplay may be blocked until a click. Never replay a stale swipe.
    ui.sound.hidden = false
    const triggered = performance.now()
    void audio.prepare().then(() => {
      ui.sound.hidden = true
      if (!active && performance.now() - triggered < 250) audio.play()
    }).catch(() => {})
  }
})
