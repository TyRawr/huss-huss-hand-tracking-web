import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import modelAssetPath from './huss-huss-huss/assets/pose_landmarker_lite.task?url'
import { PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Landmark } from '@mediapipe/tasks-vision'

export const hands = ['left', 'right'] as const
export type Hand = typeof hands[number]

export const joints = {
  head: 0,
  left: { shoulder: 11, elbow: 13, wrist: 15 },
  right: { shoulder: 12, elbow: 14, wrist: 16 },
}

export function visible(point: Landmark | undefined): point is Landmark {
  return !!point && point.visibility >= 0.55 &&
    Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z)
}

export function armInFrame(points: Landmark[] | undefined, hand: Hand): boolean {
  return Object.values(joints[hand]).every((index) => {
    const point = points?.[index]
    return visible(point) && point.visibility >= 0.75 &&
      point.x > 0 && point.x < 1 && point.y > 0 && point.y < 1
  })
}

export async function createPoseTracker() {
  return PoseLandmarker.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
    baseOptions: { modelAssetPath },
    runningMode: 'VIDEO',
    numPoses: 1,
  })
}
