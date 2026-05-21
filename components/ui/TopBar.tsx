'use client'

import { useSiteStore } from '@/lib/store'
import type { Animal } from '@/lib/types'
import voiceCat from '@/content/cat/voice.json'

// Add wolf/deer voice.json files + entries here when their hubs are enabled.
const VOICE_MAP: Record<Animal, typeof voiceCat> = {
  cat: voiceCat,
  wolf: voiceCat,
  deer: voiceCat,
}

interface Props {
  animal: Animal
  textAlpha?: number
}

export function TopBar({ animal, textAlpha }: Props) {
  const { setSwitchAnimalOpen, setLeaveMessageOpen } = useSiteStore()
  const voice = VOICE_MAP[animal]
  const accentClass = animal === 'cat' ? 'text-cat-accent' : animal === 'wolf' ? 'text-wolf-accent' : 'text-deer-accent'

  return (
    <header
      className="fixed top-0 right-0 z-20 p-4 flex items-center gap-2"
      style={{
        opacity: textAlpha ?? 1,
        transition: 'opacity 350ms ease-out',
        // hub overlay is pointer-events:none; opt back in for the buttons.
        pointerEvents: 'auto',
      }}
    >
      <button
        onClick={() => setSwitchAnimalOpen(true)}
        className={`px-3 py-1.5 text-xs ${accentClass} hover:opacity-100 opacity-70 transition border border-current rounded`}
        aria-label={voice.switchAnimal}
      >
        <span aria-hidden>⟲</span>
        <span className="hidden sm:inline ml-1">{voice.switchAnimal}</span>
      </button>
      <button
        onClick={() => setLeaveMessageOpen(true)}
        className={`px-3 py-1.5 text-xs ${accentClass} hover:opacity-100 opacity-70 transition border border-current rounded`}
        aria-label={voice.leaveMessage}
      >
        <span aria-hidden>💬</span>
        <span className="hidden sm:inline ml-1">{voice.leaveMessage}</span>
      </button>
    </header>
  )
}
