import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts"
import { Database, GitBranch, Clock, Upload, RefreshCw, Send as Sync, FileText, AlertCircle, MoreHorizontal, CheckCircle, XCircle } from "lucide-react"
import ApiHealthWidget from "@/components/ApiHealthWidget"
import AnimatedKPI from "@/components/AnimatedKPI"
import GraphCard from "@/components/GraphCard"
import { getAdminStatus, triggerWhoSync, triggerDataIngest, getRecentUploads, getMorbidityTrends, getMappingQualityTrend, type RecentUpload, type ChartDataPoint, type MappingQualityData } from "@/lib/api"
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
  const [recentUploads, setRecentUploads] = useState<RecentUpload[]>([])
  const [morbidityTrends, setMorbidityTrends] = useState<ChartDataPoint[]>([])
  const [mappingQualityTrend, setMappingQualityTrend] = useState<MappingQualityData[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState({ who: false, namaste: false })
  const { toast } = useToast()

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      // Load all dashboard data in parallel
      const [adminStatus, uploads, trends, qualityTrend] = await Promise.allSettled([
        getAdminStatus(),
        getRecentUploads(10),
        getMorbidityTrends(15),
        getMappingQualityTrend(15)
      ])
      
      if (adminStatus.status === 'fulfilled') {
        setStatus(adminStatus.value)
      }
      
      if (uploads.status === 'fulfilled') {
        setRecentUploads(uploads.value)
      }
      
      if (trends.status === 'fulfilled') {
        setMorbidityTrends(trends.value)
      }
      
      if (qualityTrend.status === 'fulfilled') {
        setMappingQualityTrend(qualityTrend.value)
      }
      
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

  const handleDataIngest = async () => {
    // Create a file input element
    const fileInput = document.createElement('input')
    fileInput.type = 'file'
    fileInput.accept = '.csv'
    fileInput.style.display = 'none'
    
    fileInput.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      
      if (!file.name.toLowerCase().endsWith('.csv')) {
        toast({
          title: "Invalid File Type",
          description: "Please select a CSV file",
          variant: "destructive",
        })
        return
      }
      
      setSyncing((prev) => ({ ...prev, namaste: true }))
      try {
        await triggerDataIngest(file)
        toast({
          title: "Data Ingest Started",
          description: `Successfully ingested ${file.name}`,
        })
        // Refresh data after ingest
        setTimeout(loadDashboardData, 1500)
      } catch (error) {
        toast({
          title: "Ingest Failed",
          description: "Failed to ingest data file",
          variant: "destructive",
        })
      } finally {
        setSyncing((prev) => ({ ...prev, namaste: false }))
      }
    }
    
    // Trigger file selection
    document.body.appendChild(fileInput)
    fileInput.click()
    document.body.removeChild(fileInput)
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

  const VISIBLE_UPLOADS = 5

  const getInitials = (fullName: string) => {
    return fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]!.toUpperCase())
      .join("")
  }

  const formatDiagnosisCount = (count: number) => `${count} ${count === 1 ? "diagnosis" : "diagnoses"}`

  const getStatusMeta = (status: string) => {
    switch (status) {
      case "success":
        return { label: "Success", color: "text-emerald-600", bg: "bg-emerald-100 dark:bg-emerald-950/40", icon: CheckCircle }
      case "pending":
        return { label: "Pending", color: "text-amber-600", bg: "bg-amber-100 dark:bg-amber-950/40", icon: Clock }
      case "error":
      default:
        return { label: "Error", color: "text-red-600", bg: "bg-red-100 dark:bg-red-950/40", icon: XCircle }
    }
  }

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
              onClick={handleDataIngest}
              disabled={syncing.namaste}
              className="flex items-center space-x-2 bg-transparent"
            >
              <RefreshCw className={`h-4 w-4 ${syncing.namaste ? "animate-spin" : ""}`} />
              <span>Ingest Data</span>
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
                <LineChart data={morbidityTrends}>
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
                <AreaChart data={mappingQualityTrend} stackOffset="expand">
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.6 }}>
            <ApiHealthWidget className="h-full" />
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.65 }}>
            <Card className="hover:shadow-lg transition-shadow h-full flex flex-col overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5" />
                  <span>Recent Uploads</span>
                </CardTitle>
                {recentUploads.length > VISIBLE_UPLOADS && (
                  <CardAction>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="bg-transparent">
                          More
                          <Badge variant="secondary" className="ml-2">
                            {recentUploads.length - VISIBLE_UPLOADS}
                          </Badge>
                          <MoreHorizontal className="ml-1 h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-80">
                        {recentUploads.slice(VISIBLE_UPLOADS).map((upload) => {
                          const meta = getStatusMeta(upload.status)
                          const Icon = meta.icon
                          return (
                            <DropdownMenuItem key={upload.id} className="justify-between">
                              <div className="flex items-center gap-3 min-w-0">
                                <Avatar className="size-7">
                                  <AvatarFallback>{getInitials(upload.user)}</AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <div className="text-sm font-medium truncate max-w-[10rem]">{upload.user}</div>
                                  <div className="text-xs text-muted-foreground truncate">{formatDiagnosisCount(upload.diagnosisCount)}</div>
                                </div>
                              </div>
                              <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${meta.bg} ${meta.color}`}>
                                <Icon className="h-3.5 w-3.5" />
                                {meta.label}
                              </span>
                            </DropdownMenuItem>
                          )
                        })}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </CardAction>
                )}
              </CardHeader>
              <CardContent className="flex-1 overflow-hidden">
                <div className="h-full overflow-y-auto pr-1">
                  <ul className="divide-y divide-border">
                    {recentUploads.slice(0, VISIBLE_UPLOADS).map((upload) => {
                      const meta = getStatusMeta(upload.status)
                      const Icon = meta.icon
                      return (
                        <li key={upload.id} className="flex items-center justify-between py-3 hover:bg-accent/40 rounded-md px-2 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar>
                              <AvatarFallback>{getInitials(upload.user)}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="text-sm font-medium truncate">{upload.user}</div>
                              <div className="text-xs text-muted-foreground truncate">{formatDiagnosisCount(upload.diagnosisCount)}</div>
                            </div>
                          </div>
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.bg} ${meta.color}`}>
                            <Icon className="h-4 w-4" />
                            {meta.label}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.7 }}>
            <Card className="hover:shadow-lg transition-shadow h-full">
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
