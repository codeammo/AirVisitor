import { motion, useReducedMotion } from 'framer-motion'

export default function LoaderOne() {
  const reducedMotion = useReducedMotion()

  return <div aria-hidden="true" className="flex shrink-0 items-center justify-center gap-1 pr-2">
    {Array.from({ length: 3 }, (_, index) => <motion.span
      key={index}
      className="size-3 rounded-full bg-accent"
      initial={false}
      animate={reducedMotion ? { x: 0, opacity: 1, scale: 1 } : {
        x: [0, 10, 0], opacity: [0.5, 1, 0.5], scale: [1, 1.2, 1],
      }}
      transition={reducedMotion ? { duration: 0 } : {
        duration: 1, repeat: Infinity, delay: index * 0.2,
      }}
    />)}
  </div>
}
