import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import {
  SCENE_MESH_LINKS,
  SCENE_MESH_NODES,
  SOS_ROUTE_IDS,
  TELECOM_TOWERS,
} from './cityGeometry'
import { storyScrollState, smoothstep, lerp, clamp01 } from '../state/storyStore'

interface MeshNetworkProps {
  onActiveHopChange?: (hop: number) => void
}

function makeArcCurve(a: [number, number, number], b: [number, number, number], lift = 2.6) {
  const va = new THREE.Vector3(...a)
  const vb = new THREE.Vector3(...b)
  const mid = va.clone().lerp(vb, 0.5)
  mid.y += lift
  return new THREE.QuadraticBezierCurve3(va, mid, vb)
}

export function MeshNetwork({ onActiveHopChange }: MeshNetworkProps) {
  const [showSosLabels, setShowSosLabels] = useState(false)
  const lastHopRef = useRef(-1)
  const labelVisRef = useRef(false)

  const towerRingRefs = useRef<(THREE.Mesh | null)[]>([])
  const cellLineRefs = useRef<(THREE.Mesh | null)[]>([])
  const sosPacketRef = useRef<THREE.Group>(null)
  const sosTrailRef = useRef<THREE.Mesh>(null)
  const sosPulseRingRefs = useRef<(THREE.Mesh | null)[]>([])
  const linkGroupRef = useRef<THREE.Group>(null)

  const nodeMap = useMemo(() => {
    const map = new Map<string, (typeof SCENE_MESH_NODES)[number]>()
    for (const n of SCENE_MESH_NODES) map.set(n.id, n)
    return map
  }, [])

  // Shared animated materials so EVERY node, link, halo, and tower updates uniformly in 1 call
  const materials = useMemo(() => {
    return {
      towerNode: new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.85 }),
      meshLink: new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      primaryLink: new THREE.MeshBasicMaterial({
        color: '#52ecff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      nodeCore: new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0 }),
      victimCore: new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0 }),
      halo: new THREE.MeshBasicMaterial({
        color: '#0ea5c6',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      anchorLine: new THREE.MeshBasicMaterial({
        color: '#1f6f8b',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    }
  }, [])

  // Precompute telecom tower backhaul arcs
  const cellArcs = useMemo(() => {
    const pairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 0],
    ]
    return pairs.map(([i, j]) => {
      const a: [number, number, number] = [TELECOM_TOWERS[i].x, TELECOM_TOWERS[i].h, TELECOM_TOWERS[i].z]
      const b: [number, number, number] = [TELECOM_TOWERS[j].x, TELECOM_TOWERS[j].h, TELECOM_TOWERS[j].z]
      const curve = makeArcCurve(a, b, 3.8)
      return new THREE.TubeGeometry(curve, 24, 0.075, 6, false)
    })
  }, [])

  // Precompute all ResQ Mesh secondary arc tubes
  const secondaryLinks = useMemo(() => {
    const sosPairs = new Set<string>()
    for (let i = 0; i < SOS_ROUTE_IDS.length - 1; i++) {
      sosPairs.add(`${SOS_ROUTE_IDS[i]}->${SOS_ROUTE_IDS[i + 1]}`)
      sosPairs.add(`${SOS_ROUTE_IDS[i + 1]}->${SOS_ROUTE_IDS[i]}`)
    }
    return SCENE_MESH_LINKS.filter(([a, b]) => !sosPairs.has(`${a}->${b}`)).map(([a, b], idx) => {
      const na = nodeMap.get(a)!
      const nb = nodeMap.get(b)!
      const curve = makeArcCurve(na.position, nb.position, 1.8 + (idx % 3) * 0.75)
      return {
        key: `${a}-${b}`,
        geo: new THREE.TubeGeometry(curve, 18, 0.048, 5, false),
      }
    })
  }, [nodeMap])

  // Primary 5-hop SOS curve (segmented + unified spline for traveling packet)
  const { sosSegmentGeos, sosFullCurve, sosNodes } = useMemo(() => {
    const nodes = SOS_ROUTE_IDS.map((id) => nodeMap.get(id)!)
    const segs: THREE.TubeGeometry[] = []
    const pts: THREE.Vector3[] = []

    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i].position
      const b = nodes[i + 1].position
      const curve = makeArcCurve(a, b, i === 0 ? 3.4 : 2.8)
      segs.push(new THREE.TubeGeometry(curve, 28, 0.11, 8, false))
      const sampled = curve.getPoints(18)
      if (i > 0) sampled.shift()
      pts.push(...sampled)
    }

    return {
      sosSegmentGeos: segs,
      sosFullCurve: new THREE.CatmullRomCurve3(pts),
      sosNodes: nodes,
    }
  }, [nodeMap])

  useEffect(() => {
    return () => {
      cellArcs.forEach((g) => g.dispose())
      secondaryLinks.forEach((l) => l.geo.dispose())
      sosSegmentGeos.forEach((g) => g.dispose())
      Object.values(materials).forEach((m) => m.dispose())
    }
  }, [cellArcs, secondaryLinks, sosSegmentGeos, materials])

  const tmpColA = useMemo(() => new THREE.Color(), [])
  const tmpColB = useMemo(() => new THREE.Color(), [])
  const tmpPos = useMemo(() => new THREE.Vector3(), [])
  const tmpTrailPos = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const p = storyScrollState.smoothProgress

    // ---- SCENES 1-3: Conventional Cellular Infrastructure ----
    const failStart = smoothstep(0.32, 0.46, p)
    const cellDeath = 1.0 - smoothstep(0.55, 0.65, p)

    tmpColA.set('#7dd3fc').lerp(tmpColB.set('#e55353'), failStart)

    const flicker =
      failStart > 0.2 && failStart < 0.92 && !storyScrollState.reducedMotion
        ? 0.55 + 0.45 * Math.sin(t * 16.0)
        : 1.0
    materials.towerNode.color.copy(tmpColA)
    materials.towerNode.opacity = cellDeath * (0.68 + 0.32 * flicker)

    for (let i = 0; i < TELECOM_TOWERS.length; i++) {
      const ring = towerRingRefs.current[i]
      if (!ring) continue
      const phase = ((t * (storyScrollState.reducedMotion ? 0.14 : 0.42) + i * 0.33) % 1)
      const scale = lerp(0.5, 5.4, phase)
      ring.scale.set(scale, scale, scale)
      const mat = ring.material as THREE.MeshBasicMaterial
      mat.color.copy(tmpColA)
      const pulseAlpha = (1 - phase) * 0.52 * (1 - failStart * 0.45) * cellDeath
      mat.opacity = Math.max(0, pulseAlpha)
    }

    for (let i = 0; i < cellLineRefs.current.length; i++) {
      const mesh = cellLineRefs.current[i]
      if (!mesh) continue
      const mat = mesh.material as THREE.MeshBasicMaterial
      mat.color.copy(tmpColA)
      const snap = failStart > 0.62 + i * 0.1 ? 0 : 1
      mat.opacity = (1 - failStart * 0.62) * snap * cellDeath * 0.58
    }

    // ---- SCENES 4-6: ResQ Mesh Activation & Multi-Hop Topology ----
    const meshWake = smoothstep(0.57, 0.72, p)
    const sosActive = smoothstep(0.74, 0.84, p)

    materials.nodeCore.opacity = meshWake * 0.96
    materials.victimCore.opacity = meshWake * 0.98
    const pulse = storyScrollState.reducedMotion ? 1.0 : 0.82 + 0.18 * Math.sin(t * 2.6)
    materials.halo.opacity = meshWake * 0.36 * pulse
    materials.anchorLine.opacity = meshWake * 0.42
    materials.meshLink.opacity = meshWake * lerp(0.52, 0.28, sosActive)
    materials.primaryLink.opacity = meshWake * lerp(0.55, 0.94, sosActive)

    if (linkGroupRef.current) {
      const children = linkGroupRef.current.children
      for (let i = 0; i < children.length; i++) {
        const thresh = i / Math.max(1, children.length)
        const show = smoothstep(0.58 + thresh * 0.12, 0.63 + thresh * 0.12, p)
        children[i].visible = show > 0.02
      }
    }

    // ---- SCENE 5: Glowing SOS Packet Journey ----
    const shouldShowLabels = p > 0.76 && p < 0.95 && !storyScrollState.inCommandCenter
    if (shouldShowLabels !== labelVisRef.current) {
      labelVisRef.current = shouldShowLabels
      setShowSosLabels(shouldShowLabels)
    }

    if (sosPacketRef.current && sosTrailRef.current) {
      const isVisible = sosActive > 0.02
      sosPacketRef.current.visible = isVisible
      sosTrailRef.current.visible = isVisible

      if (isVisible) {
        const cycle = storyScrollState.reducedMotion
          ? clamp01((p - 0.77) / 0.15)
          : (t * 0.22) % 1.0
        const u = clamp01(cycle)
        sosFullCurve.getPointAt(u, tmpPos)
        sosPacketRef.current.position.copy(tmpPos)

        const trailU = Math.max(0, u - 0.04)
        sosFullCurve.getPointAt(trailU, tmpTrailPos)
        sosTrailRef.current.position.copy(tmpTrailPos)

        const hopIndex = Math.min(4, Math.floor(u * 4.99))
        storyScrollState.activeHop = hopIndex
        if (hopIndex !== lastHopRef.current) {
          lastHopRef.current = hopIndex
          onActiveHopChange?.(hopIndex)
        }

        for (let i = 0; i < sosNodes.length; i++) {
          const ring = sosPulseRingRefs.current[i]
          if (!ring) continue
          const nodeU = i / (sosNodes.length - 1)
          const dist = Math.abs(u - nodeU)
          const active = Math.max(0, 1 - dist * 5.2)
          const s = lerp(1.0, 4.4, 1 - active)
          ring.scale.set(s, s, s)
          const mat = ring.material as THREE.MeshBasicMaterial
          mat.opacity = active * 0.78 * sosActive
        }
      }
    }
  })

  return (
    <group>
      {/* Conventional Telecom Towers (Scenes 1–3) */}
      {TELECOM_TOWERS.map((tw, idx) => (
        <group key={`tw-${idx}`} position={[tw.x, 0, tw.z]}>
          <mesh position={[0, tw.h / 2, 0]}>
            <cylinderGeometry args={[0.1, 0.28, tw.h, 6]} />
            <meshStandardMaterial color="#1f2d42" roughness={0.5} metalness={0.75} />
          </mesh>
          <mesh position={[0, tw.h + 0.35, 0]} material={materials.towerNode}>
            <sphereGeometry args={[0.34, 12, 12]} />
          </mesh>
          <mesh
            ref={(el) => {
              towerRingRefs.current[idx] = el
            }}
            position={[0, tw.h + 0.25, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.72, 0.94, 32]} />
            <meshBasicMaterial color="#7dd3fc" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* Conventional Cellular Backhaul Links */}
      {cellArcs.map((geo, idx) => (
        <mesh
          key={`cell-arc-${idx}`}
          ref={(el) => {
            cellLineRefs.current[idx] = el
          }}
          geometry={geo}
        >
          <meshBasicMaterial color="#7dd3fc" transparent opacity={0.48} depthWrite={false} />
        </mesh>
      ))}

      {/* ResQ Mesh Secondary Multi-Hop Arcs */}
      <group ref={linkGroupRef}>
        {secondaryLinks.map((link) => (
          <mesh key={link.key} geometry={link.geo} material={materials.meshLink} />
        ))}
      </group>

      {/* Primary 5-Hop Emergency SOS Route */}
      {sosSegmentGeos.map((geo, idx) => (
        <mesh key={`sos-seg-${idx}`} geometry={geo} material={materials.primaryLink} />
      ))}

      {/* ResQ Mesh Nodes & Halos */}
      {SCENE_MESH_NODES.map((node) => {
        const isPrimary = Boolean(node.isSosHop)
        const baseRadius = node.role === 'gateway' || node.role === 'responder' ? 0.58 : isPrimary ? 0.44 : 0.3
        const primaryIndex = SOS_ROUTE_IDS.indexOf(node.id)

        return (
          <group key={node.id} position={node.position}>
            <mesh material={node.role === 'victim' && isPrimary ? materials.victimCore : materials.nodeCore}>
              <sphereGeometry args={[baseRadius, 14, 14]} />
            </mesh>
            <mesh material={materials.halo}>
              <sphereGeometry args={[baseRadius * 2.6, 14, 14]} />
            </mesh>
            {(node.role === 'gateway' || node.role === 'responder') && (
              <mesh position={[0, -node.position[1] / 2, 0]} material={materials.anchorLine}>
                <cylinderGeometry args={[0.05, 0.05, node.position[1], 6]} />
              </mesh>
            )}
            {primaryIndex >= 0 && (
              <mesh
                ref={(el) => {
                  sosPulseRingRefs.current[primaryIndex] = el
                }}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[0.68, 0.88, 28]} />
                <meshBasicMaterial color="#67e8f9" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
            )}
            {showSosLabels && isPrimary && (
              <Html center distanceFactor={36} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
                <div className="whitespace-nowrap rounded border border-cyan-300/35 bg-[#040c16]/80 px-2 py-0.5 font-mono text-[9px] tracking-[0.16em] text-cyan-200 backdrop-blur-md">
                  {node.shortRole}
                </div>
              </Html>
            )}
          </group>
        )
      })}

      {/* Traveling Glowing SOS Packet Core */}
      <group ref={sosPacketRef} visible={false}>
        <mesh>
          <sphereGeometry args={[0.56, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.45, 16, 16]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <pointLight color="#38e8ff" intensity={22} distance={18} decay={2} />
      </group>

      {/* Luminous Packet Trail */}
      <mesh ref={sosTrailRef} visible={false}>
        <sphereGeometry args={[0.4, 12, 12]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  )
}
