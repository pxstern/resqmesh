export interface StoryScrollState {
  /** Normalized scroll progress across the storytelling track [0..1] */
  progress: number
  /** Smoothly damped progress consumed inside the Three.js useFrame loop */
  smoothProgress: number
  /** Active narrative scene index (0..5) */
  sceneIndex: number
  /** Normalized pointer position [-1..1] for subtle camera parallax */
  pointerX: number
  pointerY: number
  /** User reduced motion preference */
  reducedMotion: boolean
  /** Whether the Command Center standalone workspace is active */
  inCommandCenter: boolean
  /** Manual override when inspecting a scene quickly */
  activeHop: number
}

export const SCENE_META = [
  { id: 'scene-normal', index: 0, label: 'Normal World', short: '01', start: 0.0, end: 0.19 },
  { id: 'scene-disaster', index: 1, label: 'The Disaster', short: '02', start: 0.19, end: 0.42 },
  { id: 'scene-failure', index: 2, label: 'Connectivity Failure', short: '03', start: 0.42, end: 0.60 },
  { id: 'scene-activation', index: 3, label: 'Mesh Activation', short: '04', start: 0.60, end: 0.77 },
  { id: 'scene-sos', index: 4, label: 'Emergency SOS', short: '05', start: 0.77, end: 0.92 },
  { id: 'scene-command', index: 5, label: 'Command Center', short: '06', start: 0.92, end: 1.0 },
] as const

export const storyScrollState: StoryScrollState = {
  progress: 0,
  smoothProgress: 0,
  sceneIndex: 0,
  pointerX: 0,
  pointerY: 0,
  reducedMotion: false,
  inCommandCenter: false,
  activeHop: 0,
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v))
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function getSceneIndex(progress: number): number {
  if (progress < 0.19) return 0
  if (progress < 0.42) return 1
  if (progress < 0.60) return 2
  if (progress < 0.77) return 3
  if (progress < 0.92) return 4
  return 5
}
