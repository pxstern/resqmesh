import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  Battery,
  CheckCircle2,
  Cpu,
  Navigation,
  Power,
  Radio,
  RotateCcw,
  Send,
  ShieldAlert,
  Signal,
  Users,
  Wifi,
} from 'lucide-react'
import {
  INITIAL_EVENTS,
  INITIAL_INCIDENTS,
  INITIAL_NODES,
  INITIAL_UNITS,
  MESH_EDGES,
  computeMeshMetrics,
  findBestRoute,
  getRouteDistance,
  type IncidentState,
  type MeshNode,
  type ResponderUnit,
  type SosIncident,
  type TelemetryEvent,
} from '../../data/meshData'
import { MeshTopologyMap } from './MeshTopologyMap'

type CommandTab = 'map' | 'incidents' | 'responders' | 'diagnostics'

function nowStamp(): string {
  const d = new Date()
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')}`
}

export function CommandCenter() {
  const [tab, setTab] = useState<CommandTab>('map')
  const [nodes, setNodes] = useState<MeshNode[]>(INITIAL_NODES)
  const [incidents, setIncidents] = useState<SosIncident[]>(INITIAL_INCIDENTS)
  const [units, setUnits] = useState<ResponderUnit[]>(INITIAL_UNITS)
  const [events, setEvents] = useState<TelemetryEvent[]>(INITIAL_EVENTS)
  const [selectedNodeId, setSelectedNodeId] = useState<string>('DEV-408')
  const [routeSourceId, setRouteSourceId] = useState<string>('DEV-408')
  const [incidentFilter, setIncidentFilter] = useState<'all' | IncidentState>('all')
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(INITIAL_INCIDENTS[0].id)

  const metrics = useMemo(() => computeMeshMetrics(nodes, MESH_EDGES), [nodes])
  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0],
    [nodes, selectedNodeId]
  )

  const activeRoute = useMemo(
    () => findBestRoute(nodes, MESH_EDGES, routeSourceId, 'RSP-01'),
    [nodes, routeSourceId]
  )
  const routeDistanceM = useMemo(
    () => getRouteDistance(activeRoute, MESH_EDGES),
    [activeRoute]
  )

  const pushEvent = (level: TelemetryEvent['level'], message: string, nodeId?: string) => {
    setEvents((prev) => [
      { id: `ev-${Date.now()}-${Math.random()}`, time: nowStamp(), level, message, nodeId },
      ...prev.slice(0, 14),
    ])
  }

  const handleToggleNode = (nodeId: string) => {
    const target = nodes.find((n) => n.id === nodeId)
    if (!target) return
    const nextStatus: MeshNode['status'] = target.status === 'offline' ? 'online' : 'offline'
    const updated = nodes.map((n) =>
      n.id === nodeId ? { ...n, status: nextStatus, lastSeenSec: nextStatus === 'online' ? 0 : 99 } : n
    )
    setNodes(updated)

    const rerouted = findBestRoute(updated, MESH_EDGES, routeSourceId, 'RSP-01')
    if (nextStatus === 'offline') {
      pushEvent(
        rerouted.length > 0 ? 'warn' : 'critical',
        rerouted.length > 0
          ? `${nodeId} taken offline — mesh rerouted (${rerouted.length - 1} hops)`
          : `${nodeId} offline — ${routeSourceId} isolated from dispatch`,
        nodeId
      )
    } else {
      pushEvent('mesh', `${nodeId} restored to mesh topology`, nodeId)
    }
  }

  const handleDispatchTestSos = () => {
    const source = selectedNode.role === 'responder' ? 'DEV-408' : selectedNode.id
    setRouteSourceId(source)
    const route = findBestRoute(nodes, MESH_EDGES, source, 'RSP-01')
    if (route.length === 0) {
      pushEvent('critical', `Test SOS from ${source} FAILED — no active path to HQ`, source)
      return
    }
    const hops = route.length - 1
    const estLatency = hops * 34 + 12
    pushEvent(
      'mesh',
      `Test SOS delivered from ${source} → ${route.join(' → ')} (${estLatency} ms)`,
      source
    )
  }

  const handleSimulateIncident = () => {
    const codeNum = 700 + Math.floor(Math.random() * 290)
    const newInc: SosIncident = {
      id: `INC-${codeNum}`,
      code: `SOS-${codeNum}X`,
      sourceNodeId: 'DEV-512',
      targetNodeId: 'RSP-01',
      victimCount: 2,
      category: 'Emergency Extraction',
      sector: 'East Pier 04',
      summary: 'Simulated automated distress ping transmitted over off-grid LoRa 915 MHz mesh.',
      priority: 'critical',
      state: 'open',
      timestamp: nowStamp(),
      hopCount: Math.max(1, findBestRoute(nodes, MESH_EDGES, 'DEV-512', 'RSP-01').length - 1),
      latencyMs: 152,
      batteryPct: 22,
    }
    setIncidents((prev) => [newInc, ...prev])
    setSelectedIncidentId(newInc.id)
    setRouteSourceId('DEV-512')
    pushEvent('critical', `New SOS packet ${newInc.code} received from East Pier 04`, 'DEV-512')
  }

  const handleUpdateIncidentState = (id: string, nextState: IncidentState) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === id ? { ...inc, state: nextState } : inc))
    )
    const found = incidents.find((i) => i.id === id)
    if (found) {
      pushEvent('info', `${found.code} status updated → ${nextState.toUpperCase()}`, found.sourceNodeId)
    }
  }

  const handleUpdateUnitStatus = (id: string, status: ResponderUnit['status']) => {
    setUnits((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u)))
    const unit = units.find((u) => u.id === id)
    if (unit) {
      pushEvent('info', `Unit ${unit.callsign} set to ${status.toUpperCase()}`)
    }
  }

  const handleSimulateTwoOutages = () => {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === 'RLY-01' || n.id === 'RLY-02' ? { ...n, status: 'offline', lastSeenSec: 99 } : n
      )
    )
    pushEvent('warn', 'Stress test active: RLY-01 & RLY-02 forced offline — verifying self-healing paths')
  }

  const handleRestoreAll = () => {
    setNodes(INITIAL_NODES)
    pushEvent('mesh', 'All 13 mesh nodes restored to nominal operation')
  }

  const filteredIncidents = useMemo(() => {
    if (incidentFilter === 'all') return incidents
    return incidents.filter((i) => i.state === incidentFilter)
  }, [incidents, incidentFilter])

  const selectedIncident = useMemo(
    () => incidents.find((i) => i.id === selectedIncidentId) ?? incidents[0],
    [incidents, selectedIncidentId]
  )

  const openIncidentCount = incidents.filter((i) => i.state !== 'resolved').length

  const navItems: { id: CommandTab; label: string; icon: typeof Radio; badge?: number }[] = [
    { id: 'map', label: 'Live Mesh', icon: Radio },
    { id: 'incidents', label: 'SOS Incidents', icon: ShieldAlert, badge: openIncidentCount },
    { id: 'responders', label: 'Responders', icon: Users },
    { id: 'diagnostics', label: 'Diagnostics', icon: Activity },
  ]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45 }}
      className="cc-grid-surface relative z-20 min-h-screen bg-[#040811] pt-16 text-slate-100"
    >
      <div className="mx-auto flex max-w-[1520px] flex-col lg:flex-row">
        {/* Left Tactical Navigation Sidebar */}
        <aside className="border-b border-slate-300/10 bg-[#050b15]/90 px-4 py-4 lg:min-h-[calc(100vh-4rem)] lg:w-60 lg:border-r lg:border-b-0 lg:px-4 lg:py-6">
          <div className="mb-4 hidden px-2 font-mono text-[10px] tracking-[0.2em] text-slate-500 lg:block">
            OPERATIONS
          </div>
          <nav className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  id={`cc-tab-${item.id}`}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex shrink-0 items-center justify-between gap-3 rounded px-3 py-2.5 text-left text-xs font-medium tracking-wide transition-colors ${
                    active
                      ? 'border border-cyan-300/30 bg-cyan-400/12 text-cyan-100'
                      : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="rounded bg-red-500/20 px-1.5 py-0.5 font-mono text-[10px] text-red-300">
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Quick network resilience controls */}
          <div className="mt-8 hidden border-t border-slate-300/10 pt-6 lg:block">
            <div className="mb-3 px-2 font-mono text-[10px] tracking-[0.2em] text-slate-500">
              FAILOVER TEST
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleSimulateTwoOutages}
                className="flex w-full items-center gap-2 rounded border border-red-400/25 bg-red-500/10 px-3 py-2 font-mono text-[10px] tracking-[0.12em] text-red-200 transition-colors hover:bg-red-500/20"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                DROP 2 RELAYS
              </button>
              <button
                type="button"
                onClick={handleRestoreAll}
                className="flex w-full items-center gap-2 rounded border border-slate-400/20 bg-white/[0.03] px-3 py-2 font-mono text-[10px] tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-300/35 hover:text-cyan-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                RESTORE ALL
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 p-5 sm:p-6 lg:p-8">
          {/* Top KPI Strip */}
          <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <div className="glass-panel rounded-lg px-4 py-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-slate-400">
                <span>ONLINE NODES</span>
                <Wifi className="h-3.5 w-3.5 text-cyan-300" />
              </div>
              <div className="mt-2 font-display text-2xl font-semibold text-slate-50">
                {metrics.onlineCount}
                <span className="text-sm font-normal text-slate-500"> / {metrics.totalNodes}</span>
              </div>
            </div>

            <div className="glass-panel rounded-lg px-4 py-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-slate-400">
                <span>ACTIVE LINKS</span>
                <Signal className="h-3.5 w-3.5 text-cyan-300" />
              </div>
              <div className="mt-2 font-display text-2xl font-semibold text-cyan-200">
                {metrics.activeLinks}
              </div>
            </div>

            <div className="glass-panel rounded-lg px-4 py-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-slate-400">
                <span>OPEN SOS ALERTS</span>
                <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
              </div>
              <div className="mt-2 font-display text-2xl font-semibold text-slate-50">
                {openIncidentCount}
              </div>
            </div>

            <div className="glass-panel rounded-lg px-4 py-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-slate-400">
                <span>MESH REDUNDANCY</span>
                <Battery className="h-3.5 w-3.5 text-cyan-300" />
              </div>
              <div className="mt-2 font-display text-2xl font-semibold text-slate-50">
                {metrics.redundancyPct}%
                <span className="ml-2 font-mono text-[10px] font-normal text-slate-400">
                  BAT {metrics.avgBattery}%
                </span>
              </div>
            </div>
          </div>

          {/* ==============================================================
              TAB 1: LIVE MESH MAP & INSPECTOR
          ============================================================== */}
          {tab === 'map' && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
              <div className="flex flex-col gap-5">
                <div className="h-[420px] sm:h-[490px]">
                  <MeshTopologyMap
                    nodes={nodes}
                    edges={MESH_EDGES}
                    selectedNodeId={selectedNodeId}
                    activeRoute={activeRoute}
                    onSelectNode={(id) => {
                      setSelectedNodeId(id)
                      const picked = nodes.find((n) => n.id === id)
                      if (picked && picked.role !== 'responder') {
                        setRouteSourceId(id)
                      }
                    }}
                  />
                </div>

                {/* Live Telemetry Log */}
                <div className="glass-panel rounded-lg p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-mono text-[10px] tracking-[0.2em] text-slate-400">
                      LIVE PACKET &amp; EVENT LOG
                    </h3>
                    <span className="font-mono text-[10px] text-cyan-300/80">
                      UTC {nowStamp()}
                    </span>
                  </div>
                  <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start gap-3 border-b border-slate-300/8 pb-2 text-xs last:border-b-0 last:pb-0"
                      >
                        <span className="shrink-0 font-mono text-[10px] text-slate-500">
                          {ev.time}
                        </span>
                        <span
                          className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                            ev.level === 'critical'
                              ? 'bg-red-400'
                              : ev.level === 'warn'
                                ? 'bg-amber-400'
                                : ev.level === 'mesh'
                                  ? 'bg-cyan-300'
                                  : 'bg-slate-400'
                          }`}
                        />
                        <span className="text-slate-200">{ev.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Selected Node Inspector */}
              <div className="glass-panel flex flex-col justify-between rounded-lg p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.2em] text-cyan-300/85">
                        {selectedNode.role.toUpperCase()} · {selectedNode.id}
                      </div>
                      <h2 className="mt-1 font-display text-xl font-semibold text-slate-50">
                        {selectedNode.label}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400">{selectedNode.sector}</p>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase ${
                        selectedNode.status === 'online'
                          ? 'bg-cyan-400/15 text-cyan-200'
                          : selectedNode.status === 'degraded'
                            ? 'bg-amber-400/15 text-amber-200'
                            : 'bg-red-500/18 text-red-300'
                      }`}
                    >
                      {selectedNode.status}
                    </span>
                  </div>

                  {/* Specs Grid */}
                  <div className="mt-5 grid grid-cols-2 gap-3 font-mono text-[11px]">
                    <div className="rounded border border-slate-300/10 bg-white/[0.02] p-3">
                      <div className="text-[9px] text-slate-500">BATTERY</div>
                      <div className="mt-1 text-slate-100">{selectedNode.battery}%</div>
                    </div>
                    <div className="rounded border border-slate-300/10 bg-white/[0.02] p-3">
                      <div className="text-[9px] text-slate-500">SOLAR INPUT</div>
                      <div className="mt-1 text-slate-100">{selectedNode.solarInputW.toFixed(1)} W</div>
                    </div>
                    <div className="rounded border border-slate-300/10 bg-white/[0.02] p-3">
                      <div className="text-[9px] text-slate-500">SNR</div>
                      <div className="mt-1 text-slate-100">{selectedNode.snrDb} dB</div>
                    </div>
                    <div className="rounded border border-slate-300/10 bg-white/[0.02] p-3">
                      <div className="text-[9px] text-slate-500">ELEVATION</div>
                      <div className="mt-1 text-slate-100">{selectedNode.elevationM} m</div>
                    </div>
                    <div className="col-span-2 rounded border border-slate-300/10 bg-white/[0.02] p-3">
                      <div className="text-[9px] text-slate-500">COORDINATES</div>
                      <div className="mt-1 text-slate-200">
                        {selectedNode.lat} &nbsp; {selectedNode.lon}
                      </div>
                    </div>
                  </div>

                  {/* Computed Multi-Hop Path Readout */}
                  <div className="mt-5 rounded border border-cyan-300/20 bg-cyan-400/[0.05] p-3.5">
                    <div className="font-mono text-[9px] tracking-[0.18em] text-cyan-300/80">
                      COMPUTED BFS ROUTE ({routeSourceId} → RSP-01)
                    </div>
                    {activeRoute.length > 0 ? (
                      <>
                        <div className="mt-2 font-mono text-[11px] leading-relaxed text-cyan-100">
                          {activeRoute.join(' → ')}
                        </div>
                        <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
                          <span>{activeRoute.length - 1} hops</span>
                          <span>{(routeDistanceM / 1000).toFixed(2)} km</span>
                          <span>~{(activeRoute.length - 1) * 34 + 12} ms</span>
                        </div>
                      </>
                    ) : (
                      <div className="mt-2 font-mono text-[11px] text-red-300">
                        Route broken — restore a relay node to reconnect.
                      </div>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="mt-6 space-y-2.5">
                  <button
                    type="button"
                    id="cc-send-test-sos-btn"
                    onClick={handleDispatchTestSos}
                    className="flex w-full items-center justify-center gap-2 rounded border border-cyan-300/50 bg-cyan-400/16 px-4 py-2.5 font-mono text-[11px] font-medium tracking-[0.14em] text-cyan-50 transition-colors hover:bg-cyan-400/28"
                  >
                    <Send className="h-3.5 w-3.5" />
                    DISPATCH TEST SOS
                  </button>

                  <button
                    type="button"
                    id="cc-toggle-node-btn"
                    onClick={() => handleToggleNode(selectedNode.id)}
                    disabled={selectedNode.id === 'RSP-01'}
                    className={`flex w-full items-center justify-center gap-2 rounded border px-4 py-2.5 font-mono text-[11px] tracking-[0.14em] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      selectedNode.status === 'offline'
                        ? 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
                        : 'border-red-400/30 bg-red-500/10 text-red-200 hover:bg-red-500/20'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {selectedNode.status === 'offline' ? 'RESTORE NODE ONLINE' : 'SIMULATE NODE OFFLINE'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 2: SOS INCIDENTS QUEUE
          ============================================================== */}
          {tab === 'incidents' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'open', 'acknowledged', 'dispatched', 'resolved'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setIncidentFilter(f)}
                      className={`rounded px-3 py-1.5 font-mono text-[10px] tracking-[0.15em] uppercase transition-colors ${
                        incidentFilter === f
                          ? 'border border-cyan-300/40 bg-cyan-400/14 text-cyan-100'
                          : 'border border-slate-300/12 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSimulateIncident}
                  className="inline-flex items-center gap-2 rounded border border-cyan-300/40 bg-cyan-400/12 px-4 py-2 font-mono text-[10px] tracking-[0.15em] text-cyan-100 transition-colors hover:bg-cyan-400/22"
                >
                  <Radio className="h-3.5 w-3.5" />
                  SIMULATE INCOMING SOS
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
                <div className="glass-panel overflow-x-auto rounded-lg">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead className="border-b border-slate-300/10 font-mono text-[10px] tracking-[0.16em] text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-medium">PACKET</th>
                        <th className="px-4 py-3 font-medium">SECTOR</th>
                        <th className="px-4 py-3 font-medium">CATEGORY</th>
                        <th className="px-4 py-3 font-medium">HOPS</th>
                        <th className="px-4 py-3 font-medium">STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredIncidents.map((inc) => {
                        const selected = inc.id === selectedIncident?.id
                        return (
                          <tr
                            key={inc.id}
                            onClick={() => setSelectedIncidentId(inc.id)}
                            className={`cursor-pointer border-b border-slate-300/8 transition-colors last:border-b-0 ${
                              selected ? 'bg-cyan-400/10' : 'hover:bg-white/[0.03]'
                            }`}
                          >
                            <td className="px-4 py-3.5 font-mono text-cyan-200">{inc.code}</td>
                            <td className="px-4 py-3.5 text-slate-200">{inc.sector}</td>
                            <td className="px-4 py-3.5 text-slate-300">{inc.category}</td>
                            <td className="px-4 py-3.5 font-mono text-slate-400">
                              {inc.hopCount} · {inc.latencyMs}ms
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                                  inc.state === 'resolved'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : inc.state === 'dispatched'
                                      ? 'bg-cyan-400/15 text-cyan-200'
                                      : inc.state === 'open'
                                        ? 'bg-red-500/18 text-red-300'
                                        : 'bg-amber-400/15 text-amber-200'
                                }`}
                              >
                                {inc.state}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {selectedIncident && (
                  <div className="glass-panel rounded-lg p-5">
                    <div className="font-mono text-[10px] tracking-[0.2em] text-red-300">
                      {selectedIncident.priority.toUpperCase()} PRIORITY · {selectedIncident.timestamp} UTC
                    </div>
                    <h3 className="mt-1 font-display text-xl font-semibold text-slate-50">
                      {selectedIncident.code}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {selectedIncident.sector} · {selectedIncident.victimCount} person(s)
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-slate-200">
                      {selectedIncident.summary}
                    </p>
                    <div className="mt-5 grid grid-cols-2 gap-3 font-mono text-[11px]">
                      <div className="rounded border border-slate-300/10 bg-white/[0.02] p-3">
                        <div className="text-[9px] text-slate-500">ORIGIN</div>
                        <div className="mt-1 text-slate-100">{selectedIncident.sourceNodeId}</div>
                      </div>
                      <div className="rounded border border-slate-300/10 bg-white/[0.02] p-3">
                        <div className="text-[9px] text-slate-500">DEVICE BAT</div>
                        <div className="mt-1 text-slate-100">{selectedIncident.batteryPct}%</div>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateIncidentState(selectedIncident.id, 'acknowledged')}
                        className="rounded border border-amber-300/30 bg-amber-400/10 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-amber-200 hover:bg-amber-400/20"
                      >
                        ACKNOWLEDGE
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateIncidentState(selectedIncident.id, 'dispatched')}
                        className="rounded border border-cyan-300/40 bg-cyan-400/14 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-cyan-100 hover:bg-cyan-400/24"
                      >
                        DISPATCH UNIT
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateIncidentState(selectedIncident.id, 'resolved')}
                        className="inline-flex items-center justify-center gap-1.5 rounded border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-emerald-200 hover:bg-emerald-500/20"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        MARK RESOLVED
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 3: FIELD RESPONDERS
          ============================================================== */}
          {tab === 'responders' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {units.map((unit) => (
                <div key={unit.id} className="glass-panel rounded-lg p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.18em] text-cyan-300/80">
                        {unit.type.toUpperCase()} · {unit.linkedGatewayId}
                      </div>
                      <h3 className="mt-1 font-display text-xl font-semibold text-slate-50">
                        {unit.callsign}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">{unit.sector}</p>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                        unit.status === 'deployed'
                          ? 'bg-cyan-400/15 text-cyan-200'
                          : unit.status === 'returning'
                            ? 'bg-amber-400/15 text-amber-200'
                            : 'bg-slate-500/20 text-slate-300'
                      }`}
                    >
                      {unit.status}
                    </span>
                  </div>

                  <p className="mt-4 text-sm text-slate-300">{unit.currentTask}</p>

                  <div className="mt-4 flex items-center gap-6 font-mono text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Navigation className="h-3.5 w-3.5 text-cyan-300/70" />
                      {unit.etaMin === 0 ? 'ON STATION' : `ETA ${unit.etaMin} MIN`}
                    </span>
                    <span>CREW {unit.crewCount}</span>
                    <span>READY {unit.readinessPct}%</span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-300/10 pt-4">
                    {(['standby', 'deployed', 'returning'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleUpdateUnitStatus(unit.id, st)}
                        className={`rounded px-3 py-1 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                          unit.status === st
                            ? 'border border-cyan-300/40 bg-cyan-400/14 text-cyan-100'
                            : 'border border-slate-400/18 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ==============================================================
              TAB 4: NETWORK DIAGNOSTICS
          ============================================================== */}
          {tab === 'diagnostics' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Signal SNR sparkline chart */}
                <div className="glass-panel rounded-lg p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.18em] text-slate-400">
                        AVERAGE MESH SNR (DB)
                      </div>
                      <div className="mt-1 font-display text-2xl font-semibold text-cyan-200">
                        13.6 dB
                      </div>
                    </div>
                    <Cpu className="h-4 w-4 text-cyan-300/80" />
                  </div>
                  <svg viewBox="0 0 420 120" className="h-32 w-full" aria-label="SNR chart">
                    <defs>
                      <linearGradient id="snrFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,78 L42,68 L84,74 L126,56 L168,62 L210,48 L252,52 L294,40 L336,44 L378,34 L420,38 L420,120 L0,120 Z"
                      fill="url(#snrFill)"
                    />
                    <polyline
                      points="0,78 42,68 84,74 126,56 168,62 210,48 252,52 294,40 336,44 378,34 420,38"
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="2"
                    />
                  </svg>
                </div>

                {/* Radio band allocation */}
                <div className="glass-panel rounded-lg p-5">
                  <div className="mb-4 font-mono text-[10px] tracking-[0.18em] text-slate-400">
                    CHANNEL ALLOCATION &amp; RESILIENCE
                  </div>
                  <div className="space-y-4">
                    {[
                      { label: 'LoRa 915 MHz (Long-Range Relay)', pct: 64, color: '#22d3ee' },
                      { label: 'UWB Tactical Hop (Low Latency)', pct: 18, color: '#67e8f9' },
                      { label: 'BLE 5.3 Discovery Beacons', pct: 10, color: '#38bdf8' },
                      { label: 'Sat-Backhaul Gateway Uplink', pct: 8, color: '#5eead4' },
                    ].map((band) => (
                      <div key={band.label}>
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="text-slate-300">{band.label}</span>
                          <span className="font-mono text-slate-400">{band.pct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${band.pct}%`, backgroundColor: band.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Reachability audit bar */}
              <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-lg p-5">
                <div>
                  <div className="font-mono text-[10px] tracking-[0.18em] text-cyan-300/80">
                    REACHABILITY VERIFICATION
                  </div>
                  <p className="mt-1 text-sm text-slate-200">
                    {metrics.reachableVictims} of {metrics.totalVictims} active distress devices currently maintain a verified multi-hop path to Responder Dispatch HQ.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleSimulateTwoOutages}
                    className="rounded border border-red-400/30 bg-red-500/10 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-red-200 hover:bg-red-500/20"
                  >
                    DROP 2 RELAYS
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreAll}
                    className="rounded border border-cyan-300/35 bg-cyan-400/12 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-cyan-100 hover:bg-cyan-400/22"
                  >
                    RESTORE ALL
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </motion.div>
  )
}
