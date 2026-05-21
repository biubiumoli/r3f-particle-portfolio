'use client'

import { EntryAnimal } from '../EntryAnimal'
import { useSiteStore } from '@/lib/store'
import type { Animal } from '@/lib/types'

interface Props {
  /** When set, that animal morphs from entry → hub position. */
  clickedAnimal: Animal | null
  /** Total morph duration in seconds (default 0.9). */
  morphDurationSec?: number
}

/**
 * Entry scene: 3 animals as low-density particle clouds, side by side.
 *
 *   - wolf  left, dimmed (not yet implemented as hub)
 *   - cat   center, clickable
 *   - deer  right, dimmed
 *
 * Positions are in the same scene-NDC coords as the cat hub's 16:9 wrapper,
 * so cat's hub-end position (here) equals cat's hub-start position (in
 * HubScene). The cross-canvas swap at route change is therefore invisible.
 */

// Entry panel positions (NDC). Symmetric across X, slight Y rise.
const ENTRY_POSITIONS: Record<Animal, [number, number, number]> = {
  wolf: [-3.0, 0.3, 0],
  cat: [0, 0.2, 0],
  deer: [3.0, 0.3, 0],
}
const ENTRY_SCALE = 0.55

// Hub end positions (must match HubScene's AnimalCharacter `position` prop).
const HUB_POSITIONS: Record<Animal, [number, number, number]> = {
  cat: [2.0, -1.6, 0],
  wolf: [1.5, 0.3, 0],
  deer: [1.6, -0.2, 0],
}
const HUB_SCALE = 1.2

// Density. Spec calls for 3000 idle / 70K hover. v1 uses one density for
// simplicity — enough to read the silhouette, not heavy on idle.
const ENTRY_COUNT = 5000

export function EntryScene({ clickedAnimal, morphDurationSec = 2.0 }: Props) {
  const reduceMotion = useSiteStore((s) => s.reduceMotion)
  const count = reduceMotion ? 1500 : ENTRY_COUNT

  // Public template ships only cat assets. Add wolf/deer char-sketches under
  // public/assets/<animal>/ and append to this array to enable their panels.
  const animals: Animal[] = ['cat']

  return (
    <>
      <ambientLight intensity={0.5} />
      {animals.map((animal) => {
        const isClicked = clickedAnimal === animal
        // Non-clicked animals: fade out during morph. Clicked animal stays full.
        const dimAlpha = clickedAnimal === null ? 1 : isClicked ? 1 : 0
        return (
          <EntryAnimal
            key={animal}
            animal={animal}
            count={count}
            entryPosition={ENTRY_POSITIONS[animal]}
            entryScale={ENTRY_SCALE}
            hubPosition={HUB_POSITIONS[animal]}
            hubScale={HUB_SCALE}
            morphing={isClicked}
            morphDurationSec={morphDurationSec}
            dimAlpha={dimAlpha}
          />
        )
      })}
    </>
  )
}

export const ENTRY_MORPH_DURATION_MS = 2000
