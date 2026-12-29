import { ArrowLeft, Command } from 'lucide-react'
import { SCENE_META } from '../state/storyStore'

interface NavbarProps {
  activeScene: number
  scrollPct: number
  inCommandCenter: boolean
  onJumpToScene: (index: number) => void
  onToggleCommandCenter: (open: boolean) => void
}

export function Navbar({
  activeScene,
  scrollPct,
  inCommandCenter,
  onJumpToScene,
  onToggleCommandCenter,
}: NavbarProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-300/10 bg-[#040811]/62 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        {/* Brand mark */}
        <button
          type="button"
          onClick={() => {
            if (inCommandCenter) onToggleCommandCenter(false)
            else onJumpToScene(0)
          }}
          className="group flex items-center gap-3 text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60"
          id="nav-brand-btn"
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded border border-cyan-300/30 bg-cyan-400/10 transition-colors group-hover:border-cyan-300/60">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="5" cy="18" r="2.2" fill="#22d3ee" />
              <circle cx="12" cy="6" r="2.2" fill="#e2f8ff" />
              <circle cx="19" cy="16" r="2.2" fill="#22d3ee" />
              <path
                d="M6.7 16.2L10.8 7.9M13.3 7.8L17.6 14.3M7.2 17.6L16.8 16.3"
                stroke="#67e8f9"
                strokeWidth="1.4"
                strokeOpacity="0.8"
              />
            </svg>
          </span>
          <div className="leading-none">
            <div className="font-display text-sm font-semibold tracking-[0.22em] text-slate-100">
              RESQ MESH
            </div>
            <div className="mt-0.5 font-mono text-[9px] tracking-[0.2em] text-slate-400">
              {inCommandCenter ? 'COMMAND CONSOLE' : 'EMERGENCY NETWORK'}
            </div>
          </div>
        </button>

        {/* Center story progress stepper (Story mode only) */}
        {!inCommandCenter && (
          <nav
            aria-label="Story chapters"
            className="hidden items-center gap-1 md:flex"
          >
            {SCENE_META.slice(0, 5).map((scene) => {
              const isActive = activeScene === scene.index
              return (
                <button
                  key={scene.id}
                  type="button"
                  id={`nav-scene-${scene.short}`}
                  onClick={() => onJumpToScene(scene.index)}
                  className={`flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] transition-all ${
                    isActive
                      ? 'bg-cyan-400/12 text-cyan-200'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-1 w-1 rounded-full transition-colors ${
                      isActive
                        ? activeScene === 2
                          ? 'bg-red-400'
                          : 'bg-cyan-300'
                        : 'bg-slate-600'
                    }`}
                  />
                  <span>{scene.short}</span>
                </button>
              )
            })}
          </nav>
        )}

        {/* Right mode switch */}
        <div className="flex items-center gap-3">
          {!inCommandCenter && (
            <span className="hidden font-mono text-[10px] tracking-[0.16em] text-slate-400 lg:inline">
              {String(Math.round(scrollPct * 100)).padStart(3, '0')}%
            </span>
          )}

          {inCommandCenter ? (
            <button
              type="button"
              id="nav-back-story-btn"
              onClick={() => onToggleCommandCenter(false)}
              className="flex items-center gap-2 rounded border border-slate-300/20 bg-white/[0.04] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-slate-200 transition-colors hover:border-cyan-300/40 hover:bg-cyan-400/10 hover:text-cyan-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>STORY</span>
            </button>
          ) : (
            <button
              type="button"
              id="nav-command-center-btn"
              onClick={() => onToggleCommandCenter(true)}
              className="flex items-center gap-2 rounded border border-cyan-300/35 bg-cyan-400/10 px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-cyan-100 transition-all hover:border-cyan-300/65 hover:bg-cyan-400/20"
            >
              <Command className="h-3.5 w-3.5" />
              <span>COMMAND CENTER</span>
            </button>
          )}
        </div>
      </div>

      {/* Hairline scroll progress track along bottom border */}
      {!inCommandCenter && (
        <div className="h-[1px] w-full bg-slate-800/70">
          <div
            className="h-full transition-[width] duration-75"
            style={{
              width: `${Math.max(2, scrollPct * 100)}%`,
              backgroundColor: activeScene === 2 ? '#e55353' : '#22d3ee',
            }}
          />
        </div>
      )}
    </header>
  )
}
