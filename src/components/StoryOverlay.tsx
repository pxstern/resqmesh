import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion } from 'framer-motion'
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ChevronRight,
  Radio,
  ShieldCheck,
  WifiOff,
} from 'lucide-react'
import { getSceneIndex, storyScrollState } from '../state/storyStore'

gsap.registerPlugin(ScrollTrigger)

interface StoryOverlayProps {
  activeScene: number
  activeHop: number
  onSceneChange: (scene: number) => void
  onScrollPctChange: (pct: number) => void
  onOpenCommandCenter: () => void
  onJumpToScene: (sceneIndex: number) => void
}

const SOS_PIPELINE = [
  { role: 'Victim Device', id: 'DEV-408', detail: 'Harbor Block C' },
  { role: 'Relay', id: 'RLY-01', detail: 'Mercer Roof' },
  { role: 'Relay', id: 'RLY-02', detail: 'Civic Spire' },
  { role: 'Gateway', id: 'GW-01', detail: 'Highland Ridge' },
  { role: 'Responder', id: 'RSP-01', detail: 'Dispatch HQ' },
]

export function StoryOverlay({
  activeHop,
  onSceneChange,
  onScrollPctChange,
  onOpenCommandCenter,
  onJumpToScene,
}: StoryOverlayProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const lastSceneRef = useRef(0)

  useEffect(() => {
    const el = trackRef.current
    if (!el) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress
          storyScrollState.progress = p
          onScrollPctChange(p)

          const nextScene = getSceneIndex(p)
          if (nextScene !== lastSceneRef.current) {
            lastSceneRef.current = nextScene
            storyScrollState.sceneIndex = nextScene
            onSceneChange(nextScene)
          }
        },
      })

      // Subtle scroll-linked fade/rise choreography for each story panel
      const panels = gsap.utils.toArray<HTMLElement>('.story-reveal')
      panels.forEach((panel) => {
        gsap.fromTo(
          panel,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: panel,
              start: 'top 80%',
              end: 'top 38%',
              scrub: 0.6,
            },
          }
        )
      })
    }, el)

    return () => {
      ctx.revert()
    }
  }, [onSceneChange, onScrollPctChange])

  return (
    <div ref={trackRef} className="relative z-10 w-full">
      {/* ================================================================
          SCENE 1 — NORMAL WORLD
      ================================================================ */}
      <section
        id="scene-normal"
        className="relative flex min-h-screen flex-col justify-between px-6 pt-24 pb-10 sm:px-10 lg:px-16"
      >
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-full max-w-4xl"
          style={{
            background:
              'radial-gradient(ellipse 85% 60% at 18% 50%, rgba(3, 8, 18, 0.72) 0%, rgba(3, 8, 18, 0.34) 52%, transparent 100%)',
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <p className="mb-4 inline-flex items-center rounded border border-cyan-300/18 bg-[#040811]/65 px-3 py-1 font-mono text-[10px] tracking-[0.24em] text-cyan-200 uppercase backdrop-blur-md">
              01 &nbsp;·&nbsp; Coastal Metro Sector &nbsp;·&nbsp; 23:42 Local
            </p>
            <h1 className="text-shadow-cinematic font-display text-[clamp(2.5rem,6.4vw,5.4rem)] leading-[0.94] font-semibold tracking-[-0.035em] text-slate-50">
              WHEN EVERYTHING
              <br />
              IS CONNECTED.
            </h1>
            <p className="text-shadow-cinematic mt-5 max-w-xl text-base leading-relaxed font-light text-slate-100/95 sm:text-lg">
              Millions of voices, hospitals, and emergency units rely on fragile towers and buried fiber. Until the coastline gives way.
            </p>
          </motion.div>
        </div>

        {/* Bottom quiet telemetry + scroll cue */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl items-end justify-between gap-6">
          <div className="glass-panel-subtle flex flex-wrap items-center gap-x-6 gap-y-2 rounded px-4 py-2.5 font-mono text-[10px] tracking-[0.16em] text-slate-200">
            <span>
              <span className="text-slate-400">CELL</span> 3/3 NOMINAL
            </span>
            <span>
              <span className="text-slate-400">BACKHAUL</span> 14.2 GBPS
            </span>
            <span>
              <span className="text-slate-400">LATENCY</span> 18 MS
            </span>
          </div>

          <button
            type="button"
            onClick={() => onJumpToScene(1)}
            className="group glass-panel-subtle flex items-center gap-2 rounded px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] text-slate-200 transition-colors hover:border-cyan-300/35 hover:text-cyan-200"
          >
            <span className="hidden sm:inline">SCROLL TO BEGIN</span>
            <ArrowDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
          </button>
        </div>
      </section>

      {/* ================================================================
          SCENE 2 — THE DISASTER (Translucent wave rises & sweeps behind text)
      ================================================================ */}
      <section
        id="scene-disaster"
        className="relative flex min-h-[125vh] flex-col justify-between px-6 py-24 sm:px-10 lg:px-16"
      >
        <div className="mx-auto w-full max-w-7xl pt-6">
          <div className="story-reveal max-w-2xl">
            <p className="mb-4 inline-flex items-center rounded border border-sky-300/22 bg-[#040a16]/55 px-3 py-1 font-mono text-[10px] tracking-[0.24em] text-sky-200 uppercase backdrop-blur-md">
              02 &nbsp;·&nbsp; Storm Surge Event
            </p>
            <h2 className="text-shadow-cinematic font-display text-[clamp(2.2rem,5.2vw,4.3rem)] leading-[0.98] font-semibold tracking-[-0.03em] text-slate-50">
              Then the water
              <br />
              reaches the skyline.
            </h2>
            <p className="text-shadow-cinematic mt-4 max-w-lg text-base leading-relaxed font-light text-sky-50/90">
              A towering translucent wall of ocean surge overrides seawalls and sweeps straight through downtown corridors. The architecture still stands — the grid does not.
            </p>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-7xl items-end justify-end pb-8">
          <div className="story-reveal glass-panel-subtle rounded px-5 py-3.5 font-mono text-[10px] tracking-[0.18em] text-sky-100/95">
            <div className="text-sky-300/85">HYDROGRAPHIC ALERT</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-6 gap-y-1">
              <span>CREST +46.5 M</span>
              <span>VELOCITY 62 KM/H</span>
              <span className="text-sky-300">IMPACT IN PROGRESS</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SCENE 3 — CONNECTIVITY FAILURE
      ================================================================ */}
      <section
        id="scene-failure"
        className="relative flex min-h-[110vh] flex-col justify-center px-6 py-20 sm:px-10 lg:px-16"
      >
        <div className="mx-auto w-full max-w-7xl">
          <div className="story-reveal max-w-2xl">
            <p className="mb-4 inline-flex items-center rounded border border-red-400/25 bg-[#16070b]/60 px-3 py-1 font-mono text-[10px] tracking-[0.24em] text-red-300 uppercase backdrop-blur-md">
              03 &nbsp;·&nbsp; Infrastructure Collapse
            </p>

            {/* Primary outage display panels */}
            <div className="space-y-3">
              <div className="glass-alert flex items-center justify-between gap-4 rounded px-5 py-4 sm:px-6 sm:py-5">
                <div className="flex items-center gap-4">
                  <WifiOff className="h-5 w-5 shrink-0 text-red-400" />
                  <span className="font-display text-lg font-semibold tracking-[0.06em] text-red-100 sm:text-2xl">
                    CELLULAR NETWORK UNAVAILABLE
                  </span>
                </div>
                <span className="hidden font-mono text-[10px] tracking-[0.18em] text-red-300/80 sm:inline">
                  ERR 0x4F
                </span>
              </div>

              <div className="glass-alert flex items-center justify-between gap-4 rounded px-5 py-4 sm:px-6 sm:py-5">
                <div className="flex items-center gap-4">
                  <Activity className="h-5 w-5 shrink-0 text-red-400" />
                  <span className="font-display text-lg font-semibold tracking-[0.06em] text-red-100 sm:text-2xl">
                    INTERNET CONNECTION LOST
                  </span>
                </div>
                <span className="hidden font-mono text-[10px] tracking-[0.18em] text-red-300/80 sm:inline">
                  NO ROUTE
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 font-mono text-[10px] tracking-[0.14em]">
              <div className="glass-panel-subtle rounded px-3.5 py-3">
                <div className="text-slate-400">TOWERS</div>
                <div className="mt-1 text-sm font-medium text-red-300">0 / 3 UP</div>
              </div>
              <div className="glass-panel-subtle rounded px-3.5 py-3">
                <div className="text-slate-400">BACKHAUL</div>
                <div className="mt-1 text-sm font-medium text-red-300">SEVERED</div>
              </div>
              <div className="glass-panel-subtle rounded px-3.5 py-3">
                <div className="text-slate-400">CARRIER</div>
                <div className="mt-1 text-sm font-medium text-red-300">OFFLINE</div>
              </div>
            </div>

            <p className="text-shadow-cinematic mt-6 max-w-lg text-base leading-relaxed font-light text-slate-200/90">
              When power grids flood and fiber conduits shear, conventional distress calls vanish inside the silence.
            </p>
          </div>
        </div>
      </section>

      {/* ================================================================
          SCENE 4 — RESQ MESH ACTIVATION
      ================================================================ */}
      <section
        id="scene-activation"
        className="relative flex min-h-[110vh] flex-col justify-center px-6 py-20 sm:px-10 lg:px-16"
      >
        <div className="mx-auto flex w-full max-w-7xl justify-end">
          <div className="story-reveal max-w-xl">
            <p className="mb-4 inline-flex items-center rounded border border-cyan-300/24 bg-[#040d18]/60 px-3 py-1 font-mono text-[10px] tracking-[0.24em] text-cyan-200 uppercase backdrop-blur-md">
              04 &nbsp;·&nbsp; Self-Healing Activation
            </p>
            <h2 className="text-shadow-cinematic font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-[0.98] font-semibold tracking-[-0.03em] text-slate-50">
              No towers.
              <br />
              Still connected.
            </h2>
            <p className="text-shadow-cinematic mt-5 text-base leading-relaxed font-light text-slate-100/90">
              Autonomous solar and battery relays wake across rooftops, bridges, and handheld devices. Each node discovers nearby peers and weaves an encrypted multi-hop mesh across the darkened skyline.
            </p>

            <div className="mt-7 grid grid-cols-3 gap-3">
              <div className="glass-cyan rounded px-4 py-3">
                <div className="font-mono text-[10px] tracking-[0.16em] text-cyan-300/80">ACTIVE NODES</div>
                <div className="mt-1 font-display text-2xl font-semibold text-slate-50">13</div>
              </div>
              <div className="glass-cyan rounded px-4 py-3">
                <div className="font-mono text-[10px] tracking-[0.16em] text-cyan-300/80">MESH LINKS</div>
                <div className="mt-1 font-display text-2xl font-semibold text-slate-50">23</div>
              </div>
              <div className="glass-cyan rounded px-4 py-3">
                <div className="font-mono text-[10px] tracking-[0.16em] text-cyan-300/80">RADIO</div>
                <div className="mt-1 font-display text-2xl font-semibold text-slate-50">915 MHz</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SCENE 5 — EMERGENCY COMMUNICATION (SOS Packet Journey)
      ================================================================ */}
      <section
        id="scene-sos"
        className="relative flex min-h-[110vh] flex-col justify-between px-6 pt-24 pb-10 sm:px-10 lg:px-16"
      >
        <div className="mx-auto w-full max-w-7xl">
          <div className="story-reveal max-w-2xl">
            <p className="mb-4 inline-flex items-center rounded border border-cyan-300/24 bg-[#040d18]/60 px-3 py-1 font-mono text-[10px] tracking-[0.24em] text-cyan-200 uppercase backdrop-blur-md">
              05 &nbsp;·&nbsp; Live SOS Relay Path
            </p>
            <h2 className="text-shadow-cinematic font-display text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-slate-50">
              COMMUNICATION
              <br />
              SURVIVES.
            </h2>
            <p className="text-shadow-cinematic mt-4 max-w-lg text-base leading-relaxed font-light text-slate-100/90">
              A single encrypted SOS packet leaves a stranded device at street level, hops across elevated rooftop relays, clears the surge ridge through a gateway, and reaches responders in milliseconds.
            </p>
          </div>
        </div>

        {/* Synchronized 5-hop visual route bar */}
        <div className="mx-auto w-full max-w-7xl pb-6">
          <div className="story-reveal glass-cyan rounded-lg p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] tracking-[0.18em]">
              <span className="flex items-center gap-2 text-cyan-200">
                <Radio className="h-3.5 w-3.5" />
                ENCRYPTED DISTRESS PACKET · SOS-408A
              </span>
              <span className="flex items-center gap-4 text-slate-300">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                  AES-256-GCM
                </span>
                <span>148 MS TOTAL</span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr] sm:items-center">
              {SOS_PIPELINE.map((hop, idx) => {
                const isActive = idx === activeHop
                const isPassed = idx < activeHop
                return (
                  <div key={`${hop.id}-${idx}`} className="contents">
                    <div
                      className={`rounded border px-3.5 py-2.5 transition-all duration-300 ${
                        isActive
                          ? 'border-cyan-300/75 bg-cyan-400/18 text-slate-50 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                          : isPassed
                            ? 'border-cyan-400/35 bg-cyan-400/8 text-cyan-100'
                            : 'border-slate-500/20 bg-white/[0.02] text-slate-400'
                      }`}
                    >
                      <div className="font-mono text-[9px] tracking-[0.18em] text-cyan-300/80">
                        {hop.id}
                      </div>
                      <div className="mt-0.5 font-display text-sm font-medium">{hop.role}</div>
                      <div className="text-[11px] text-slate-400">{hop.detail}</div>
                    </div>

                    {idx < SOS_PIPELINE.length - 1 && (
                      <div className="hidden justify-center sm:flex">
                        <ChevronRight
                          className={`h-4 w-4 transition-colors ${
                            idx < activeHop ? 'text-cyan-300' : 'text-slate-600'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SCENE 6 — TRANSITION TO COMMAND CENTER
      ================================================================ */}
      <section
        id="scene-command"
        className="relative flex min-h-[100vh] flex-col items-center justify-center px-6 py-24 sm:px-10"
      >
        <div className="story-reveal glass-panel mx-auto w-full max-w-4xl rounded-xl p-8 sm:p-12">
          <p className="font-mono text-[11px] tracking-[0.28em] text-cyan-300 uppercase">
            06 &nbsp;·&nbsp; Tactical Dispatch Interface
          </p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.03em] text-slate-50">
            ResQ Mesh Command Center
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300/90">
            Inspect live node health across every sector, simulate relay failures to watch routes heal in real time, triage incoming SOS transmissions, and dispatch field response units.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 border-y border-slate-300/10 py-6 sm:grid-cols-4">
            <div>
              <div className="font-mono text-[10px] tracking-[0.16em] text-slate-400">TOPOLOGY</div>
              <div className="mt-1 font-display text-2xl font-semibold text-slate-100">13 Nodes</div>
            </div>
            <div>
              <div className="font-mono text-[10px] tracking-[0.16em] text-slate-400">ACTIVE LINKS</div>
              <div className="mt-1 font-display text-2xl font-semibold text-cyan-200">23 Links</div>
            </div>
            <div>
              <div className="font-mono text-[10px] tracking-[0.16em] text-slate-400">OPEN SOS</div>
              <div className="mt-1 font-display text-2xl font-semibold text-slate-100">3 Alerts</div>
            </div>
            <div>
              <div className="font-mono text-[10px] tracking-[0.16em] text-slate-400">ROUTING</div>
              <div className="mt-1 font-display text-2xl font-semibold text-cyan-200">Self-Healing</div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              id="launch-command-center-btn"
              onClick={onOpenCommandCenter}
              className="group inline-flex items-center gap-2.5 rounded border border-cyan-300/60 bg-cyan-400/16 px-6 py-3 font-mono text-xs font-medium tracking-[0.18em] text-cyan-50 transition-all hover:border-cyan-200 hover:bg-cyan-400/28"
            >
              <span>OPEN COMMAND CENTER</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <button
              type="button"
              onClick={() => onJumpToScene(0)}
              className="rounded border border-slate-400/20 px-5 py-3 font-mono text-xs tracking-[0.16em] text-slate-300 transition-colors hover:border-slate-300/40 hover:text-slate-100"
            >
              REPLAY STORY
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
