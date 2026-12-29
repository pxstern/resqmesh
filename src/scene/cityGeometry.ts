import * as THREE from 'three'

export interface BuildingSpec {
  id: number
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  roofType: 'flat' | 'setback' | 'spire' | 'mech'
  tier: 'downtown' | 'mid' | 'edge'
  seed: number
  hasBeacon: boolean
  windowVariant: number
}

/** Deterministic PRNG so the skyline never jumps on hot reload */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function generateCityLayout(isCompact = false): BuildingSpec[] {
  const rand = mulberry32(20261229)
  const buildings: BuildingSpec[] = []
  let id = 0

  const cols = isCompact ? 8 : 11
  const rows = isCompact ? 6 : 8
  const spacingX = isCompact ? 7.6 : 6.4
  const spacingZ = isCompact ? 7.8 : 6.6

  for (let ix = 0; ix < cols; ix++) {
    for (let iz = 0; iz < rows; iz++) {
      const gx = (ix - (cols - 1) / 2) * spacingX
      const gz = (iz - (rows - 1) / 2) * spacingZ + 2

      // Carve a wide central avenue canyon so the camera looks cleanly toward the wave
      if (Math.abs(gx) < 4.1) continue

      // Keep waterfront open on the far negative Z side where the wave rises
      if (gz < -22) continue

      const distFromCenter = Math.hypot(gx * 0.85, (gz - 2) * 1.1)
      const jitterX = (rand() - 0.5) * 1.1
      const jitterZ = (rand() - 0.5) * 1.1

      let tier: BuildingSpec['tier'] = 'edge'
      let baseH = 5 + rand() * 8
      if (distFromCenter < 15) {
        tier = 'downtown'
        baseH = 14 + rand() * 19
      } else if (distFromCenter < 26) {
        tier = 'mid'
        baseH = 8 + rand() * 13
      }

      // Slight height boost framing the central avenue
      if (Math.abs(gx) > 4.2 && Math.abs(gx) < 11.5 && gz > -12 && gz < 12) {
        baseH += 4 + rand() * 6
      }

      const w = 3.0 + rand() * 2.1
      const d = 3.0 + rand() * 2.2
      const roofRoll = rand()
      let roofType: BuildingSpec['roofType'] = 'flat'
      if (tier === 'downtown' && roofRoll > 0.68) roofType = 'spire'
      else if (tier !== 'edge' && roofRoll > 0.42) roofType = 'setback'
      else if (roofRoll > 0.25) roofType = 'mech'

      buildings.push({
        id: id++,
        x: gx + jitterX,
        y: baseH / 2,
        z: gz + jitterZ,
        w,
        h: baseH,
        d,
        roofType,
        tier,
        seed: rand(),
        hasBeacon: tier === 'downtown' && baseH > 23 && rand() > 0.3,
        windowVariant: Math.floor(rand() * 3),
      })
    }
  }

  return buildings
}

/**
 * Generates crisp architectural glass curtain-wall emissive window textures on offscreen canvases.
 * Returns { map, emissiveMap } so buildings read as realistic modern architecture at night.
 */
export function createFacadeTextureSet(variant = 0): {
  colorMap: THREE.CanvasTexture
  windowMap: THREE.CanvasTexture
} {
  const width = 256
  const height = 512

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = width
  colorCanvas.height = height
  const cCtx = colorCanvas.getContext('2d')!

  const winCanvas = document.createElement('canvas')
  winCanvas.width = width
  winCanvas.height = height
  const wCtx = winCanvas.getContext('2d')!

  // Base dark architectural steel/concrete/glass
  const bg = cCtx.createLinearGradient(0, 0, 0, height)
  bg.addColorStop(0, variant === 0 ? '#111a29' : variant === 1 ? '#0e1724' : '#131d2d')
  bg.addColorStop(1, '#080e18')
  cCtx.fillStyle = bg
  cCtx.fillRect(0, 0, width, height)

  wCtx.fillStyle = '#000000'
  wCtx.fillRect(0, 0, width, height)

  const rand = mulberry32(991 + variant * 173)
  const cols = variant === 0 ? 10 : variant === 1 ? 8 : 12
  const rows = variant === 0 ? 28 : variant === 1 ? 22 : 32
  const padX = 3
  const padY = 4
  const cellW = width / cols
  const cellH = height / rows

  // Subtle horizontal structural mullions
  cCtx.fillStyle = 'rgba(180, 205, 230, 0.05)'
  for (let r = 0; r < rows; r++) {
    cCtx.fillRect(0, r * cellH, width, 1.5)
  }

  for (let r = 1; r < rows - 1; r++) {
    // Occasional lit office floors
    const floorLitBias = rand() > 0.72 ? 0.56 : 0.24
    for (let c = 0; c < cols; c++) {
      const x = c * cellW + padX
      const y = r * cellH + padY
      const rw = cellW - padX * 2
      const rh = cellH - padY * 2

      // Subtle glass reflection pane in color map
      const glassTone = 18 + Math.floor(rand() * 20)
      cCtx.fillStyle = `rgb(${glassTone}, ${glassTone + 12}, ${glassTone + 28})`
      cCtx.fillRect(x, y, rw, rh)

      if (rand() < floorLitBias) {
        // Mix of warm tungsten interiors and crisp cool office white-blue
        const isWarm = rand() > 0.42
        const intensity = 0.55 + rand() * 0.45
        if (isWarm) {
          const rCol = Math.floor(245 * intensity)
          const gCol = Math.floor(204 * intensity)
          const bCol = Math.floor(138 * intensity)
          wCtx.fillStyle = `rgb(${rCol},${gCol},${bCol})`
        } else {
          const rCol = Math.floor(165 * intensity)
          const gCol = Math.floor(215 * intensity)
          const bCol = Math.floor(248 * intensity)
          wCtx.fillStyle = `rgb(${rCol},${gCol},${bCol})`
        }
        wCtx.fillRect(x, y, rw, rh)
      }
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas)
  colorMap.colorSpace = THREE.SRGBColorSpace
  colorMap.wrapS = THREE.RepeatWrapping
  colorMap.wrapT = THREE.ClampToEdgeWrapping
  colorMap.anisotropy = 4

  const windowMap = new THREE.CanvasTexture(winCanvas)
  windowMap.colorSpace = THREE.SRGBColorSpace
  windowMap.wrapS = THREE.RepeatWrapping
  windowMap.wrapT = THREE.ClampToEdgeWrapping
  windowMap.anisotropy = 4

  return { colorMap, windowMap }
}

/** Shared key 3D coordinates for the city's telecom towers and 5-hop ResQ Mesh SOS route */
export const TELECOM_TOWERS = [
  { x: -5.4, z: -2.0, h: 33 },
  { x: 6.4, z: -9.5, h: 36 },
  { x: -11.5, z: 9.0, h: 30 },
]

export interface SceneNodeSpec {
  id: string
  label: string
  shortRole: string
  position: [number, number, number]
  role: 'victim' | 'relay' | 'gateway' | 'responder'
  isSosHop?: boolean
}

export const SCENE_MESH_NODES: SceneNodeSpec[] = [
  // Primary 5-hop SOS path (positioned comfortably inside 16:9 viewport)
  { id: 'DEV-408', label: 'Victim Device', shortRole: 'VICTIM', position: [-6.5, 2.0, 12.0], role: 'victim', isSosHop: true },
  { id: 'RLY-01', label: 'Relay 01', shortRole: 'RELAY 01', position: [-9.2, 16.5, 4.2], role: 'relay', isSosHop: true },
  { id: 'RLY-02', label: 'Relay 02', shortRole: 'RELAY 02', position: [3.2, 23.0, -2.0], role: 'relay', isSosHop: true },
  { id: 'GW-01', label: 'Gateway', shortRole: 'GATEWAY', position: [13.5, 19.8, -9.5], role: 'gateway', isSosHop: true },
  { id: 'RSP-01', label: 'Responder', shortRole: 'RESPONDER', position: [20.5, 10.5, 4.2], role: 'responder', isSosHop: true },

  // Secondary city mesh nodes for rich network density
  { id: 'RLY-03', label: 'Relay 03', shortRole: 'RELAY', position: [6.8, 12.2, 11.4], role: 'relay' },
  { id: 'RLY-04', label: 'Relay 04', shortRole: 'RELAY', position: [-14.2, 19.4, -4.5], role: 'relay' },
  { id: 'RLY-05', label: 'Relay 05', shortRole: 'RELAY', position: [-19.4, 11.2, 8.6], role: 'relay' },
  { id: 'RLY-06', label: 'Relay 06', shortRole: 'RELAY', position: [14.8, 15.0, 8.2], role: 'relay' },
  { id: 'RLY-07', label: 'Relay 07', shortRole: 'RELAY', position: [-6.5, 24.4, -10.8], role: 'relay' },
  { id: 'RLY-08', label: 'Relay 08', shortRole: 'RELAY', position: [1.5, 14.2, -16.8], role: 'relay' },
  { id: 'RLY-09', label: 'Relay 09', shortRole: 'RELAY', position: [-16.0, 12.0, -15.5], role: 'relay' },
  { id: 'RLY-10', label: 'Relay 10', shortRole: 'RELAY', position: [18.5, 11.8, 16.5], role: 'relay' },
  { id: 'DEV-512', label: 'Citizen Node', shortRole: 'NODE', position: [1.4, 1.3, 18.2], role: 'victim' },
  { id: 'DEV-619', label: 'Clinic Beacon', shortRole: 'NODE', position: [-11.8, 5.2, 16.8], role: 'victim' },
]

export const SOS_ROUTE_IDS = ['DEV-408', 'RLY-01', 'RLY-02', 'GW-01', 'RSP-01']

export const SCENE_MESH_LINKS: [string, string][] = [
  // Primary SOS route
  ['DEV-408', 'RLY-01'],
  ['RLY-01', 'RLY-02'],
  ['RLY-02', 'GW-01'],
  ['GW-01', 'RSP-01'],
  // Supporting redundant links
  ['DEV-408', 'RLY-03'],
  ['DEV-512', 'RLY-03'],
  ['DEV-512', 'RLY-01'],
  ['DEV-619', 'RLY-05'],
  ['DEV-619', 'RLY-01'],
  ['RLY-01', 'RLY-04'],
  ['RLY-01', 'RLY-07'],
  ['RLY-01', 'RLY-03'],
  ['RLY-04', 'RLY-05'],
  ['RLY-04', 'RLY-07'],
  ['RLY-04', 'RLY-09'],
  ['RLY-07', 'RLY-08'],
  ['RLY-07', 'RLY-02'],
  ['RLY-08', 'RLY-02'],
  ['RLY-08', 'GW-01'],
  ['RLY-02', 'RLY-03'],
  ['RLY-02', 'RLY-06'],
  ['RLY-03', 'RLY-06'],
  ['RLY-03', 'RLY-10'],
  ['RLY-06', 'GW-01'],
  ['RLY-06', 'RSP-01'],
  ['RLY-06', 'RLY-10'],
  ['RLY-09', 'RLY-08'],
]
