'use client'

import { Canvas } from '@react-three/fiber'
import { SceneSwitcher } from './SceneSwitcher'

/**
 * Persistent site-wide R3F canvas. Mounted once in app/layout.tsx so it
 * survives route changes — no WebGL context teardown, no re-init flash
 * between / → /cat. Scene content switches via SceneSwitcher based on
 * Zustand sceneState.
 *
 * Wrapped in a 16:9 container locked to the cat hub bg painting's aspect
 * ratio so world-space NDC coords (e.g. cat at [2.0, -1.6, 0]) map to the
 * same pixel position whether on entry or hub.
 *
 * z-index: this wrapper sits between page bg (z=0) and page decorations /
 * overlays (z>=2). Page bg must be position:fixed z=0 so it stays behind
 * the canvas; UI HTML stacks above.
 */
export function SiteCanvas() {
  return (
    <div
      aria-hidden
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        zIndex: 1,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'max(100vw, calc(100vh * 1672 / 941))',
          height: 'max(100vh, calc(100vw * 941 / 1672))',
          pointerEvents: 'none',
        }}
      >
        <Canvas
          gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
          dpr={[1, 2]}
          camera={{ position: [0, 0, 5], fov: 50 }}
          style={{ pointerEvents: 'auto' }}
        >
          <SceneSwitcher />
        </Canvas>
      </div>
    </div>
  )
}
