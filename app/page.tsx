'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ENTRY_MORPH_DURATION_MS } from '@/components/canvas/scenes/EntryScene'
import { initStoreBrowser, useSiteStore } from '@/lib/store'
import type { Animal } from '@/lib/types'

/**
 * 入口三联屏 — HTML 层。
 *
 * R3F canvas（含粒子）住在 app/layout.tsx 的 SiteCanvas，不随路由卸载。这里
 * 只负责：
 *  - 三栏 bg 色块（cat / wolf / deer）
 *  - hover detection + 文字 CTA
 *  - 点 cat → setSceneState('transitioning_to_cat')：SiteCanvas 在同一 WebGL
 *    上下文里跑 morph，没有 canvas 重建的空白帧
 *  - 2s 后 router.push('/cat')；canvas 不感知路由变化，连续渲染
 */

interface PanelMeta {
  animal: Animal
  name: string
  tagline: string
  enabled: boolean
  bgColor: string
  textColor: string
  mutedColor: string
  zhFont: string
  enFont: string
}

const PANELS: PanelMeta[] = [
  {
    animal: 'wolf',
    name: 'wolf',
    tagline: 'placeholder panel',
    enabled: false,
    bgColor: '#0a0f15',
    textColor: '#c5d3df',
    mutedColor: '#5e6a83',
    zhFont: 'font-wolf-zh',
    enFont: 'font-wolf-en',
  },
  {
    animal: 'cat',
    name: 'cat',
    tagline: 'click to enter',
    enabled: true,
    bgColor: '#2a1f15',
    textColor: '#f0e6d2',
    mutedColor: '#a18871',
    zhFont: 'font-cat-zh',
    enFont: 'font-cat-en',
  },
  {
    animal: 'deer',
    name: 'deer',
    tagline: 'placeholder panel',
    enabled: false,
    bgColor: '#0f120a',
    textColor: '#ebe7d6',
    mutedColor: '#677252',
    zhFont: 'font-deer-zh',
    enFont: 'font-deer-en',
  },
]

export default function EntryPage() {
  const router = useRouter()
  const setSkipIntroOnNextHub = useSiteStore((s) => s.setSkipIntroOnNextHub)
  const setSceneState = useSiteStore((s) => s.setSceneState)
  const [hovered, setHovered] = useState<Animal | null>(null)
  const [clicked, setClicked] = useState<Animal | null>(null)

  useEffect(() => {
    initStoreBrowser()
    setSceneState('entry')
    // Warm /cat route bundle so the eventual router.push has zero work.
    router.prefetch('/cat')
  }, [setSceneState, router])

  const handleClick = (animal: Animal, enabled: boolean) => {
    if (!enabled || clicked) return
    setClicked(animal)
    setSkipIntroOnNextHub(true)
    setSceneState('transitioning_to_cat')
    setTimeout(() => {
      router.push(`/${animal}`)
    }, ENTRY_MORPH_DURATION_MS)
  }

  const clickedPanel = clicked ? PANELS.find((p) => p.animal === clicked) : null

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-black">
      {/* ───── BG layer: 3 colored panels at z=0 (behind SiteCanvas at z=1) ─────
          fixed positioning so SiteCanvas's z=1 stacking sits on top correctly.
          On click, all 3 panels cross-fade to the clicked animal's bg color
          so the seam vanishes before route swap. */}
      <div
        className="fixed inset-0 grid grid-cols-1 md:grid-cols-3"
        style={{ zIndex: 0 }}
      >
        {PANELS.map((p) => {
          const targetBg = clickedPanel ? clickedPanel.bgColor : p.bgColor
          const dimmed = !p.enabled && !clicked
          return (
            <div
              key={p.animal}
              style={{
                background: targetBg,
                filter: dimmed ? 'brightness(0.65)' : 'none',
                transition:
                  'background 800ms ease-in-out, filter 700ms ease-out',
              }}
            />
          )
        })}
      </div>

      {/* ───── HTML overlay: hover regions + labels + CTA at z=20 (above canvas) ───── */}
      <div
        className="absolute inset-0 grid grid-cols-1 md:grid-cols-3 transition-opacity duration-500"
        style={{
          zIndex: 20,
          opacity: clicked ? 0 : 1,
          pointerEvents: clicked ? 'none' : 'auto',
        }}
      >
        {PANELS.map((p) => {
          const isHovered = hovered === p.animal
          const otherHovered = hovered && hovered !== p.animal
          return (
            <button
              key={p.animal}
              type="button"
              onMouseEnter={() => setHovered(p.animal)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(p.animal)}
              onBlur={() => setHovered(null)}
              onClick={() => handleClick(p.animal, p.enabled)}
              disabled={!p.enabled}
              aria-label={p.enabled ? `enter ${p.name}` : `${p.name} — coming soon`}
              className={`relative ${p.zhFont} min-h-[60vh] md:min-h-screen flex flex-col items-center justify-end pb-20 px-8 transition-all duration-700 ${
                p.enabled
                  ? 'cursor-pointer'
                  : 'cursor-default opacity-65'
              } focus:outline-none focus-visible:ring-1 focus-visible:ring-cat-accent`}
              style={{
                background: 'transparent',
                color: p.textColor,
                filter: otherHovered ? 'saturate(0.4) brightness(0.7)' : 'none',
              }}
            >
              <div
                className={`${p.enFont} text-3xl md:text-4xl italic transition-opacity duration-500`}
                style={{ color: p.mutedColor, opacity: isHovered ? 0.95 : 0.7 }}
              >
                {p.name}
              </div>
              <div
                className={`${p.enFont} text-sm md:text-base italic mt-2 text-center transition-opacity duration-500`}
                style={{ opacity: isHovered ? 0.85 : 0.55 }}
              >
                {p.tagline}
              </div>

              <div
                className="mt-6 h-px border-t transition-all duration-700"
                style={{
                  width: isHovered ? '64px' : '40px',
                  borderColor: p.mutedColor,
                  opacity: 0.4,
                }}
              />

              <div
                className={`${p.zhFont} text-xs mt-4 tracking-widest transition-opacity duration-500`}
                style={{ color: p.mutedColor, opacity: isHovered ? 0.85 : 0.6 }}
              >
                {p.enabled ? 'enter →' : 'coming soon'}
              </div>
            </button>
          )
        })}
      </div>

      <div
        className="absolute bottom-3 left-1/2 -translate-x-1/2 text-xs text-white/30 font-cat-en italic tracking-wider pointer-events-none transition-opacity duration-500"
        style={{ zIndex: 20, opacity: clicked ? 0 : 1 }}
        aria-hidden
      >
        choose one to enter
      </div>
    </main>
  )
}
