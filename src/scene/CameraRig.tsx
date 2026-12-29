import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { storyScrollState, smoothstep, lerp } from '../state/storyStore'

interface CameraKeyframe {
  p: number
  pos: [number, number, number]
  target: [number, number, number]
  fov: number
}

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  // Scene 1: Normal World — wide panoramic 3/4 skyline showing rooftops, telecom towers, and open night sky
  { p: 0.0, pos: [8, 19, 64], target: [0, 12.5, -4], fov: 44 },
  { p: 0.14, pos: [2, 16.5, 62], target: [0, 16, -8], fov: 46 },
  // Scene 2: The Disaster — wide low heroic angle showcasing the entire 46m curling translucent wave towering ABOVE the skyline
  { p: 0.26, pos: [-7, 15, 62], target: [0, 20.5, -10], fov: 48 },
  { p: 0.38, pos: [4, 15.5, 58], target: [0, 19, -8], fov: 48 },
  // Scene 3: Connectivity Failure — darkened skyline with all 3 red failed telecom towers clearly visible above rooftops
  { p: 0.50, pos: [5, 17, 56], target: [0, 15, -4], fov: 46 },
  // Scene 4: ResQ Mesh Activation — sweeping aerial vista showing the entire citywide cyan mesh
  { p: 0.68, pos: [19, 29, 50], target: [0, 11, -1], fov: 46 },
  // Scene 5: Emergency SOS — clean wide framing so all 5 pins (VICTIM -> RESPONDER) fit effortlessly
  { p: 0.84, pos: [6, 25, 52], target: [2, 12, 0], fov: 46 },
  // Scene 6: Command Center Transition — high tactical overview
  { p: 1.0, pos: [14, 39, 44], target: [2, 6, 0], fov: 44 },
]

export function CameraRig() {
  const { camera } = useThree()
  const fogRef = useRef<THREE.FogExp2 | null>(null)
  const dirLightRef = useRef<THREE.DirectionalLight>(null)
  const ambientLightRef = useRef<THREE.AmbientLight>(null)
  const rimLightRef = useRef<THREE.DirectionalLight>(null)
  const lookTarget = useMemo(() => new THREE.Vector3(0, 10, -4), [])
  const tmpColor = useMemo(() => new THREE.Color(), [])
  const targetColor = useMemo(() => new THREE.Color(), [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const damping = storyScrollState.reducedMotion ? 1.0 : 1 - Math.exp(-dt * 5.2)
    storyScrollState.smoothProgress = lerp(
      storyScrollState.smoothProgress,
      storyScrollState.progress,
      damping
    )

    const p = storyScrollState.smoothProgress

    let a = CAMERA_KEYFRAMES[0]
    let b = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1]
    for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
      if (p >= CAMERA_KEYFRAMES[i].p && p <= CAMERA_KEYFRAMES[i + 1].p) {
        a = CAMERA_KEYFRAMES[i]
        b = CAMERA_KEYFRAMES[i + 1]
        break
      }
    }

    const segT = a.p === b.p ? 0 : smoothstep(a.p, b.p, p)
    const parallaxScale = storyScrollState.reducedMotion ? 0 : 1.0
    const px = storyScrollState.pointerX * 1.9 * parallaxScale
    const py = storyScrollState.pointerY * 0.9 * parallaxScale
    const breath = storyScrollState.reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.35) * 0.25

    camera.position.set(
      lerp(a.pos[0], b.pos[0], segT) + px,
      lerp(a.pos[1], b.pos[1], segT) + py + breath,
      lerp(a.pos[2], b.pos[2], segT)
    )

    lookTarget.set(
      lerp(a.target[0], b.target[0], segT) + px * 0.28,
      lerp(a.target[1], b.target[1], segT) + py * 0.22,
      lerp(a.target[2], b.target[2], segT)
    )
    camera.lookAt(lookTarget)

    if ('fov' in camera) {
      const targetFov = lerp(a.fov, b.fov, segT)
      if (Math.abs((camera as THREE.PerspectiveCamera).fov - targetFov) > 0.05) {
        ;(camera as THREE.PerspectiveCamera).fov = targetFov
        ;(camera as THREE.PerspectiveCamera).updateProjectionMatrix()
      }
    }

    // Scene atmospheric fog & lighting choreography
    const disaster = smoothstep(0.14, 0.36, p)
    const failure = smoothstep(0.38, 0.54, p)
    const mesh = smoothstep(0.58, 0.78, p)

    const fog = state.scene.fog as THREE.FogExp2 | null
    if (fog) {
      tmpColor.set('#071222').lerp(targetColor.set('#09223a'), disaster)
      tmpColor.lerp(targetColor.set('#050a12'), failure * 0.75)
      tmpColor.lerp(targetColor.set('#061a28'), mesh)
      fog.color.copy(tmpColor)
      fog.density = lerp(0.0095, 0.0112, disaster) * (1 - mesh * 0.18)
    }

    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = lerp(0.52, 0.62, disaster) * (1 - failure * 0.42) + mesh * 0.24
    }

    if (dirLightRef.current) {
      tmpColor.set('#9ec5ea').lerp(targetColor.set('#78c8ee'), disaster)
      tmpColor.lerp(targetColor.set('#5fd3e6'), mesh)
      dirLightRef.current.color.copy(tmpColor)
      dirLightRef.current.intensity = lerp(1.3, 1.95, disaster) * (1 - failure * 0.35) + mesh * 0.35
    }

    if (rimLightRef.current) {
      tmpColor.set('#28608a').lerp(targetColor.set('#44bce6'), disaster)
      tmpColor.lerp(targetColor.set('#22d3ee'), mesh)
      rimLightRef.current.color.copy(tmpColor)
      rimLightRef.current.intensity = lerp(0.95, 1.85, disaster) + mesh * 0.35
    }
  })

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={['#071222', 0.0095]} />
      <ambientLight ref={ambientLightRef} intensity={0.48} color="#8fb2d4" />
      <directionalLight
        ref={dirLightRef}
        position={[-18, 42, 24]}
        intensity={1.25}
        color="#9ec5ea"
      />
      <directionalLight
        ref={rimLightRef}
        position={[24, 18, -32]}
        intensity={0.95}
        color="#28608a"
      />
      <hemisphereLight args={['#1d3c5c', '#040811', 0.55]} />
    </>
  )
}
