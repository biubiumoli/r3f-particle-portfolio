'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Animal, DeviceTier, Ripple } from './types'
import { detectTierBrowser } from './device-tier'
import { PARTICLE_COUNTS } from './particles'

interface SiteState {
  currentAnimal: Animal | null
  lastAnimal: Animal | null
  tier: DeviceTier
  reduceMotion: boolean
  leaveMessageOpen: boolean
  switchAnimalOpen: boolean
  setAnimal: (a: Animal) => void
  setTier: (t: DeviceTier) => void
  setReduceMotion: (r: boolean) => void
  setLeaveMessageOpen: (o: boolean) => void
  setSwitchAnimalOpen: (o: boolean) => void
  reset: () => void
  getParticleCounts: () => typeof PARTICLE_COUNTS.high
  /** Set when navigating from a sub-page back to hub; consumed by hub to skip intro */
  skipIntroOnNextHub: boolean
  setSkipIntroOnNextHub: (skip: boolean) => void
  /** Reserved for D path (entry triptych → hub continuation). null = no continuation, fall back to C. */
  introState: null | { animal: Animal; sourcePositions: Float32Array }
  setIntroState: (s: SiteState['introState']) => void
  /** Monotonically incrementing trigger for "books area hovered" event.
   * BooksDecoration watches this and starts a flip on each increment. */
  bookHoverTrigger: number
  triggerBookHover: () => void
  /** What the persistent canvas should render. Set by route pages on mount;
   *  entry click temporarily sets 'transitioning_to_cat' so the canvas
   *  renders both entry morph + hub fade-in within one continuous WebGL
   *  context (no page-swap canvas re-init). */
  sceneState: 'entry' | 'transitioning_to_cat' | 'cat' | 'wolf' | 'deer'
  setSceneState: (s: SiteState['sceneState']) => void
}

export const useSiteStore = create<SiteState>()(
  persist(
    (set, get) => ({
      currentAnimal: null,
      lastAnimal: null,
      tier: 'mid',
      reduceMotion: false,
      leaveMessageOpen: false,
      switchAnimalOpen: false,
      setAnimal: (a) => set({ currentAnimal: a, lastAnimal: a }),
      setTier: (t) => set({ tier: t }),
      setReduceMotion: (r) => set({ reduceMotion: r }),
      setLeaveMessageOpen: (o) => set({ leaveMessageOpen: o }),
      setSwitchAnimalOpen: (o) => set({ switchAnimalOpen: o }),
      reset: () => set({
        currentAnimal: null,
        leaveMessageOpen: false,
        switchAnimalOpen: false,
      }),
      getParticleCounts: () => PARTICLE_COUNTS[get().tier],
      skipIntroOnNextHub: false,
      setSkipIntroOnNextHub: (skip) => set({ skipIntroOnNextHub: skip }),
      introState: null,
      setIntroState: (s) => set({ introState: s }),
      bookHoverTrigger: 0,
      triggerBookHover: () => set((s) => ({ bookHoverTrigger: s.bookHoverTrigger + 1 })),
      sceneState: 'entry',
      setSceneState: (s) => set({ sceneState: s }),
    }),
    {
      name: 'r3f-particle-portfolio-state',
      partialize: (s) => ({ lastAnimal: s.lastAnimal }), // 只持久化 lastAnimal
    }
  )
)

/** Initialize tier + reduceMotion on browser. Call once in client root. */
export function initStoreBrowser() {
  if (typeof window === 'undefined') return
  const tier = detectTierBrowser()
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useSiteStore.setState({ tier, reduceMotion })
}
