import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import styles from './HorizontalCarousel.module.scss'

interface HorizontalCarouselProps {
  label: string
  className: string
  children: ReactNode
}

export function HorizontalCarousel({
  label,
  className,
  children,
}: HorizontalCarouselProps) {
  const carouselRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [hoveredEdge, setHoveredEdge] = useState<'left' | 'right' | null>(null)

  useEffect(() => {
    const viewport = viewportRef.current
    const carousel = carouselRef.current
    if (!viewport || !carousel) {
      return
    }

    function updateEdges() {
      if (!viewport) {
        return
      }

      setCanScrollLeft(viewport.scrollLeft > 1)
      setCanScrollRight(
        viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - 1,
      )
    }

    function handleWheel(event: WheelEvent) {
      if (
        !viewport ||
        event.ctrlKey ||
        !event.cancelable ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      ) {
        return
      }

      const maxScroll = viewport.scrollWidth - viewport.clientWidth
      let scale = 1
      if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
        scale = 16
      } else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
        scale = viewport.clientWidth
      }
      const next = Math.max(
        0,
        Math.min(maxScroll, viewport.scrollLeft + event.deltaY * scale),
      )

      if (Math.abs(next - viewport.scrollLeft) > 0.01) {
        event.preventDefault()
        viewport.scrollLeft = next
      }
    }

    updateEdges()
    viewport.addEventListener('scroll', updateEdges)
    carousel.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('resize', updateEdges)
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(updateEdges)
    observer?.observe(viewport)
    Array.from(viewport.children).forEach((child) => observer?.observe(child))

    return () => {
      viewport.removeEventListener('scroll', updateEdges)
      carousel.removeEventListener('wheel', handleWheel)
      window.removeEventListener('resize', updateEdges)
      observer?.disconnect()
    }
  }, [children])

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    if (event.clientX - bounds.left <= 64) {
      setHoveredEdge('left')
    } else if (bounds.right - event.clientX <= 64) {
      setHoveredEdge('right')
    } else {
      setHoveredEdge(null)
    }
  }

  function scroll(direction: -1 | 1) {
    const viewport = viewportRef.current
    viewport?.scrollBy({
      left: direction * viewport.clientWidth * 0.8,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    })
  }

  return (
    <div
      ref={carouselRef}
      className={styles.carousel}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoveredEdge(null)}
    >
      <div
        ref={viewportRef}
        className={`${styles.viewport} ${className}`}
        role="group"
        aria-label={label}
        tabIndex={0}
      >
        {children}
      </div>
      {canScrollLeft && (
        <button
          type="button"
          className={`${styles.arrow} ${styles.left}`}
          data-visible={hoveredEdge === 'left'}
          aria-label={`Scroll ${label} left`}
          onClick={() => scroll(-1)}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
      )}
      {canScrollRight && (
        <button
          type="button"
          className={`${styles.arrow} ${styles.right}`}
          data-visible={hoveredEdge === 'right'}
          aria-label={`Scroll ${label} right`}
          onClick={() => scroll(1)}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
