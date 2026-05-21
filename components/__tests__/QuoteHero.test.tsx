import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QuoteHero } from '../ui/QuoteHero'
import quotes from '@/content/cat/quotes.json'

describe('QuoteHero', () => {
  beforeEach(() => {
    // pin Math.random to first quote
    vi.spyOn(Math, 'random').mockReturnValue(0)
  })

  it('renders selected quote text', () => {
    render(<QuoteHero animal="cat" quotes={quotes} textAlpha={1} />)
    expect(screen.getByText(quotes[0].text)).toBeInTheDocument()
  })

  it('renders signature with author and work', () => {
    render(<QuoteHero animal="cat" quotes={quotes} textAlpha={1} />)
    expect(screen.getByText(new RegExp(quotes[0].author))).toBeInTheDocument()
    expect(screen.getByText(new RegExp(quotes[0].work))).toBeInTheDocument()
  })

  it('includes translator when present', () => {
    const idx = quotes.findIndex((q) => 'translator' in q && q.translator)
    if (idx < 0) return // no translator in data — test vacuously passes
    vi.spyOn(Math, 'random').mockReturnValue((idx + 0.5) / quotes.length)
    render(<QuoteHero animal="cat" quotes={quotes} textAlpha={1} />)
    const translator = (quotes[idx] as { translator: string }).translator
    expect(screen.getByText(new RegExp(translator))).toBeInTheDocument()
  })

  it('applies textAlpha to section opacity', () => {
    const { container } = render(<QuoteHero animal="cat" quotes={quotes} textAlpha={0.4} />)
    const section = container.querySelector('section')
    expect(section).toHaveStyle({ opacity: '0.4' })
  })
})
