// Animation length in ms. Set to 0 when the user asks for reduced motion.
const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const duration = reduce ? 0 : 220
