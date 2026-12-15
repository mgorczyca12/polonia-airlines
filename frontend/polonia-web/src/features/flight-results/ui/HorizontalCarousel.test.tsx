// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders, stubMatchMedia } from '#/shared/testing/render'
import { HorizontalCarousel } from './HorizontalCarousel'

beforeEach(stubMatchMedia)
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderCarousel() {
  renderWithProviders(
    <HorizontalCarousel label="Cabin" className="">
      <button type="button">Economy</button>
      <button type="button">Business</button>
    </HorizontalCarousel>,
  )

  const viewport = screen.getByRole('group', { name: 'Cabin' })
  Object.defineProperties(viewport, {
    clientWidth: { configurable: true, value: 400 },
    scrollWidth: { configurable: true, value: 1000 },
  })
  fireEvent(window, new Event('resize'))
  return viewport
}

describe('horizontal carousel', () => {
  it('uses the wheel to scroll when possible and allows page scrolling at the ends', () => {
    const viewport = renderCarousel()
    const forward = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 100,
    })

    fireEvent(viewport, forward)
    expect(forward.defaultPrevented).toBe(true)
    expect(viewport.scrollLeft).toBe(100)

    viewport.scrollLeft = 600
    const atEnd = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 100,
    })
    fireEvent(viewport, atEnd)
    expect(atEnd.defaultPrevented).toBe(false)

    const zoom = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
      deltaY: -100,
    })
    fireEvent(viewport, zoom)
    expect(zoom.defaultPrevented).toBe(false)
    expect(viewport.scrollLeft).toBe(600)

    const horizontal = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaX: -100,
    })
    fireEvent(viewport, horizontal)
    expect(horizontal.defaultPrevented).toBe(false)
  })

  it('offers arrows only in available directions and scrolls when activated', () => {
    const viewport = renderCarousel()
    viewport.scrollBy = vi.fn()

    expect(
      screen.queryByRole('button', { name: 'Scroll Cabin left' }),
    ).toBeNull()
    const rightArrow = screen.getByRole('button', {
      name: 'Scroll Cabin right',
    })
    const wheel = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 100,
    })
    fireEvent(rightArrow, wheel)
    expect(viewport.scrollLeft).toBe(100)
    expect(wheel.defaultPrevented).toBe(true)

    fireEvent.click(rightArrow)
    expect(viewport.scrollBy).toHaveBeenCalledWith({
      left: 320,
      behavior: 'smooth',
    })

    viewport.scrollLeft = 600
    fireEvent.scroll(viewport)
    expect(
      screen.queryByRole('button', { name: 'Scroll Cabin right' }),
    ).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Scroll Cabin left' }))
    expect(viewport.scrollBy).toHaveBeenCalledWith({
      left: -320,
      behavior: 'smooth',
    })

    viewport.scrollLeft = 0
    Object.defineProperty(viewport, 'scrollWidth', {
      configurable: true,
      value: 400,
    })
    fireEvent(window, new Event('resize'))
    expect(screen.queryByRole('button', { name: /Scroll Cabin/ })).toBeNull()
  })
})
