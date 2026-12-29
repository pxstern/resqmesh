import { useMemo } from 'react'
import type { MeshEdge, MeshNode } from '../../data/meshData'

interface MeshTopologyMapProps {
  nodes: MeshNode[]
  edges: MeshEdge[]
  selectedNodeId: string
  activeRoute: string[]
  onSelectNode: (id: string) => void
}

export function MeshTopologyMap({
  nodes,
  edges,
  selectedNodeId,
  activeRoute,
  onSelectNode,
}: MeshTopologyMapProps) {
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])

  // Build lookup set of edges belonging to the currently active multi-hop route
  const activeRouteEdgeKeys = useMemo(() => {
    const set = new Set<string>()
    for (let i = 0; i < activeRoute.length - 1; i++) {
      const a = activeRoute[i]
      const b = activeRoute[i + 1]
      set.add(`${a}->${b}`)
      set.add(`${b}->${a}`)
    }
    return set
  }, [activeRoute])

  const activeRoutePoints = useMemo(() => {
    return activeRoute
      .map((id) => nodeMap.get(id))
      .filter((n): n is MeshNode => Boolean(n))
      .map((n) => `${n.mapX},${n.mapY}`)
      .join(' ')
  }, [activeRoute, nodeMap])

  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg border border-slate-300/12 bg-[#040a14]">
      {/* Subtle tactical map header overlay */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-3 rounded border border-slate-300/12 bg-[#040811]/80 px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] text-slate-300 backdrop-blur-md">
        <span>SECTOR 01 · COASTAL BASIN</span>
        <span className="text-slate-600">|</span>
        <span className="text-cyan-300">
          {activeRoute.length > 0 ? `${activeRoute.length - 1} HOP ROUTE ACTIVE` : 'NO ROUTE FOUND'}
        </span>
      </div>

      {/* Compact legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden flex-wrap items-center gap-4 rounded border border-slate-300/12 bg-[#040811]/80 px-3 py-1.5 font-mono text-[9px] tracking-[0.14em] text-slate-300 backdrop-blur-md sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white" />
          Victim
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-cyan-400" />
          Relay
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rotate-45 bg-sky-300" />
          Gateway
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-400" />
          Offline
        </span>
      </div>

      <svg
        viewBox="0 0 1000 600"
        className="h-full w-full min-h-[340px] select-none"
        role="img"
        aria-label="Interactive ResQ Mesh topology map"
      >
        <defs>
          <radialGradient id="floodWash" cx="18%" cy="76%" r="54%">
            <stop offset="0%" stopColor="#145c84" stopOpacity="0.42" />
            <stop offset="60%" stopColor="#0b2d48" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#040a14" stopOpacity="0" />
          </radialGradient>
          <filter id="cyanSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle topographic rings & sector lines */}
        <g stroke="rgba(148,163,184,0.06)" strokeWidth="1" fill="none">
          {[160, 320, 480, 640, 800].map((x) => (
            <line key={`vx-${x}`} x1={x} y1="0" x2={x} y2="600" />
          ))}
          {[120, 240, 360, 480].map((y) => (
            <line key={`hz-${y}`} x1="0" y1={y} x2="1000" y2={y} />
          ))}
        </g>

        {/* Flooded coastal surge zone */}
        <path
          d="M 0,180 C 140,210 210,165 300,260 C 370,335 460,360 510,460 C 540,515 560,565 565,600 L 0,600 Z"
          fill="url(#floodWash)"
          stroke="rgba(56,189,248,0.22)"
          strokeWidth="1.2"
          strokeDasharray="6 6"
        />

        {/* Highland elevation contour ridge */}
        <path
          d="M 620,0 C 660,110 615,215 670,320 C 725,425 710,510 760,600 L 1000,600 L 1000,0 Z"
          fill="rgba(16, 40, 56, 0.24)"
          stroke="rgba(148,163,184,0.12)"
          strokeWidth="1"
        />

        {/* Waterline & zone captions */}
        <text x="48" y="562" fill="rgba(125,211,252,0.42)" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
          SURGE FLOOD ZONE
        </text>
        <text x="772" y="562" fill="rgba(148,163,184,0.36)" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
          ELEVATED RIDGE
        </text>

        {/* Background mesh edges */}
        {edges.map((edge) => {
          const from = nodeMap.get(edge.from)
          const to = nodeMap.get(edge.to)
          if (!from || !to) return null
          const isDown = from.status === 'offline' || to.status === 'offline'
          const isRouteEdge = activeRouteEdgeKeys.has(`${edge.from}->${edge.to}`)

          if (isRouteEdge) return null

          return (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={from.mapX}
              y1={from.mapY}
              x2={to.mapX}
              y2={to.mapY}
              stroke={isDown ? 'rgba(229,83,83,0.26)' : 'rgba(56,189,248,0.22)'}
              strokeWidth={isDown ? 1 : 1.3}
              strokeDasharray={isDown ? '4 5' : undefined}
            />
          )
        })}

        {/* Active highlighted multi-hop BFS route */}
        {activeRoute.length > 1 && (
          <g>
            <polyline
              points={activeRoutePoints}
              fill="none"
              stroke="rgba(34,211,238,0.32)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#cyanSoftGlow)"
            />
            <polyline
              points={activeRoutePoints}
              fill="none"
              stroke="#67e8f9"
              strokeWidth="2.2"
              strokeDasharray="10 6"
              className="animate-packet-flow"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Mesh Nodes */}
        {nodes.map((node) => {
          const isSelected = node.id === selectedNodeId
          const isOnRoute = activeRoute.includes(node.id)
          const isOffline = node.status === 'offline'
          const isDegraded = node.status === 'degraded'

          const coreColor = isOffline
            ? '#e55353'
            : isDegraded
              ? '#f5b942'
              : node.role === 'victim'
                ? '#e6f9ff'
                : node.role === 'responder'
                  ? '#5eead4'
                  : '#22d3ee'

          return (
            <g
              key={node.id}
              transform={`translate(${node.mapX}, ${node.mapY})`}
              className="cursor-pointer"
              onClick={() => onSelectNode(node.id)}
              role="button"
              tabIndex={0}
              aria-label={`Select node ${node.id} ${node.label}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectNode(node.id)
                }
              }}
            >
              {/* Invisible hit target for easy click/tap */}
              <circle r="22" fill="transparent" />

              {/* Selection or route halo */}
              {(isSelected || isOnRoute) && !isOffline && (
                <circle
                  r={isSelected ? 20 : 14}
                  fill={isSelected ? 'rgba(34,211,238,0.16)' : 'rgba(34,211,238,0.09)'}
                  stroke={isSelected ? 'rgba(103,232,249,0.75)' : 'rgba(34,211,238,0.35)'}
                  strokeWidth={isSelected ? 1.5 : 1}
                />
              )}

              {isSelected && isOffline && (
                <circle
                  r="19"
                  fill="rgba(229,83,83,0.16)"
                  stroke="rgba(248,113,113,0.75)"
                  strokeWidth="1.5"
                />
              )}

              {/* Role-specific geometric node glyph */}
              {node.role === 'gateway' || node.role === 'responder' ? (
                <rect
                  x="-7"
                  y="-7"
                  width="14"
                  height="14"
                  rx="2"
                  transform="rotate(45)"
                  fill="#05111e"
                  stroke={coreColor}
                  strokeWidth="2.4"
                />
              ) : (
                <circle
                  r={node.role === 'victim' ? 7 : 6}
                  fill={isOffline ? '#2a0f12' : '#061524'}
                  stroke={coreColor}
                  strokeWidth="2.4"
                />
              )}

              <circle r="2.6" fill={coreColor} />

              {/* Clean node ID label */}
              <text
                y={node.role === 'gateway' || node.role === 'responder' ? 22 : 19}
                textAnchor="middle"
                fill={isOffline ? '#fca5a5' : isSelected ? '#e0faff' : 'rgba(203,213,225,0.82)'}
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.8"
              >
                {node.id}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
