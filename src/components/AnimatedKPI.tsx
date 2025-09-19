"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"

interface AnimatedKPIProps {
  value: number
  duration?: number
  suffix?: string
  prefix?: string
}

export default function AnimatedKPI({ value, duration = 2000, suffix = "", prefix = "" }: AnimatedKPIProps) {
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    let startTime: number
    let animationFrame: number

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime
      const progress = Math.min((currentTime - startTime) / duration, 1)

      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4)
      const currentValue = Math.floor(easeOutQuart * value)

      setDisplayValue(currentValue)

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate)
      }
    }

    animationFrame = requestAnimationFrame(animate)

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame)
      }
    }
  }, [value, duration])

  return (
    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-bold text-2xl md:text-3xl">
      {prefix}
      {displayValue.toLocaleString()}
      {suffix}
    </motion.span>
  )
}
