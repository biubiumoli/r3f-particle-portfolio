'use client'

import { AnimalCharacter } from '../AnimalCharacter'
import { YarnDecoration } from '../YarnDecoration'
import { BooksFrames } from '../BooksFrames'
import { useSiteStore } from '@/lib/store'
import type { Animal } from '@/lib/types'

interface Props {
  animal: Animal
  skipIntro?: boolean
  /** Alpha applied to yarn / books decorations (soft fade-in). */
  softAlpha?: number
  /** Alpha applied to the animal character. Set to 0 during entry transition
   *  to preload particles without showing them; 1 once handoff occurs. */
  catAlpha?: number
}

/**
 * Hub scene contents (R3F children). Returns scene graph nodes, NOT a Canvas
 * wrapper — the persistent SiteCanvas in app/layout.tsx provides the single
 * <Canvas /> that survives route changes.
 */
export function HubScene({ animal, skipIntro, softAlpha = 1, catAlpha = 1 }: Props) {
  const reduceMotion = useSiteStore((s) => s.reduceMotion)
  const counts = useSiteStore((s) => s.getParticleCounts())

  const charCount = reduceMotion ? Math.min(counts.hubCharacter / 4, 5000) : counts.hubCharacter
  const showYarn = animal === 'cat' && !reduceMotion

  return (
    <>
      <ambientLight intensity={0.5} />
      <AnimalCharacter
        animal={animal}
        count={charCount}
        position={animal === 'cat' ? [2.0, -1.6, 0] : animal === 'wolf' ? [1.5, 0.3, 0] : [1.6, -0.2, 0]}
        scale={1.2}
        skipIntro={skipIntro}
        breathPeriodSec={animal === 'cat' ? 13 : undefined}
        softAlpha={catAlpha}
      />
      {showYarn && (
        <YarnDecoration
          start={[-0.2, -2.05, 0]}
          travelX={0.9}
          scale={0.18}
          count={15000}
          periodSec={13}
          alpha={softAlpha}
        />
      )}
      {animal === 'cat' && (
        <BooksFrames
          position={[-3.5, -2.0, 0]}
          scale={0.55}
          stackCount={12000}
          pageCount={6000}
          flipDurationSec={1.8}
          alpha={softAlpha}
        />
      )}
    </>
  )
}
