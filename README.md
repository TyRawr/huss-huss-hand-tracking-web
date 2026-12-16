# Punch tracker

A browser prototype that tracks wrist motion from a webcam and plays an impact sound when it detects a punch gesture.

## Run locally

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Select **Start camera** and grant camera permission. Keep your head, shoulders, elbows, and wrists visible in the preview. Hand labels refer to your own left and right hands. **Stop** releases the camera. For a production build, run `npm run build`, then `npm run preview` to serve it locally. Camera access requires localhost or HTTPS.

The app serves the MediaPipe WebAssembly runtime and Pose Landmarker Lite model locally. Webcam frames, landmark processing, detection, and audio stay in the browser.

## Detection and tuning

Each panel displays the magnitudes of the smoothed 3D wrist velocity and acceleration relative to the nose, using MediaPipe's estimated world coordinates. Missing or low-confidence landmarks show a dash. Speed and acceleration estimates can vary with lighting, occlusion, and camera angle.

A hand triggers when it crosses both configured thresholds while speeding up and moving outward from its shoulder. Its speed must fall below 65% of the velocity threshold to rearm, and each hand has its own cooldown. Adjust the thresholds and cooldowns live using the controls below each hand. The app decodes `src/huss-huss-huss/assets/huss-sound-effect.mp3` into a reusable Web Audio buffer when the camera starts.

The TypeScript modules are `pose.ts` for MediaPipe, `motion.ts` for smoothing and derivatives, `punch.ts` for detection, `audio.ts` for sound, and `ui.ts` for controls, readouts, and the canvas. `main.ts` manages capture and connects the modules.

## Portfolio deployment

Keep app assets in `src/huss-huss-huss/assets/` and import them through Vite. Vite generates URLs under `/huss-huss-huss/assets/` while keeping the files in `dist/assets/`. The portfolio rewrite strips `/huss-huss-huss/` before forwarding requests to this deployment. The local `vercel.json` handles the same prefix for direct visits to the standalone deployment.
