'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { initStoreBrowser, useSiteStore } from '@/lib/store'
import { TopBar } from '@/components/ui/TopBar'
import { NoteTag } from '@/components/ui/NoteTag'
import { QuoteHero } from '@/components/ui/QuoteHero'
import { LeaveMessage } from '@/components/ui/LeaveMessage'
import { CatDecorations } from '@/components/ui/CatDecorations'
import { catBio } from '@/content/cat/bio'
import quotes from '@/content/cat/quotes.json'
import { useIntroAnimation } from '@/lib/intro-animation'
import voice from '@/content/cat/voice.json'

/**
 * Cat hub — HTML only. The R3F canvas lives in app/layout.tsx's SiteCanvas
 * and renders the cat scene whenever sceneState === 'cat' (set here on mount).
 *
 * Layered structure, in z order:
 *   z=0 : bg layer (solid #2a1f15 + painting cross-fade)
 *   z=1 : SiteCanvas (root) — cat particles, yarn, books
 *   z=2 : decorations HTML (CatDecorations: teacup + books hover target)
 *   z=10+: UI overlay (TopBar / NoteTag / QuoteHero / nav / LeaveMessage)
 *
 * Both bg and decorations sit in their own 16:9 scene wrapper sized identically
 * to SiteCanvas's wrapper, so positions in percent (decorations) and the bg
 * painting align with particles in world-space NDC.
 */
export default function CatHubPage() {
  const setAnimal = useSiteStore((s) => s.setAnimal)
  const skipIntroOnNextHub = useSiteStore((s) => s.skipIntroOnNextHub)
  const setSkipIntroOnNextHub = useSiteStore((s) => s.setSkipIntroOnNextHub)
  const setSceneState = useSiteStore((s) => s.setSceneState)
  const reduceMotion = useSiteStore((s) => s.reduceMotion)
  const [skipThisIntro, setSkipThisIntro] = useState(false)

  useEffect(() => {
    initStoreBrowser()
    setAnimal('cat')
    setSceneState('cat')
    if (skipIntroOnNextHub) {
      setSkipThisIntro(true)
      setSkipIntroOnNextHub(false)
    }
  }, [setAnimal, setSceneState, skipIntroOnNextHub, setSkipIntroOnNextHub])

  const intro = useIntroAnimation({
    animal: 'cat',
    skip: skipThisIntro || reduceMotion,
    instant: reduceMotion,
  })

  return (
    <>
      {/* ───── BG LAYER (z=0): solid base + painting cross-fade ─────
          Sits behind SiteCanvas (z=1). 16:9 wrapper matches SiteCanvas's so
          painting features align with particle world coords. */}
      <div
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          overflow: 'hidden',
          zIndex: 0,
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
          {/* Solid base — same as entry's cat panel. Always visible so route
              swap never reveals a white/empty page. */}
          <div
            style={{ position: 'absolute', inset: 0, background: '#2a1f15' }}
          />
          {/* Painting cross-fade — opacity tied to intro fade so it doesn't
              pop when arriving from entry / sub-page. */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'linear-gradient(rgba(42, 31, 21, 0.65), rgba(42, 31, 21, 0.78)), url(/assets/cat/bg-hub.png)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              opacity: intro.textAlpha,
              transition: 'opacity 100ms linear',
            }}
          />
        </div>
      </div>

      {/* ───── DECORATIONS LAYER (z=2): teacup + books hover target ─────
          Above SiteCanvas so HTML can catch pointer events for the books
          hover region. Same 16:9 wrapper as bg / canvas. */}
      <div
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          overflow: 'hidden',
          zIndex: 2,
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
          <CatDecorations textAlpha={intro.textAlpha} />
        </div>
      </div>

      {/* ───── UI OVERLAY (z=10): text + nav + form ───── */}
      <div
        className="min-h-screen text-cat-body relative"
        style={{ pointerEvents: 'none', zIndex: 10 }}
      >
        <TopBar animal="cat" textAlpha={intro.textAlpha} />
        <NoteTag animal="cat" bio={catBio} textAlpha={intro.textAlpha} />

        <div className="max-w-2xl mx-auto px-6 md:px-8 md:translate-x-[5vw]">
          <QuoteHero animal="cat" quotes={quotes} textAlpha={intro.textAlpha} />

          <nav
            className="pb-24"
            style={{ opacity: intro.textAlpha, transition: 'opacity 350ms ease-out' }}
          >
            <ul className="inline-flex flex-col md:flex-row md:flex-wrap gap-x-8 gap-y-4 text-cat-heading opacity-50 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-700">
              <li>
                <Link href="/cat/essays" className="pointer-events-auto font-cat-zh text-lg border-b border-cat-accent/40 hover:border-cat-accent pb-1 transition">
                  {voice.essaysLink} →
                </Link>
              </li>
              <li>
                <Link href="/cat/toys" className="pointer-events-auto font-cat-zh text-lg border-b border-cat-accent/40 hover:border-cat-accent pb-1 transition">
                  {voice.toysLink} →
                </Link>
              </li>
              <li>
                <Link href="/cat/photos" className="pointer-events-auto font-cat-zh text-lg border-b border-cat-accent/40 hover:border-cat-accent pb-1 transition">
                  {voice.photosLink} →
                </Link>
              </li>
            </ul>
          </nav>

          <div className="pb-32">
            <LeaveMessage animal="cat" voice={voice} textAlpha={intro.textAlpha} />
          </div>
        </div>
      </div>
    </>
  )
}
