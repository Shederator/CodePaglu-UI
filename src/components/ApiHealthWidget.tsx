import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { getApiHealth, type ApiHealth } from "@/lib/api"

type EcgProps = {
  status: ApiHealth["status"]
}

function EcgLine({ status }: EcgProps) {
  const isHealthy = status === "healthy"
  const strokeClass = isHealthy ? "stroke-emerald-500 dark:stroke-emerald-400" : "stroke-red-500 dark:stroke-red-400"
  const glow = isHealthy ? "rgba(16,185,129,0.35)" : "rgba(239,68,68,0.4)"

  // Single heartbeat path (normalized) scaled into viewBox 600x140
  const pathD = useMemo(() => {
    // Points for a P-QRS-T complex across ~60% width, rest baseline
    const w = 600
    const h = 140
    const baseline = h * 0.5
    const amp = isHealthy ? h * 0.3 : h * 0.08

    const nx = (x: number) => x * w
    const ny = (y: number) => baseline - y * amp

    const pts: Array<[number, number]> = [
      [0.0, 0],
      [0.05, 0.04],
      [0.1, -0.03],
      [0.15, 0],
      [0.22, 0],
      [0.25, -0.9], // Q
      [0.27, 1.8], // R
      [0.29, -0.7], // S
      [0.33, 0],
      [0.40, 0.25], // T rise
      [0.48, 0], // back to baseline
      [1.0, 0],
    ]

    let d = `M 0 ${baseline.toFixed(2)} `
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i]
      const x = nx(px)
      const y = ny(py)
      d += `L ${x.toFixed(2)} ${y.toFixed(2)} `
    }
    return d.trim()
  }, [isHealthy])

  const duration = isHealthy ? 3.2 : 4.0

  return (
    <div className="relative h-28 w-full overflow-hidden">
      <svg viewBox="0 0 600 140" preserveAspectRatio="none" className="absolute left-0 top-0 h-full w-[200%]">
        <defs>
          <linearGradient id="gridGradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopOpacity="0.08" stopColor="currentColor" />
            <stop offset="100%" stopOpacity="0.02" stopColor="currentColor" />
          </linearGradient>
        </defs>
        {/* Subtle grid lines */}
        <g className="text-muted-foreground/50">
          {[...Array(6)].map((_, i) => (
            <line key={`h-${i}`} x1="0" x2="1200" y1={(i + 1) * 20} y2={(i + 1) * 20} stroke="url(#gridGradient)" strokeWidth="1" />
          ))}
        </g>
        {/* Two repeating paths sliding left for infinite loop */}
        <motion.g initial={{ x: 0 }} animate={{ x: [0, -600] }} transition={{ duration, ease: "linear", repeat: Infinity }}>
          <path d={pathD} className={`${strokeClass} fill-none`} strokeWidth={2.5} style={{ filter: `drop-shadow(0 0 12px ${glow})` }} />
          <g transform="translate(600,0)">
            <path d={pathD} className={`${strokeClass} fill-none`} strokeWidth={2.5} style={{ filter: `drop-shadow(0 0 12px ${glow})` }} />
          </g>
        </motion.g>
      </svg>
    </div>
  )
}

export default function ApiHealthWidget({ className }: { className?: string }) {
  const [health, setHealth] = useState<ApiHealth | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const fetchHealth = async () => {
      try {
        const res = await getApiHealth()
        if (mounted) setHealth(res)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    fetchHealth()
    const id = setInterval(fetchHealth, 8000)
    return () => {
      mounted = false
      clearInterval(id)
    }
  }, [])

  const statusLabel = useMemo(() => (health?.status === "healthy" ? "Healthy" : "Down"), [health?.status])
  const bgClass = health?.status === "down" ? "from-red-50/60 dark:from-red-950/20" : "from-emerald-50/60 dark:from-emerald-950/20"
  const dotClass = health?.status === "down" ? "bg-red-500" : "bg-emerald-500"

  return (
    <Card className={cn(`overflow-hidden bg-gradient-to-br ${bgClass}`, className)}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
            API Health Status
          </span>
          <Badge variant="outline" className="capitalize">
            {loading ? "Checking..." : statusLabel}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <EcgLine status={health?.status ?? "healthy"} />
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground md:text-sm">
          <div className="rounded-md border p-2">
            <div className="font-medium text-foreground">Latency</div>
            <div className="font-mono tabular-nums">{loading ? "--" : `${health?.latencyMs ?? 0} ms`}</div>
          </div>
          <div className="rounded-md border p-2">
            <div className="font-medium text-foreground">Status</div>
            <div className="capitalize">{loading ? "--" : statusLabel}</div>
          </div>
          <div className="rounded-md border p-2">
            <div className="font-medium text-foreground">Last checked</div>
            <div>{loading || !health?.checkedAt ? "--" : new Date(health.checkedAt).toLocaleTimeString()}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


