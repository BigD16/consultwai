import { useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion"

import { useIsMobile } from "./useMobile"

export function useLandingMotion() {
  const prefersReducedMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const allowMotion = !prefersReducedMotion && !isMobile

  const { scrollYProgress } = useScroll()
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 20,
    mass: 0.28,
  })

  const heroCopyY = useTransform(smoothProgress, [0, 0.2], [0, allowMotion ? -58 : 0])
  const heroVisualY = useTransform(smoothProgress, [0, 0.24], [0, allowMotion ? 94 : 0])
  const orbOneY = useTransform(smoothProgress, [0, 1], [0, allowMotion ? 220 : 0])
  const orbTwoY = useTransform(smoothProgress, [0, 1], [0, allowMotion ? -120 : 0])
  const gridY = useTransform(smoothProgress, [0, 1], [0, allowMotion ? 110 : 0])
  const gridOpacity = useTransform(smoothProgress, [0, 0.55, 1], [0.28, 0.18, 0.08])
  const navBgAlpha = useTransform(smoothProgress, [0, 0.08], [0.7, 0.86])
  const navBorderAlpha = useTransform(smoothProgress, [0, 0.08], [0.12, 0.2])
  const navShadowAlpha = useTransform(smoothProgress, [0, 0.08], [0.18, 0.34])

  const navBackground = useMotionTemplate`rgba(8, 12, 20, ${navBgAlpha})`
  const navBorder = useMotionTemplate`rgba(255, 255, 255, ${navBorderAlpha})`
  const navShadow = useMotionTemplate`0 18px 40px rgba(0, 0, 0, ${navShadowAlpha})`

  return {
    allowMotion,
    smoothProgress,
    heroCopyY,
    heroVisualY,
    orbOneY,
    orbTwoY,
    gridY,
    gridOpacity,
    navBackground,
    navBorder,
    navShadow,
  }
}
