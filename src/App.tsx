import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Navbar } from './components/Navbar'
import { StoryOverlay } from './components/StoryOverlay'
import { CommandCenter } from './components/command/CommandCenter'
import { AtmosphericFallback } from './components/AtmosphericFallback'
import { SCENE_META, storyScrollState } from './state/storyStore'

// Lazy-load the heavy Three.js / R3F bundle for fast initial paint
const LazyResQCanvas = lazy(() => import('./scene/ResQCanvas'))

export default function App() {
  const [inCommandCenter, setInCommandCenter] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.hash === '#/command'
  )
  const [activeScene, setActiveScene] = useState(0)
  const [scrollPct, setScrollPct] = useState(0)
  const [activeHop, setActiveHop] = useState(0)

  // Keep reduced-motion preference & pointer parallax synchronized in the shared store
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    storyScrollState.reducedMotion = mq.matches
    const handleMq = (e: MediaQueryListEvent) => {
      storyScrollState.reducedMotion = e.matches
    }
    mq.addEventListener('change', handleMq)

    const handlePointer = (e: PointerEvent) => {
      if (storyScrollState.reducedMotion) return
      storyScrollState.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      storyScrollState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', handlePointer, { passive: true })

    const handleHash = () => {
      const open = window.location.hash === '#/command'
      setInCommandCenter(open)
      storyScrollState.inCommandCenter = open
    }
    window.addEventListener('hashchange', handleHash)

    return () => {
      mq.removeEventListener('change', handleMq)
      window.removeEventListener('pointermove', handlePointer)
      window.removeEventListener('hashchange', handleHash)
    }
  }, [])

  useEffect(() => {
    storyScrollState.inCommandCenter = inCommandCenter
  }, [inCommandCenter])

  const handleToggleCommandCenter = useCallback((open: boolean) => {
    setInCommandCenter(open)
    storyScrollState.inCommandCenter = open
    if (!open) {
      storyScrollState.progress = 0
      storyScrollState.smoothProgress = 0
      storyScrollState.sceneIndex = 0
      setActiveScene(0)
      setScrollPct(0)
    }
    window.location.hash = open ? '#/command' : ''
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const handleJumpToScene = useCallback(
    (index: number) => {
      if (inCommandCenter) {
        setInCommandCenter(false)
        storyScrollState.inCommandCenter = false
        window.location.hash = ''
        requestAnimationFrame(() => {
          const meta = SCENE_META[index]
          const el = meta ? document.getElementById(meta.id) : null
          el?.scrollIntoView({ behavior: storyScrollState.reducedMotion ? 'auto' : 'smooth' })
        })
        return
      }
      const meta = SCENE_META[index]
      const el = meta ? document.getElementById(meta.id) : null
      el?.scrollIntoView({ behavior: storyScrollState.reducedMotion ? 'auto' : 'smooth' })
    },
    [inCommandCenter]
  )

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#040811] text-slate-100">
      {/* Persistent Fixed 3D Canvas Behind Storytelling Content */}
      <Suspense fallback={<AtmosphericFallback />}>
        <LazyResQCanvas
          onActiveHopChange={setActiveHop}
          hidden={inCommandCenter}
        />
      </Suspense>

      {/* Fixed Minimal Glass Navigation */}
      <Navbar
        activeScene={activeScene}
        scrollPct={scrollPct}
        inCommandCenter={inCommandCenter}
        onJumpToScene={handleJumpToScene}
        onToggleCommandCenter={handleToggleCommandCenter}
      />

      {/* Either the Scroll-Controlled Storytelling Experience or Standalone Command Center */}
      {inCommandCenter ? (
        <CommandCenter />
      ) : (
        <StoryOverlay
          activeScene={activeScene}
          activeHop={activeHop}
          onSceneChange={setActiveScene}
          onScrollPctChange={setScrollPct}
          onOpenCommandCenter={() => handleToggleCommandCenter(true)}
          onJumpToScene={handleJumpToScene}
        />
      )}
    </div>
  )
}
