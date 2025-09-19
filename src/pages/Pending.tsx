
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Clock, Filter, RefreshCw, CheckCircle, AlertTriangle, HelpCircle } from "lucide-react"
import PendingItem from "@/components/PendingItem"
import { getPendingMappings, type PendingMapping } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

type ConfidenceFilter = "all" | "exact" | "related" | "uncertain"
type SortOption = "newest" | "oldest" | "confidence"

export default function Pending() {
  const [pendingItems, setPendingItems] = useState<PendingMapping[]>([])
  const [filteredItems, setFilteredItems] = useState<PendingMapping[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [confidenceFilter, setConfidenceFilter] = useState<ConfidenceFilter>("all")
  const [sortBy, setSortBy] = useState<SortOption>("newest")
  const { toast } = useToast()

  useEffect(() => {
    loadPendingMappings()
  }, [])

  useEffect(() => {
    filterAndSortItems()
  }, [pendingItems, confidenceFilter, sortBy])

  const loadPendingMappings = async () => {
    try {
      const mappings = await getPendingMappings()
      setPendingItems(mappings)
    } catch (error) {
      toast({
        title: "Error Loading Pending Items",
        description: "Failed to load pending mappings",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const filterAndSortItems = () => {
    let filtered = [...pendingItems]

    // Apply confidence filter
    if (confidenceFilter !== "all") {
      filtered = filtered.filter((item) => item.confidence === confidenceFilter)
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        case "oldest":
          return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
        case "confidence":
          const confidenceOrder = { exact: 0, related: 1, uncertain: 2 }
          return (
            confidenceOrder[a.confidence as keyof typeof confidenceOrder] -
            confidenceOrder[b.confidence as keyof typeof confidenceOrder]
          )
        default:
          return 0
      }
    })

    setFilteredItems(filtered)
  }

  const handleApprove = (id: string) => {
    setPendingItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleReject = (id: string) => {
    setPendingItems((prev) => prev.filter((item) => item.id !== id))
  }

  const getConfidenceStats = () => {
    const stats = pendingItems.reduce(
      (acc, item) => {
        acc[item.confidence as keyof typeof acc]++
        return acc
      },
      { exact: 0, related: 0, uncertain: 0 },
    )
    return stats
  }

  const stats = getConfidenceStats()

  return (
    <div className="container mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Pending Mappings</h1>
            <p className="text-muted-foreground">Review and approve terminology mappings awaiting curator action</p>
          </div>

          <div className="flex items-center space-x-2 mt-4 md:mt-0">
            <Button variant="outline" onClick={loadPendingMappings} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Pending</p>
                    <p className="text-2xl font-bold">{pendingItems.length}</p>
                  </div>
                  <Clock className="h-8 w-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Exact Matches</p>
                    <p className="text-2xl font-bold text-green-600">{stats.exact}</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Related</p>
                    <p className="text-2xl font-bold text-yellow-600">{stats.related}</p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-yellow-600" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Uncertain</p>
                    <p className="text-2xl font-bold text-red-600">{stats.uncertain}</p>
                  </div>
                  <HelpCircle className="h-8 w-8 text-red-600" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 mb-6"
        >
          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filters:</span>
          </div>

          <Select value={confidenceFilter} onValueChange={(value: ConfidenceFilter) => setConfidenceFilter(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Confidence</SelectItem>
              <SelectItem value="exact">Exact Only</SelectItem>
              <SelectItem value="related">Related Only</SelectItem>
              <SelectItem value="uncertain">Uncertain Only</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="confidence">By Confidence</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <span>
              Showing {filteredItems.length} of {pendingItems.length} items
            </span>
          </div>
        </motion.div>

        {/* Pending Items List */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="animate-pulse space-y-3">
                      <div className="h-4 bg-muted rounded w-1/3"></div>
                      <div className="h-3 bg-muted rounded w-1/2"></div>
                      <div className="h-8 bg-muted rounded"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Pending Mappings</h3>
                <p className="text-muted-foreground">
                  {pendingItems.length === 0 ? "All mappings have been reviewed" : "No items match the current filters"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <AnimatePresence>
                {filteredItems.map((item) => (
                  <PendingItem key={item.id} item={item} onApprove={handleApprove} onReject={handleReject} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  )
}

