export function scrollToElement(element: Element | null, options: ScrollIntoViewOptions = {}) {
  if (!element) return
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ block: 'start', ...options, behavior: reducedMotion ? 'instant' : 'smooth' })
}
