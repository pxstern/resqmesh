export type NodeRole = 'victim' | 'relay' | 'gateway' | 'responder'

export type NodeStatus = 'online' | 'degraded' | 'offline'

export interface MeshNode {
  id: string
  label: string
  role: NodeRole
  sector: string
  /** Tactical 2D map coordinates [0..1000] x [0..600] */
  mapX: number
  mapY: number
  /** Geographic display coordinate */
  lat: string
  lon: string
  status: NodeStatus
  battery: number
  solarInputW: number
  snrDb: number
  elevationM: number
  firmware: string
  lastSeenSec: number
  packetsRelayed: number
  inFloodZone: boolean
}

export interface MeshEdge {
  from: string
  to: string
  distanceM: number
  rssiDbm: number
  band: 'LoRa 915' | 'BLE 5.3' | 'UWB' | 'Sat-Backhaul'
}

export type IncidentPriority = 'critical' | 'high' | 'moderate'
export type IncidentState = 'open' | 'acknowledged' | 'dispatched' | 'resolved'

export interface SosIncident {
  id: string
  code: string
  sourceNodeId: string
  targetNodeId: string
  victimCount: number
  category: string
  sector: string
  summary: string
  priority: IncidentPriority
  state: IncidentState
  timestamp: string
  hopCount: number
  latencyMs: number
  batteryPct: number
  assignedUnitId?: string
}

export interface ResponderUnit {
  id: string
  callsign: string
  type: 'SAR Boat' | 'Aerial Relay' | 'EMT Squad' | 'Command Van'
  sector: string
  status: 'standby' | 'deployed' | 'returning'
  linkedGatewayId: string
  crewCount: number
  readinessPct: number
  etaMin: number
  currentTask: string
}

export interface TelemetryEvent {
  id: string
  time: string
  level: 'info' | 'warn' | 'critical' | 'mesh'
  message: string
  nodeId?: string
}

export const INITIAL_NODES: MeshNode[] = [
  {
    id: 'DEV-408',
    label: 'Victim Device',
    role: 'victim',
    sector: 'Harbor Block C',
    mapX: 162,
    mapY: 416,
    lat: '13.0819°N',
    lon: '80.2894°E',
    status: 'online',
    battery: 34,
    solarInputW: 0,
    snrDb: 8.4,
    elevationM: 4,
    firmware: 'v2.4.1-sos',
    lastSeenSec: 2,
    packetsRelayed: 19,
    inFloodZone: true,
  },
  {
    id: 'DEV-512',
    label: 'Citizen Handset',
    role: 'victim',
    sector: 'East Pier 04',
    mapX: 256,
    mapY: 492,
    lat: '13.0784°N',
    lon: '80.2921°E',
    status: 'online',
    battery: 22,
    solarInputW: 0,
    snrDb: 6.1,
    elevationM: 3,
    firmware: 'v2.4.1-sos',
    lastSeenSec: 5,
    packetsRelayed: 8,
    inFloodZone: true,
  },
  {
    id: 'DEV-619',
    label: 'Clinic Beacon',
    role: 'victim',
    sector: 'Midtown Basin',
    mapX: 432,
    mapY: 454,
    lat: '13.0802°N',
    lon: '80.2788°E',
    status: 'degraded',
    battery: 48,
    solarInputW: 1.2,
    snrDb: 5.2,
    elevationM: 7,
    firmware: 'v2.3.8',
    lastSeenSec: 11,
    packetsRelayed: 42,
    inFloodZone: true,
  },
  {
    id: 'RLY-01',
    label: 'Mercer Roof Relay',
    role: 'relay',
    sector: 'Harbor Block A',
    mapX: 298,
    mapY: 326,
    lat: '13.0846°N',
    lon: '80.2849°E',
    status: 'online',
    battery: 88,
    solarInputW: 12.4,
    snrDb: 13.8,
    elevationM: 38,
    firmware: 'v3.1.0-rly',
    lastSeenSec: 1,
    packetsRelayed: 1428,
    inFloodZone: true,
  },
  {
    id: 'RLY-02',
    label: 'Civic Spire Relay',
    role: 'relay',
    sector: 'Central Plaza',
    mapX: 482,
    mapY: 256,
    lat: '13.0872°N',
    lon: '80.2764°E',
    status: 'online',
    battery: 92,
    solarInputW: 16.0,
    snrDb: 15.1,
    elevationM: 64,
    firmware: 'v3.1.0-rly',
    lastSeenSec: 1,
    packetsRelayed: 2914,
    inFloodZone: false,
  },
  {
    id: 'RLY-03',
    label: 'Transit Overpass',
    role: 'relay',
    sector: 'South Causeway',
    mapX: 356,
    mapY: 422,
    lat: '13.0815°N',
    lon: '80.2819°E',
    status: 'online',
    battery: 76,
    solarInputW: 9.8,
    snrDb: 11.4,
    elevationM: 21,
    firmware: 'v3.1.0-rly',
    lastSeenSec: 2,
    packetsRelayed: 864,
    inFloodZone: true,
  },
  {
    id: 'RLY-04',
    label: 'Library Solar Node',
    role: 'relay',
    sector: 'North Quarter',
    mapX: 388,
    mapY: 166,
    lat: '13.0914°N',
    lon: '80.2801°E',
    status: 'online',
    battery: 83,
    solarInputW: 14.2,
    snrDb: 12.6,
    elevationM: 32,
    firmware: 'v3.1.0-rly',
    lastSeenSec: 2,
    packetsRelayed: 1105,
    inFloodZone: false,
  },
  {
    id: 'RLY-05',
    label: 'Drone Tether 02',
    role: 'relay',
    sector: 'East Basin',
    mapX: 554,
    mapY: 382,
    lat: '13.0828°N',
    lon: '80.2712°E',
    status: 'online',
    battery: 69,
    solarInputW: 0,
    snrDb: 16.4,
    elevationM: 92,
    firmware: 'v3.2.0-air',
    lastSeenSec: 1,
    packetsRelayed: 1733,
    inFloodZone: false,
  },
  {
    id: 'RLY-06',
    label: 'West Tower Bridge',
    role: 'relay',
    sector: 'West District',
    mapX: 604,
    mapY: 172,
    lat: '13.0910°N',
    lon: '80.2684°E',
    status: 'online',
    battery: 95,
    solarInputW: 18.6,
    snrDb: 14.3,
    elevationM: 58,
    firmware: 'v3.1.0-rly',
    lastSeenSec: 1,
    packetsRelayed: 2042,
    inFloodZone: false,
  },
  {
    id: 'RLY-07',
    label: 'Station Concourse',
    role: 'relay',
    sector: 'Rail Interchange',
    mapX: 214,
    mapY: 222,
    lat: '13.0886°N',
    lon: '80.2878°E',
    status: 'degraded',
    battery: 41,
    solarInputW: 6.1,
    snrDb: 7.4,
    elevationM: 18,
    firmware: 'v3.0.4-rly',
    lastSeenSec: 7,
    packetsRelayed: 512,
    inFloodZone: true,
  },
  {
    id: 'GW-01',
    label: 'Ridge Gateway Alpha',
    role: 'gateway',
    sector: 'Highland Ridge',
    mapX: 692,
    mapY: 294,
    lat: '13.0861°N',
    lon: '80.2622°E',
    status: 'online',
    battery: 98,
    solarInputW: 42.0,
    snrDb: 19.2,
    elevationM: 112,
    firmware: 'v4.0.2-gw',
    lastSeenSec: 0,
    packetsRelayed: 8412,
    inFloodZone: false,
  },
  {
    id: 'GW-02',
    label: 'North Uplift Gateway',
    role: 'gateway',
    sector: 'Uplands North',
    mapX: 738,
    mapY: 142,
    lat: '13.0928°N',
    lon: '80.2591°E',
    status: 'online',
    battery: 94,
    solarInputW: 39.5,
    snrDb: 17.8,
    elevationM: 124,
    firmware: 'v4.0.2-gw',
    lastSeenSec: 1,
    packetsRelayed: 5210,
    inFloodZone: false,
  },
  {
    id: 'RSP-01',
    label: 'Responder Dispatch HQ',
    role: 'responder',
    sector: 'Staging Base East',
    mapX: 868,
    mapY: 244,
    lat: '13.0881°N',
    lon: '80.2512°E',
    status: 'online',
    battery: 100,
    solarInputW: 110.0,
    snrDb: 22.4,
    elevationM: 88,
    firmware: 'v4.2.0-cmd',
    lastSeenSec: 0,
    packetsRelayed: 14820,
    inFloodZone: false,
  },
]

export const MESH_EDGES: MeshEdge[] = [
  { from: 'DEV-408', to: 'RLY-01', distanceM: 410, rssiDbm: -86, band: 'LoRa 915' },
  { from: 'DEV-408', to: 'RLY-03', distanceM: 520, rssiDbm: -92, band: 'LoRa 915' },
  { from: 'DEV-512', to: 'RLY-03', distanceM: 380, rssiDbm: -83, band: 'LoRa 915' },
  { from: 'DEV-512', to: 'RLY-01', distanceM: 610, rssiDbm: -97, band: 'LoRa 915' },
  { from: 'DEV-619', to: 'RLY-03', distanceM: 340, rssiDbm: -81, band: 'BLE 5.3' },
  { from: 'DEV-619', to: 'RLY-05', distanceM: 490, rssiDbm: -89, band: 'LoRa 915' },
  { from: 'RLY-07', to: 'RLY-01', distanceM: 430, rssiDbm: -88, band: 'LoRa 915' },
  { from: 'RLY-07', to: 'RLY-04', distanceM: 510, rssiDbm: -90, band: 'LoRa 915' },
  { from: 'RLY-01', to: 'RLY-02', distanceM: 560, rssiDbm: -79, band: 'LoRa 915' },
  { from: 'RLY-01', to: 'RLY-04', distanceM: 490, rssiDbm: -82, band: 'LoRa 915' },
  { from: 'RLY-01', to: 'RLY-03', distanceM: 390, rssiDbm: -76, band: 'UWB' },
  { from: 'RLY-03', to: 'RLY-02', distanceM: 640, rssiDbm: -88, band: 'LoRa 915' },
  { from: 'RLY-03', to: 'RLY-05', distanceM: 540, rssiDbm: -84, band: 'LoRa 915' },
  { from: 'RLY-04', to: 'RLY-02', distanceM: 420, rssiDbm: -77, band: 'LoRa 915' },
  { from: 'RLY-04', to: 'RLY-06', distanceM: 610, rssiDbm: -85, band: 'LoRa 915' },
  { from: 'RLY-02', to: 'RLY-05', distanceM: 470, rssiDbm: -78, band: 'LoRa 915' },
  { from: 'RLY-02', to: 'RLY-06', distanceM: 450, rssiDbm: -74, band: 'UWB' },
  { from: 'RLY-02', to: 'GW-01', distanceM: 620, rssiDbm: -76, band: 'LoRa 915' },
  { from: 'RLY-05', to: 'GW-01', distanceM: 480, rssiDbm: -72, band: 'UWB' },
  { from: 'RLY-06', to: 'GW-01', distanceM: 460, rssiDbm: -75, band: 'LoRa 915' },
  { from: 'RLY-06', to: 'GW-02', distanceM: 410, rssiDbm: -73, band: 'LoRa 915' },
  { from: 'GW-01', to: 'RSP-01', distanceM: 840, rssiDbm: -64, band: 'Sat-Backhaul' },
  { from: 'GW-02', to: 'RSP-01', distanceM: 890, rssiDbm: -66, band: 'Sat-Backhaul' },
]

export const INITIAL_INCIDENTS: SosIncident[] = [
  {
    id: 'INC-1042',
    code: 'SOS-408A',
    sourceNodeId: 'DEV-408',
    targetNodeId: 'RSP-01',
    victimCount: 3,
    category: 'Stranded / Rising Water',
    sector: 'Harbor Block C',
    summary: 'Family stranded on second-floor balcony. Surge water level at 2.1m and rising. No cellular carrier signal.',
    priority: 'critical',
    state: 'dispatched',
    timestamp: '00:26:14',
    hopCount: 4,
    latencyMs: 148,
    batteryPct: 34,
    assignedUnitId: 'UNIT-SAR1',
  },
  {
    id: 'INC-1043',
    code: 'SOS-512B',
    sourceNodeId: 'DEV-512',
    targetNodeId: 'RSP-01',
    victimCount: 1,
    category: 'Medical / Insulin Access',
    sector: 'East Pier 04',
    summary: 'Power loss impacting refrigeration and emergency lighting. Requesting boat extraction and medical kit.',
    priority: 'high',
    state: 'acknowledged',
    timestamp: '00:27:09',
    hopCount: 4,
    latencyMs: 164,
    batteryPct: 22,
  },
  {
    id: 'INC-1044',
    code: 'SOS-619C',
    sourceNodeId: 'DEV-619',
    targetNodeId: 'RSP-01',
    victimCount: 7,
    category: 'Shelter Backup Power',
    sector: 'Midtown Basin',
    summary: 'Temporary triage clinic running on generator reserve (~3 hrs). Automated mesh beacon reporting stable link.',
    priority: 'high',
    state: 'open',
    timestamp: '00:28:01',
    hopCount: 3,
    latencyMs: 118,
    batteryPct: 48,
  },
  {
    id: 'INC-1039',
    code: 'SOS-307D',
    sourceNodeId: 'RLY-07',
    targetNodeId: 'RSP-01',
    victimCount: 2,
    category: 'Evacuation Verified',
    sector: 'Rail Interchange',
    summary: 'Commuters escorted to elevated north platform and transferred to ground transport.',
    priority: 'moderate',
    state: 'resolved',
    timestamp: '00:18:42',
    hopCount: 3,
    latencyMs: 129,
    batteryPct: 41,
    assignedUnitId: 'UNIT-EMT2',
  },
]

export const INITIAL_UNITS: ResponderUnit[] = [
  {
    id: 'UNIT-SAR1',
    callsign: 'NAUTILUS-01',
    type: 'SAR Boat',
    sector: 'Harbor Block C',
    status: 'deployed',
    linkedGatewayId: 'GW-01',
    crewCount: 4,
    readinessPct: 86,
    etaMin: 6,
    currentTask: 'Responding to SOS-408A (3 stranded)',
  },
  {
    id: 'UNIT-AIR2',
    callsign: 'ALBATROSS-02',
    type: 'Aerial Relay',
    sector: 'East Basin',
    status: 'deployed',
    linkedGatewayId: 'GW-01',
    crewCount: 0,
    readinessPct: 69,
    etaMin: 0,
    currentTask: 'Maintaining 92m airborne LoRa bridge',
  },
  {
    id: 'UNIT-EMT2',
    callsign: 'VANGUARD-04',
    type: 'EMT Squad',
    sector: 'North Quarter',
    status: 'standby',
    linkedGatewayId: 'GW-02',
    crewCount: 3,
    readinessPct: 96,
    etaMin: 4,
    currentTask: 'Cleared Rail Interchange — ready for tasking',
  },
  {
    id: 'UNIT-VAN1',
    callsign: 'AEGIS-CMD',
    type: 'Command Van',
    sector: 'Staging Base East',
    status: 'deployed',
    linkedGatewayId: 'RSP-01',
    crewCount: 5,
    readinessPct: 100,
    etaMin: 0,
    currentTask: 'Primary satellite backhaul uplink active',
  },
]

export const INITIAL_EVENTS: TelemetryEvent[] = [
  { id: 'ev-1', time: '00:28:04', level: 'mesh', message: 'SOS-408A verified via 4-hop encrypted route (148 ms)', nodeId: 'DEV-408' },
  { id: 'ev-2', time: '00:27:41', level: 'warn', message: 'RLY-07 SNR dipped below 8.0 dB due to coastal spray interference', nodeId: 'RLY-07' },
  { id: 'ev-3', time: '00:27:09', level: 'critical', message: 'Incoming SOS distress packet from East Pier 04', nodeId: 'DEV-512' },
  { id: 'ev-4', time: '00:26:18', level: 'info', message: 'NAUTILUS-01 assigned to Harbor Block C extraction' },
  { id: 'ev-5', time: '00:25:02', level: 'mesh', message: 'ALBATROSS-02 drone tether stabilized link GW-01 ↔ RLY-05', nodeId: 'RLY-05' },
]

/**
 * Computes the shortest active multi-hop route between two nodes using BFS.
 * Offline nodes are bypassed automatically so taking any relay down shows real self-healing.
 */
export function findBestRoute(
  nodes: MeshNode[],
  edges: MeshEdge[],
  startId: string,
  targetId = 'RSP-01'
): string[] {
  const statusMap = new Map(nodes.map((n) => [n.id, n.status]))
  if (statusMap.get(startId) === 'offline' || statusMap.get(targetId) === 'offline') {
    return []
  }

  const adjacency = new Map<string, string[]>()
  for (const n of nodes) adjacency.set(n.id, [])
  for (const e of edges) {
    if (statusMap.get(e.from) === 'offline' || statusMap.get(e.to) === 'offline') continue
    adjacency.get(e.from)?.push(e.to)
    adjacency.get(e.to)?.push(e.from)
  }

  const queue: string[][] = [[startId]]
  const visited = new Set<string>([startId])

  while (queue.length > 0) {
    const path = queue.shift()!
    const current = path[path.length - 1]
    if (current === targetId) return path

    const neighbors = adjacency.get(current) ?? []
    // Prefer online over degraded nodes
    neighbors.sort((a, b) => {
      const sa = statusMap.get(a) === 'online' ? 0 : 1
      const sb = statusMap.get(b) === 'online' ? 0 : 1
      return sa - sb
    })

    for (const next of neighbors) {
      if (!visited.has(next)) {
        visited.add(next)
        queue.push([...path, next])
      }
    }
  }

  return []
}

export function getRouteDistance(path: string[], edges: MeshEdge[]): number {
  let total = 0
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]
    const b = path[i + 1]
    const edge = edges.find((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a))
    total += edge?.distanceM ?? 480
  }
  return total
}

export function computeMeshMetrics(nodes: MeshNode[], edges: MeshEdge[]) {
  const activeNodes = nodes.filter((n) => n.status !== 'offline')
  const activeIds = new Set(activeNodes.map((n) => n.id))
  const activeEdges = edges.filter((e) => activeIds.has(e.from) && activeIds.has(e.to))
  const victims = nodes.filter((n) => n.role === 'victim')
  const reachableVictims = victims.filter((v) => findBestRoute(nodes, edges, v.id, 'RSP-01').length > 0)
  const avgBattery = Math.round(activeNodes.reduce((acc, n) => acc + n.battery, 0) / Math.max(1, activeNodes.length))
  const redundancyPct = Math.round(
    Math.min(100, (activeEdges.length / Math.max(1, MESH_EDGES.length)) * 100 * (reachableVictims.length / Math.max(1, victims.length)))
  )

  return {
    totalNodes: nodes.length,
    onlineCount: activeNodes.length,
    offlineCount: nodes.length - activeNodes.length,
    activeLinks: activeEdges.length,
    avgBattery,
    redundancyPct,
    reachableVictims: reachableVictims.length,
    totalVictims: victims.length,
  }
}
