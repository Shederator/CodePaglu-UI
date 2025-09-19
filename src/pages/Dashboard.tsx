import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts"
import { Database, GitBranch, Clock, Upload, RefreshCw, Send as Sync, FileText, AlertCircle } from "lucide-react"
import ApiHealthWidget from "@/components/ApiHealthWidget"
import AnimatedKPI from "@/components/AnimatedKPI"
import GraphCard from "@/components/GraphCard"
import { getAdminStatus, triggerWhoSync, triggerNamasteIngest } from "@/lib/api"
import { mockMorbidityTrends, mockMappingQualityTrend, mockRecentUploads } from "@/lib/mock-data"
import { useToast } from "@/hooks/use-toast"

interface AdminStatus {
  namasteLastIngest: string
  whoLastSync: string
  totalConcepts: number
  mappedConcepts: number
  pendingMappings: number
  uploadsToday: number
}

export default function Dashboard() {
  const [status, setStatus] = useState<AdminStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState({ who: false, namaste: false })
  const { toast } = useToast()

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      const adminStatus = await getAdminStatus()
      setStatus(adminStatus)
    } catch (error) {
      toast({
        title: "Error loading dashboard",
        description: "Failed to load dashboard data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleWhoSync = async () => {
    setSyncing((prev) => ({ ...prev, who: true }))
    try {
      await triggerWhoSync()
      toast({
        title: "WHO Sync Started",
        description: "WHO terminology sync has been initiated",
      })
      // Refresh data after sync
      setTimeout(loadDashboardData, 2000)
    } catch (error) {
      toast({
        title: "Sync Failed",
        description: "Failed to start WHO sync",
        variant: "destructive",
      })
    } finally {
      setSyncing((prev) => ({ ...prev, who: false }))
    }
  }

  const handleNamasteIngest = async () => {
    setSyncing((prev) => ({ ...prev, namaste: true }))
    try {
      await triggerNamasteIngest()
      toast({
        title: "NAMASTE Ingest Started",
        description: "NAMASTE terminology ingest has been initiated",
      })
      // Refresh data after ingest
      setTimeout(loadDashboardData, 1500)
    } catch (error) {
      toast({
        title: "Ingest Failed",
        description: "Failed to start NAMASTE ingest",
        variant: "destructive",
      })
    } finally {
      setSyncing((prev) => ({ ...prev, namaste: false }))
    }
  }

  const kpiCards = [
    {
      title: "Total Concepts",
      value: status?.totalConcepts || 0,
      icon: Database,
      description: "NAMASTE concepts",
      color: "text-primary",
    },
    {
      title: "Mapped Concepts",
      value: status?.mappedConcepts || 0,
      icon: GitBranch,
      description: "Successfully mapped",
      color: "text-success",
    },
    {
      title: "Pending Mappings",
      value: status?.pendingMappings || 0,
      icon: Clock,
      description: "Awaiting review",
      color: "text-accent",
    },
    {
      title: "Uploads Today",
      value: status?.uploadsToday || 0,
      icon: Upload,
      description: "Encounters uploaded",
      color: "text-secondary-foreground",
    },
  ]

  return (
    <div className="container mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <p className="text-muted-foreground">Monitor dual-coding performance and system status</p>
          </div>

          <div className="flex items-center space-x-2 mt-4 md:mt-0">
            <Button
              variant="outline"
              onClick={handleWhoSync}
              disabled={syncing.who}
              className="flex items-center space-x-2 bg-transparent"
            >
              <Sync className={`h-4 w-4 ${syncing.who ? "animate-spin" : ""}`} />
              <span>WHO Sync</span>
            </Button>
            <Button
              variant="outline"
              onClick={handleNamasteIngest}
              disabled={syncing.namaste}
              className="flex items-center space-x-2 bg-transparent"
            >
              <RefreshCw className={`h-4 w-4 ${syncing.namaste ? "animate-spin" : ""}`} />
              <span>NAMASTE Ingest</span>
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {kpiCards.map((kpi, index) => (
            <motion.div
              key={kpi.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
            >
              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
                  <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {loading ? (
                      <div className="h-8 w-16 bg-muted animate-pulse rounded" />
                    ) : (
                      <AnimatedKPI value={kpi.value} />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{kpi.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Morbidity Trends */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <GraphCard
              title="Morbidity Events Over Time"
              onRefresh={loadDashboardData}
              options={[
                { label: "Export Data", onClick: () => console.log("Export morbidity data") },
                { label: "View Details", onClick: () => console.log("View morbidity details") },
              ]}
            >
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={mockMorbidityTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString()} />
                  <YAxis />
                  <Tooltip
                    labelFormatter={(value) => new Date(value).toLocaleDateString()}
                    formatter={(value) => [value, "Events"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="events"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--primary))" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </GraphCard>
          </motion.div>

          {/* Mapping Quality - Stacked Area */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <GraphCard title="Mapping Quality Trend">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={mockMappingQualityTrend} stackOffset="expand">
                  <defs>
                    <linearGradient id="gradEquivalent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="gradRelated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="gradUncertain" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="gradUnmapped" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(v) => new Date(v).toLocaleDateString()} />
                  <YAxis tickFormatter={(v) => `${Math.round(v * 100)}%`} />
                  <Tooltip formatter={(value: any) => [`${Math.round(value * 100)}%`, ""]} labelFormatter={(v) => new Date(v as string).toLocaleDateString()} />
                  <Area type="monotone" dataKey="equivalent" stackId="1" stroke="#22c55e" fill="url(#gradEquivalent)" />
                  <Area type="monotone" dataKey="related" stackId="1" stroke="#06b6d4" fill="url(#gradRelated)" />
                  <Area type="monotone" dataKey="uncertain" stackId="1" stroke="#f59e0b" fill="url(#gradUncertain)" />
                  <Area type="monotone" dataKey="unmapped" stackId="1" stroke="#ef4444" fill="url(#gradUnmapped)" />
                </AreaChart>
              </ResponsiveContainer>
            </GraphCard>
          </motion.div>
        </div>

        {/* Bottom Row - Modern 3-up */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.6 }}>
            <ApiHealthWidget />
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.65 }}>
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5" />
                  <span>Recent Uploads</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockRecentUploads.slice(0, 5).map((upload) => (
                    <div key={upload.id} className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{upload.user}</div>
                        <div className="text-xs text-muted-foreground">{upload.diagnosisCount} diagnoses</div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge
                          variant={
                            upload.status === "success"
                              ? "default"
                              : upload.status === "pending"
                                ? "secondary"
                                : "destructive"
                          }
                          className="text-xs"
                        >
                          {upload.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.7 }}>
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <AlertCircle className="h-5 w-5" />
                  <span>System Status</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">NAMASTE Last Ingest</span>
                    <Badge variant="outline">{status?.namasteLastIngest || "Loading..."}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">WHO Last Sync</span>
                    <Badge variant="outline">{status?.whoLastSync || "Loading..."}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}
