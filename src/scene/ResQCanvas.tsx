import React, { Component, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { CameraRig } from './CameraRig'
import { CityScene } from './CityScene'
import { OceanWave } from './OceanWave'
import { MeshNetwork } from './MeshNetwork'
import { AtmosphericFallback } from '../components/AtmosphericFallback'

interface ErrorBoundaryState {
  hasError: boolean
}

class CanvasErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <AtmosphericFallback />
    }
    return this.props.children
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const testCanvas = document.createElement('canvas')
    const gl =
      testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext('experimental-webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}

function detectCompactDevice(): boolean {
  if (typeof window === 'undefined') return false
  const narrowViewport = window.innerWidth < 768
  const lowCores =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4
  return narrowViewport || lowCores
}

interface ResQCanvasProps {
  onActiveHopChange?: (hop: number) => void
  hidden?: boolean
}

export default function ResQCanvas({ onActiveHopChange, hidden = false }: ResQCanvasProps) {
  const [webglAvailable] = useState<boolean>(() => detectWebGLSupport())
  const [contextLost, setContextLost] = useState(false)
  const [isCompact, setIsCompact] = useState<boolean>(() => detectCompactDevice())
  const cleanupContextRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const onResize = () => setIsCompact(detectCompactDevice())
    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      window.removeEventListener('resize', onResize)
      cleanupContextRef.current?.()
    }
  }, [])

  if (!webglAvailable || contextLost) {
    return <AtmosphericFallback />
  }

  return (
    <div
      className={`fixed inset-0 z-0 transition-opacity duration-700 ${hidden ? 'pointer-events-none opacity-15' : 'opacity-100'}`}
      aria-hidden="true"
    >
      <CanvasErrorBoundary>
        <Canvas
          frameloop={hidden ? 'never' : 'always'}
          dpr={isCompact ? [1, 1.25] : [1, 1.5]}
          camera={{ position: [8, 19, 64], fov: 44, near: 0.5, far: 260 }}
          gl={{
            antialias: !isCompact,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: 3, // ACESFilmicToneMapping
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            cleanupContextRef.current?.()
            const el = gl.domElement
            const handleLost = (e: Event) => {
              e.preventDefault()
              setContextLost(true)
            }
            const handleRestored = () => setContextLost(false)
            el.addEventListener('webglcontextlost', handleLost, false)
            el.addEventListener('webglcontextrestored', handleRestored, false)
            cleanupContextRef.current = () => {
              el.removeEventListener('webglcontextlost', handleLost, false)
              el.removeEventListener('webglcontextrestored', handleRestored, false)
            }
          }}
        >
          <color attach="background" args={['#040811']} />
          <CameraRig />
          <CityScene isCompact={isCompact} />
          <OceanWave isCompact={isCompact} />
          <MeshNetwork onActiveHopChange={onActiveHopChange} />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Subtle cinematic vignette & peripheral depth feel */}
      <div className="cinematic-vignette pointer-events-none fixed inset-0" />
    </div>
  )
}
