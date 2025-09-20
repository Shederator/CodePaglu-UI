import { useState, useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, Search, Shield, Zap, Globe, CheckCircle, Plus } from "lucide-react"
import AbhaLoginModal from "@/components/AbhaLoginModal"
import { useAppStore } from "@/store/useAppStore"

const demoSteps = [
  { text: "shiro", delay: 0 },
  { text: "shiro-", delay: 500 },
  { text: "shiro-r", delay: 700 },
  { text: "shiro-ru", delay: 900 },
  { text: "shiro-ruj", delay: 1100 },
  { text: "shiro-ruja", delay: 1300 },
]

const mockResult = {
  namaste: { code: "NAM:0001", display: "Shiro-ruja" },
  icd11: [{ code: "1435254666", display: "Migraine", confidence: "exact" as const }],
}

export default function Landing() {
  const [demoStep, setDemoStep] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [showAdded, setShowAdded] = useState(false)
  const heroRef = useRef<HTMLElement | null>(null)
  const [abhaOpenLocal, setAbhaOpenLocal] = useState(false)
  const { user, setAuthModalOpen } = useAppStore()
  const isAuthenticated = Boolean(user?.abhaId)
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(() => {
      if (demoStep < demoSteps.length - 1) {
        setDemoStep(demoStep + 1)
      } else if (!showResult) {
        setTimeout(() => setShowResult(true), 500)
      } else if (!showAdded) {
        setTimeout(() => setShowAdded(true), 1000)
      } else {
        // Reset demo
        setTimeout(() => {
          setDemoStep(0)
          setShowResult(false)
          setShowAdded(false)
        }, 2000)
      }
    }, demoSteps[demoStep]?.delay || 1500)

    return () => clearTimeout(timer)
  }, [demoStep, showResult, showAdded])

  // Cursor-follow parallax for hero background
  useEffect(() => {
    const root = heroRef.current
    if (!root) return

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    let rafId = 0
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0

    const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

    const handlePointerMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const nx = (e.clientX - cx) / (rect.width / 2)
      const ny = (e.clientY - cy) / (rect.height / 2)
      targetX = clamp(nx, -1, 1)
      targetY = clamp(ny, -1, 1)
    }

    const handleLeave = () => {
      targetX = 0
      targetY = 0
    }

    const tick = () => {
      // Smoothly interpolate toward target
      currentX += (targetX - currentX) * 0.08
      currentY += (targetY - currentY) * 0.08
      root.style.setProperty('--mx', currentX.toFixed(4))
      root.style.setProperty('--my', currentY.toFixed(4))
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    root.addEventListener('pointerleave', handleLeave, { passive: true })
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', handlePointerMove)
      root.removeEventListener('pointerleave', handleLeave)
    }
  }, [])

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section ref={heroRef} className="relative parallax-root overflow-hidden bg-gradient-to-b from-background to-muted/20 py-20 md:py-32">
        <div className="hero-aurora" aria-hidden="true" />
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-noise" aria-hidden="true" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <Badge variant="secondary" className="mb-6">
                Traditional Medicine Meets Modern Standards
              </Badge>

              <h1 className="text-4xl md:text-6xl font-bold text-balance mb-6">
                Dual-coding EMR tool
                <br />
                <span className="text-primary">NAMASTE ↔ ICD-11</span>
              </h1>

              <p className="text-xl text-muted-foreground text-balance mb-8 max-w-2xl mx-auto">
                Bridge traditional medicine (TM2) and biomedicine with seamless interoperability, dual-coding
                capabilities, and audit-ready uploads.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex flex-col sm:flex-row gap-4 justify-center mb-12"
            >
              <Button
                size="lg"
                className="text-lg px-8"
                onClick={() => {
                  if (isAuthenticated) navigate("/dashboard")
                  else setAuthModalOpen(true)
                }}
              >
                Get Started
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>

              <Link to="/search">
                <Button variant="outline" size="lg" className="text-lg px-8 bg-transparent">
                  Try Demo Search
                  <Search className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </motion.div>

            {/* Animated Micro-Demo */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="max-w-2xl mx-auto"
            >
              <Card className="p-6 bg-card/50 backdrop-blur border-2">
                <CardContent className="p-0">
                  <div className="text-sm text-muted-foreground mb-4">Live Demo</div>

                  {/* Search Input Demo */}
                  <div className="relative mb-4">
                    <div className="flex items-center space-x-2 p-3 border rounded-lg bg-background">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1 text-left">
                        <span className="text-foreground">{demoSteps[demoStep]?.text || ""}</span>
                        <motion.span
                          animate={{ opacity: [1, 0] }}
                          transition={{ duration: 0.8, repeat: Number.POSITIVE_INFINITY }}
                          className="text-primary"
                        >
                          |
                        </motion.span>
                      </div>
                    </div>
                  </div>

                  {/* Result Card Demo */}
                  <AnimatePresence>
                    {showResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mb-4"
                      >
                        <Card className="p-4 border-l-4 border-l-primary">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <Badge variant="outline" className="text-xs">
                                  {mockResult.namaste.code}
                                </Badge>
                                <span className="font-medium">{mockResult.namaste.display}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Badge variant="secondary" className="text-xs">
                                  {mockResult.icd11[0].code}
                                </Badge>
                                <span className="text-sm text-muted-foreground">{mockResult.icd11[0].display}</span>
                                <Badge className="text-xs bg-success/15 text-success">✓ Exact</Badge>
                              </div>
                            </div>
                            <Button size="sm" variant="outline">
                              <Plus className="h-3 w-3 mr-1" />
                              Add
                            </Button>
                          </div>
                        </Card>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Success State */}
                  <AnimatePresence>
                    {showAdded && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="flex items-center justify-center space-x-2 text-success py-2"
                      >
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Added to Problem List</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose Dual-Coding EMR?</h2>
              <p className="text-lg text-muted-foreground text-balance">
                Seamlessly bridge traditional and modern medical practices
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  icon: Globe,
                  title: "Interoperability",
                  description:
                    "Connect NAMASTE traditional medicine codes with ICD-11 international standards for global compatibility.",
                },
                {
                  icon: Zap,
                  title: "Dual-Coding",
                  description:
                    "Automatically map between traditional medicine terminology and biomedical classifications with confidence scoring.",
                },
                {
                  icon: Shield,
                  title: "Audit-Ready",
                  description:
                    "Complete provenance tracking and audit trails for regulatory compliance and quality assurance.",
                },
              ].map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  viewport={{ once: true }}
                >
                  <Card className="h-full p-6 hover:shadow-lg transition-shadow">
                    <CardContent className="p-0">
                      <feature.icon className="h-12 w-12 text-primary mb-4" />
                      <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                      <p className="text-muted-foreground">{feature.description}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto text-center"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to Transform Your Practice?</h2>
            <p className="text-lg text-muted-foreground mb-8">
              Start using dual-coding EMR today and bridge the gap between traditional and modern medicine.
            </p>
            <Button
              size="lg"
              className="text-lg px-8"
              onClick={() => {
                if (isAuthenticated) navigate("/dashboard")
                else setAuthModalOpen(true)
              }}
            >
              Get Started Now
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </motion.div>
        </div>
      </section>
      {/* Keep local modal for backwards compatibility; prefer global */}
      <AbhaLoginModal open={abhaOpenLocal} onOpenChange={setAbhaOpenLocal} />
    </div>
  )
}
