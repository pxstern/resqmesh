import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createFacadeTextureSet, generateCityLayout } from './cityGeometry'
import { storyScrollState, smoothstep, lerp, clamp01 } from '../state/storyStore'

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGlowColor;
  uniform float uGlowIntensity;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    float horizonBand = pow(1.0 - abs(dir.y), 4.0);
    vec3 col = mix(uHorizonColor, uZenithColor, smoothstep(0.42, 0.92, h));

    // Subtle atmospheric moonlight / ocean horizon glow behind skyline (-Z)
    float backDir = max(0.0, dot(normalize(vec3(dir.x, dir.y * 0.55, dir.z)), normalize(vec3(0.0, 0.14, -1.0))));
    col += uGlowColor * (pow(backDir, 3.8) * uGlowIntensity + horizonBand * 0.18);

    gl_FragColor = vec4(col, 1.0);
  }
`

interface CitySceneProps {
  isCompact?: boolean
}

interface TrafficStreak {
  x: number
  z: number
  speed: number
  len: number
  isFront: boolean
}

const BAND_COUNT = 6

export function CityScene({ isCompact = false }: CitySceneProps) {
  const buildings = useMemo(() => generateCityLayout(isCompact), [isCompact])
  const trafficRef = useRef<THREE.Group>(null)
  const streetGlowMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const horizonMistRef = useRef<THREE.MeshBasicMaterial>(null)

  const skyUniforms = useMemo(
    () => ({
      uZenithColor: { value: new THREE.Color('#02050b') },
      uHorizonColor: { value: new THREE.Color('#0d1c30') },
      uGlowColor: { value: new THREE.Color('#1f5378') },
      uGlowIntensity: { value: 0.48 },
    }),
    []
  )

  // Procedural crisp glass skyscraper facade textures (3 variants)
  const textureSets = useMemo(() => [0, 1, 2].map((v) => createFacadeTextureSet(v)), [])

  // Banded materials so the blackout sweeps smoothly along Z synchronized with the ocean wave!
  const bandedMaterials = useMemo(() => {
    const mats: THREE.MeshStandardMaterial[] = []
    for (let b = 0; b < BAND_COUNT; b++) {
      const tex = textureSets[b % textureSets.length]
      const mat = new THREE.MeshStandardMaterial({
        map: tex.colorMap,
        emissiveMap: tex.windowMap,
        emissive: new THREE.Color('#e6edf5'),
        emissiveIntensity: 1.35,
        roughness: 0.36,
        metalness: 0.58,
      })
      mats.push(mat)
    }
    return mats
  }, [textureSets])

  const darkTrimMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0e1726',
        roughness: 0.55,
        metalness: 0.65,
      }),
    []
  )

  const beaconMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ef6060',
        transparent: true,
        opacity: 0.85,
      }),
    []
  )

  const distantSilhouettes = useMemo(() => {
    const items: { x: number; z: number; w: number; h: number; d: number }[] = []
    for (let i = 0; i < 20; i++) {
      const angle = (i / 19) * Math.PI * 1.1 - Math.PI * 0.55
      const r = 46 + (i % 3) * 8
      items.push({
        x: Math.sin(angle) * r * 1.35,
        z: -Math.cos(angle) * r * 0.72 - 18,
        w: 4.5 + (i % 4) * 1.8,
        h: 8 + ((i * 5) % 11),
        d: 4.5 + (i % 3) * 1.4,
      })
    }
    return items
  }, [])

  const trafficStreaks = useMemo<TrafficStreak[]>(() => {
    const list: TrafficStreak[] = []
    const count = isCompact ? 14 : 26
    for (let i = 0; i < count; i++) {
      const lane = i % 2 === 0 ? -1.45 : 1.45
      list.push({
        x: lane + ((i % 3) - 1) * 0.35,
        z: -32 + (i / count) * 66,
        speed: (i % 2 === 0 ? 1 : -1) * (4.2 + (i % 5) * 1.3),
        len: 1.8 + (i % 3) * 0.9,
        isFront: i % 2 === 0,
      })
    }
    return list
  }, [isCompact])

  useEffect(() => {
    return () => {
      textureSets.forEach((s) => {
        s.colorMap.dispose()
        s.windowMap.dispose()
      })
      bandedMaterials.forEach((m) => m.dispose())
      darkTrimMat.dispose()
      beaconMat.dispose()
    }
  }, [textureSets, bandedMaterials, darkTrimMat, beaconMat])

  const tmpColorA = useMemo(() => new THREE.Color(), [])
  const tmpColorB = useMemo(() => new THREE.Color(), [])
  const tmpColorC = useMemo(() => new THREE.Color(), [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const p = storyScrollState.smoothProgress
    const t = state.clock.elapsedTime
    const waveFrontZ = lerp(-24.0, 22.0, smoothstep(0.14, 0.56, p))

    // Transition sky dome atmosphere smoothly across the 6 scenes
    const disasterAmt = smoothstep(0.14, 0.36, p)
    const failureAmt = smoothstep(0.38, 0.54, p)
    const meshAmt = smoothstep(0.58, 0.78, p)

    tmpColorA.set('#0c1b30').lerp(tmpColorB.set('#0d2c4a'), disasterAmt)
    tmpColorA.lerp(tmpColorB.set('#060b14'), failureAmt * 0.78)
    tmpColorA.lerp(tmpColorB.set('#071d2c'), meshAmt)
    skyUniforms.uHorizonColor.value.copy(tmpColorA)

    tmpColorC.set('#1f5378').lerp(tmpColorB.set('#38a3d1'), disasterAmt)
    tmpColorC.lerp(tmpColorB.set('#182030'), failureAmt * 0.76)
    tmpColorC.lerp(tmpColorB.set('#17859e'), meshAmt)
    skyUniforms.uGlowColor.value.copy(tmpColorC)
    skyUniforms.uGlowIntensity.value = lerp(0.46, 0.76, disasterAmt) * (1 - failureAmt * 0.55) + meshAmt * 0.25

    // Master outage dimming ensures skyscrapers visibly black out right on cue in Scene 3
    const masterOutage = 1.0 - smoothstep(0.30, 0.45, p) * 0.92

    // Rolling blackout across city Z bands synchronized with the sweeping wave crest
    for (let b = 0; b < BAND_COUNT; b++) {
      const bandZ = lerp(-24, 24, b / (BAND_COUNT - 1))
      const hitProgress = smoothstep(bandZ - 8.0, bandZ + 4.5, waveFrontZ)
      const flicker =
        hitProgress > 0.08 && hitProgress < 0.82 && !storyScrollState.reducedMotion
          ? 0.62 + 0.38 * Math.sin(t * 28.0 + b * 17.3) * Math.sin(t * 11.7 + b * 5.1)
          : 1.0

      const residual = meshAmt * 0.14
      const intensity = clamp01(1.0 - hitProgress) * masterOutage * 1.42 * flicker + residual

      const mat = bandedMaterials[b]
      mat.emissiveIntensity = Math.max(0.025, intensity)
      if (meshAmt > 0.05) {
        mat.emissive.set('#e6edf5').lerp(tmpColorB.set('#7fd9ec'), meshAmt * 0.78)
      } else {
        mat.emissive.set('#e8eef5')
      }
    }

    // Aviation warning beacons blink normally, then extinguish during blackout
    const blink = Math.sin(t * 2.4) > 0.25 ? 1.0 : 0.22
    const outageFade = 1.0 - smoothstep(0.34, 0.46, p)
    beaconMat.opacity = blink * outageFade * 0.92

    // Street glow fades as city floods
    if (streetGlowMatRef.current) {
      const floodOut = 1.0 - smoothstep(0.32, 0.54, p)
      streetGlowMatRef.current.opacity = floodOut * 0.42
    }

    // Atmospheric low sea mist drifts quietly across the waterfront
    if (horizonMistRef.current) {
      horizonMistRef.current.opacity = lerp(0.06, 0.12, disasterAmt) * (1 - meshAmt * 0.3)
    }

    // Animate avenue light-streak traffic
    if (trafficRef.current && !storyScrollState.reducedMotion) {
      const children = trafficRef.current.children
      const aliveAlpha = 1.0 - smoothstep(0.28, 0.48, p)
      for (let i = 0; i < trafficStreaks.length; i++) {
        const s = trafficStreaks[i]
        s.z += s.speed * dt
        if (s.z > 32) s.z = -32
        if (s.z < -32) s.z = 32
        const mesh = children[i] as THREE.Mesh
        if (mesh) {
          mesh.position.z = s.z
          const mat = mesh.material as THREE.MeshBasicMaterial
          mat.opacity = aliveAlpha * 0.75
        }
      }
    }
  })

  return (
    <group>
      {/* Atmospheric night sky dome */}
      <mesh>
        <sphereGeometry args={[125, 32, 24]} />
        <shaderMaterial
          uniforms={skyUniforms}
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Deep ground city plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[180, 160]} />
        <meshStandardMaterial color="#050a14" roughness={0.62} metalness={0.42} />
      </mesh>

      {/* Central avenue wet asphalt strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 2]}>
        <planeGeometry args={[7.8, 92]} />
        <meshStandardMaterial color="#070e1a" roughness={0.28} metalness={0.72} />
      </mesh>

      {/* Subtle avenue centerline dashes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 2]}>
        <planeGeometry args={[0.16, 76]} />
        <meshBasicMaterial ref={streetGlowMatRef} color="#a9cce3" transparent opacity={0.42} />
      </mesh>

      {/* Distant atmospheric skyline silhouettes for depth */}
      <group>
        {distantSilhouettes.map((s, idx) => (
          <mesh key={idx} position={[s.x, s.h / 2, s.z]}>
            <boxGeometry args={[s.w, s.h, s.d]} />
            <meshBasicMaterial color="#07111e" transparent opacity={0.72} />
          </mesh>
        ))}
      </group>

      {/* Low translucent waterfront sea mist veil */}
      <mesh position={[0, 7.5, -24]} renderOrder={0}>
        <planeGeometry args={[130, 18]} />
        <meshBasicMaterial
          ref={horizonMistRef}
          color="#1e4969"
          transparent
          opacity={0.18}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Primary modern city buildings */}
      {buildings.map((b) => {
        // Assign building to its Z blackout band
        const normZ = clamp01((b.z + 24) / 48)
        const bandIdx = Math.min(BAND_COUNT - 1, Math.floor(normZ * BAND_COUNT))
        const mat = bandedMaterials[bandIdx]

        return (
          <group key={b.id} position={[b.x, 0, b.z]}>
            {/* Main tower shaft */}
            <mesh position={[0, b.h / 2, 0]} material={mat}>
              <boxGeometry args={[b.w, b.h, b.d]} />
            </mesh>

            {/* Dark parapet / roofline cap */}
            <mesh position={[0, b.h + 0.16, 0]} material={darkTrimMat}>
              <boxGeometry args={[b.w * 1.03, 0.32, b.d * 1.03]} />
            </mesh>

            {/* Setback upper architectural tier */}
            {b.roofType === 'setback' && (
              <mesh position={[0, b.h + 1.5, 0]} material={mat}>
                <boxGeometry args={[b.w * 0.68, 2.8, b.d * 0.68]} />
              </mesh>
            )}

            {/* Rooftop mechanical penthouse */}
            {b.roofType === 'mech' && (
              <mesh position={[b.w * 0.12, b.h + 0.72, -b.d * 0.1]} material={darkTrimMat}>
                <boxGeometry args={[b.w * 0.44, 1.1, b.d * 0.44]} />
              </mesh>
            )}

            {/* Architectural crown + slender spire */}
            {b.roofType === 'spire' && (
              <group>
                <mesh position={[0, b.h + 1.3, 0]} material={mat}>
                  <boxGeometry args={[b.w * 0.56, 2.4, b.d * 0.56]} />
                </mesh>
                <mesh position={[0, b.h + 4.8, 0]} material={darkTrimMat}>
                  <cylinderGeometry args={[0.04, 0.12, 4.8, 6]} />
                </mesh>
              </group>
            )}

            {/* Subtle rooftop aviation beacon */}
            {b.hasBeacon && (
              <mesh position={[0, b.h + (b.roofType === 'spire' ? 7.3 : 0.7), 0]} material={beaconMat}>
                <sphereGeometry args={[0.16, 8, 8]} />
              </mesh>
            )}
          </group>
        )
      })}

      {/* Avenue moving light-streak traffic (alive city before disaster) */}
      <group ref={trafficRef}>
        {trafficStreaks.map((s, idx) => (
          <mesh key={idx} position={[s.x, 0.22, s.z]}>
            <boxGeometry args={[0.14, 0.08, s.len]} />
            <meshBasicMaterial
              color={s.isFront ? '#f5d9a4' : '#e05858'}
              transparent
              opacity={0.7}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}
