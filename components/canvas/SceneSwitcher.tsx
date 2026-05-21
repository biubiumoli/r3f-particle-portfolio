'use client'

import { useEffect, useState } from 'react'
import { useSiteStore } from '@/lib/store'
import { EntryScene } from './scenes/EntryScene'
import { HubScene } from './scenes/HubScene'

/**
 * Reads sceneState from the store and renders the appropriate R3F scene
 * graph nodes. Lives inside the persistent SiteCanvas, so swapping scenes
 * here doesn't tear down the WebGL context — exactly what spec § 3 calls
 * "R3F 单 canvas 持续，无白屏".
 *
 * Handoff strategy entry → cat:
 *   - sceneState='entry'                : EntryScene only
 *   - sceneState='transitioning_to_cat' : EntryScene morphs cat; HubScene is
 *     mounted but FULLY INVISIBLE (cat α=0, decorations α=0). HubScene's
 *     AnimalCharacter pre-loads char-sketch and samples particles while
 *     hidden — so when the handoff fires, its first visible frame is already
 *     ready (no blink).
 *   - sceneState='cat'                  : EntryScene unmounts. HubScene's cat
 *     snaps to α=1 (continuous from EntryScene's converged position).
 *     Decorations (yarn, books) fade 0→1 over REVEAL_DURATION s.
 */
const REVEAL_DURATION = 0.6

export function SceneSwitcher() {
  const sceneState = useSiteStore((s) => s.sceneState)
  const [decoAlpha, setDecoAlpha] = useState(0)

  // Reset + animate the decorations soft fade-in whenever we (re)enter 'cat'.
  useEffect(() => {
    if (sceneState !== 'cat') {
      setDecoAlpha(0)
      return
    }
    let start: number | null = null
    let raf = 0
    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = (now - start) / 1000
      const u = Math.min(1, elapsed / REVEAL_DURATION)
      setDecoAlpha(u)
      if (u < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [sceneState])

  const showEntry =
    sceneState === 'entry' || sceneState === 'transitioning_to_cat'
  const showHub =
    sceneState === 'transitioning_to_cat' || sceneState === 'cat'

  return (
    <>
      {showEntry && (
        <EntryScene
          clickedAnimal={sceneState === 'transitioning_to_cat' ? 'cat' : null}
        />
      )}
      {showHub && (
        <HubScene
          animal="cat"
          skipIntro
          catAlpha={sceneState === 'cat' ? 1 : 0}
          softAlpha={sceneState === 'cat' ? decoAlpha : 0}
        />
      )}
    </>
  )
}
