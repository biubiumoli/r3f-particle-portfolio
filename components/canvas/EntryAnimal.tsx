'use client'

import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ParticleField } from './ParticleField'
import { samplePositionsFromAlpha } from '@/lib/particles'
import type { Animal } from '@/lib/types'

/**
 * Entry-page particle cloud for one animal.
 *
 * Two phases:
 *   - idle  : particles form the animal silhouette at `entryPosition` /
 *             `entryScale`. Calm; no ripple, no breathing.
 *   - morph : per-particle trajectory. Each particle goes:
 *             silhouette@entry → random scatter point (across viewport)
 *                              → silhouette@hub
 *             First half: scatter outward (ease-out, "explosion").
 *             Second half: converge inward (ease-in, "magnet").
 *
 * Coordinate system: scene-container NDC (same as cat hub's 16:9 wrapper),
 * so the hub end positions here equal hub start positions in HubScene. The
 * cross-canvas swap at route change is therefore visually invisible.
 */

const PALETTES: Record<Animal, [number, number, number]> = {
  cat: [1.0, 0.85, 0.68],
  wolf: [0.65, 0.78, 0.95],
  deer: [0.92, 0.92, 0.85],
}

// Scatter offset distribution (world units, relative to each particle's
// silhouette source). Most particles drift short-medium distances; a small
// outlier fraction flies far. Random angle gives organic radial spread rather
// than a uniform rectangular viewport fill.
const SCATTER_OUTLIER_FRAC = 0.08      // 8% of particles go "far"
const SCATTER_BULK_MAX = 1.8           // bulk drift max (world units)
const SCATTER_BULK_MIN = 0.3           // bulk drift min (so nothing is too still)
const SCATTER_OUTLIER_BASE = 2.5       // outlier minimum distance
const SCATTER_OUTLIER_EXTRA = 1.5      // outlier extra random range

interface Props {
  animal: Animal
  count: number
  entryPosition: [number, number, number]
  entryScale: number
  hubPosition: [number, number, number]
  hubScale: number
  /** When true, run the explode→reform animation. */
  morphing?: boolean
  /** Total duration of the morph in seconds. */
  morphDurationSec?: number
  /** Particle alpha (fade non-clicked animals during morph). */
  dimAlpha?: number
}

export function EntryAnimal({
  animal,
  count,
  entryPosition,
  entryScale,
  hubPosition,
  hubScale,
  morphing = false,
  morphDurationSec = 0.9,
  dimAlpha = 1,
}: Props) {
  const [data, setData] = useState<{
    positions: Float32Array
    colors: Float32Array
    sizes: Float32Array
    silhouette: Float32Array
    scatter: Float32Array
    /** Per-particle delay (0..MAX_DELAY) so particles don't move in sync. */
    delays: Float32Array
  } | null>(null)
  const groupRef = useRef<THREE.Group>(null!)
  const pointsRef = useRef<THREE.Points | null>(null)
  const morphStart = useRef<number | null>(null)
  const morphFrozen = useRef(false)

  useEffect(() => {
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelled) return
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const imageData = ctx.getImageData(0, 0, img.width, img.height)
      const silhouette = samplePositionsFromAlpha(imageData, count, 1)
      const n = silhouette.length / 3
      const colors = new Float32Array(n * 3)
      const sizes = new Float32Array(n)
      const scatter = new Float32Array(n * 3)
      const delays = new Float32Array(n)
      const [r, g, b] = PALETTES[animal]
      for (let i = 0; i < n; i++) {
        const jitter = 0.85 + Math.random() * 0.15
        colors[i * 3] = Math.min(1, r * jitter)
        colors[i * 3 + 1] = Math.min(1, g * jitter)
        colors[i * 3 + 2] = Math.min(1, b * jitter)
        sizes[i] = 1.0 + Math.random() * 1.4
        // Each particle scatters in a random direction at a random distance
        // FROM ITS OWN SILHOUETTE SOURCE — so at midpoint the cloud is a
        // chaotic puff radiating outward, not a rectangle of uniform fill.
        const angle = Math.random() * Math.PI * 2
        const isOutlier = Math.random() < SCATTER_OUTLIER_FRAC
        // u² bias keeps most bulk particles short, few stretching out.
        const u = Math.random()
        const distance = isOutlier
          ? SCATTER_OUTLIER_BASE + Math.random() * SCATTER_OUTLIER_EXTRA
          : SCATTER_BULK_MIN + u * u * SCATTER_BULK_MAX
        scatter[i * 3] = Math.cos(angle) * distance
        scatter[i * 3 + 1] = Math.sin(angle) * distance
        scatter[i * 3 + 2] = (Math.random() * 2 - 1) * 0.4
        // Scatter delay up to 20% of duration; reform delay is independent
        // (encoded as the upper byte via /scatter and /reform offsets in the
        // useFrame below). One value per particle in [0, 0.2].
        delays[i] = Math.random() * 0.2
      }
      setData({
        positions: new Float32Array(silhouette),
        colors,
        sizes,
        silhouette,
        scatter,
        delays,
      })
    }
    img.src = `/assets/${animal}/char-sketch.png`
    return () => {
      cancelled = true
    }
  }, [animal, count])

  useEffect(() => {
    if (morphing && morphStart.current === null) {
      morphStart.current = performance.now()
      morphFrozen.current = false
    }
    if (!morphing) {
      morphStart.current = null
      morphFrozen.current = false
    }
  }, [morphing])

  useFrame(() => {
    if (!groupRef.current || !data) return

    // Idle: silhouette in local coords, group placed at entry.
    if (morphStart.current === null) {
      groupRef.current.position.set(...entryPosition)
      groupRef.current.scale.setScalar(entryScale)
      return
    }

    const elapsed = (performance.now() - morphStart.current) / 1000
    const t = Math.min(1, elapsed / morphDurationSec)

    // During morph, particles are driven directly in world coords. Group is
    // identity so we don't double-transform.
    groupRef.current.position.set(0, 0, 0)
    groupRef.current.scale.setScalar(1)

    // Once t hits 1, leave positions at silhouette@hub and stop touching
    // the buffer (route change is imminent).
    if (t >= 1 && morphFrozen.current) return

    const positions = data.positions
    const silhouette = data.silhouette
    const scatter = data.scatter
    const delays = data.delays
    const n = positions.length / 3

    // Two-phase timeline:
    //   t in [0, 0.5]   — scatter phase (silhouette@entry → scatter)
    //   t in [0.5, 1]   — reform phase (scatter → silhouette@hub)
    //
    // Per-particle delay 0..0.2 staggers each particle's start in its phase,
    // so the cloud breathes apart instead of moving in lockstep.
    //
    // Easing:
    //   scatter: smoothstep (slow start, slow end) — particles drift apart calmly
    //   reform:  ease-out cubic — soft, magnetic landing
    const HALF = 0.5
    const PHASE_DUR = HALF // each phase = 50% of total

    const [eX, eY, eZ] = entryPosition
    const [hX, hY, hZ] = hubPosition
    const eS = entryScale
    const hS = hubScale

    for (let i = 0; i < n; i++) {
      const idx = i * 3
      const sx = silhouette[idx]
      const sy = silhouette[idx + 1]
      const sz = silhouette[idx + 2]
      const ex = eX + sx * eS
      const ey = eY + sy * eS
      const ez = eZ + sz * eS
      const hx = hX + sx * hS
      const hy = hY + sy * hS
      const hz = hZ + sz * hS
      // scatter[i*3..i*3+2] is an OFFSET from this particle's silhouette
      // source — random direction + bias-toward-short distance. Absolute
      // scatter position = (ex,ey,ez) + offset.
      const sdx = scatter[idx]
      const sdy = scatter[idx + 1]
      const sdz = scatter[idx + 2]
      const d = delays[i]

      // Effective per-particle progress within each phase, after delay.
      // PHASE_DUR shrinks effectively by `d` so all particles still finish
      // by their phase boundary (no overrun).
      const usable = PHASE_DUR - d
      let px: number, py: number, pz: number
      if (t < HALF) {
        // Scatter phase: smoothstep easing. ex → ex+offset.
        const local = Math.max(0, t - d)
        const u = Math.min(1, local / usable)
        const eased = u * u * (3 - 2 * u) // smoothstep
        px = ex + sdx * eased
        py = ey + sdy * eased
        pz = ez + sdz * eased
      } else {
        // Reform phase: ease-out cubic. (ex+offset) → hx.
        const local = Math.max(0, t - HALF - d)
        const u = Math.min(1, local / usable)
        const eased = 1 - Math.pow(1 - u, 3)
        const scxAbs = ex + sdx
        const scyAbs = ey + sdy
        const sczAbs = ez + sdz
        px = scxAbs + (hx - scxAbs) * eased
        py = scyAbs + (hy - scyAbs) * eased
        pz = sczAbs + (hz - sczAbs) * eased
      }
      positions[idx] = px
      positions[idx + 1] = py
      positions[idx + 2] = pz
    }

    if (pointsRef.current?.geometry.attributes.position) {
      ;(pointsRef.current.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
    }

    if (t >= 1) morphFrozen.current = true
  })

  useEffect(() => {
    if (groupRef.current && data) {
      pointsRef.current = groupRef.current.children[0] as THREE.Points
    }
  }, [data])

  if (!data) return null

  return (
    <group ref={groupRef} position={entryPosition} scale={entryScale}>
      <ParticleField
        positions={data.positions}
        colors={data.colors}
        sizes={data.sizes}
        introAlpha={dimAlpha}
      />
    </group>
  )
}
