
import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Plus, ChevronDown, ChevronUp, Info, CheckCircle, AlertTriangle, HelpCircle } from "lucide-react"
import type { AutocompleteResult } from "@/lib/api"
import { useAppStore } from "@/store/useAppStore"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface ResultCardProps {
  result: AutocompleteResult
  isSelected?: boolean
  onSelect?: () => void
  className?: string
}

const confidenceConfig = {
  exact: {
    icon: CheckCircle,
    label: "Exact",
    color: "bg-success/15 text-success border-success/30",
    description: "Direct equivalent mapping",
  },
  related: {
    icon: AlertTriangle,
    label: "Related",
    color: "bg-accent/15 text-accent border-accent/30",
    description: "Closely related concept",
  },
  uncertain: {
    icon: HelpCircle,
    label: "Uncertain",
    color: "bg-destructive/15 text-destructive border-destructive/30",
    description: "Requires manual review",
  },
}

export default function ResultCard({ result, isSelected = false, onSelect, className }: ResultCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { addDiagnosis } = useAppStore()
  const { toast } = useToast()

  const handleAddToProblemList = () => {
    addDiagnosis({
      namaste: result.namaste,
      icd11: result.icd11,
    })

    toast({
      title: "Added to Problem List",
      description: `${result.namaste.display} has been added to your problem list`,
    })
  }

  const primaryIcd = result.icd11[0]
  const additionalIcds = result.icd11.slice(1)
  const confidenceInfo = confidenceConfig[primaryIcd.confidence]
  const ConfidenceIcon = confidenceInfo.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className={className}
    >
      <Card
        className={cn(
          "transition-all duration-200 hover:shadow-md cursor-pointer border-l-4",
          isSelected ? "ring-2 ring-primary border-l-primary" : "border-l-muted hover:border-l-primary/50",
        )}
        onClick={onSelect}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {/* NAMASTE Code */}
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs font-mono">
                  {result.namaste.code}
                </Badge>
                <span className="font-semibold text-base truncate">{result.namaste.display}</span>
              </div>

              {/* Primary ICD-11 Mapping */}
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs font-mono">
                  {primaryIcd.code}
                </Badge>
                <span className="text-sm text-muted-foreground truncate">{primaryIcd.display}</span>
                <Badge className={cn("text-xs border", confidenceInfo.color)}>
                  <ConfidenceIcon className="h-3 w-3 mr-1" />
                  {confidenceInfo.label}
                </Badge>
              </div>

              {/* Additional Mappings */}
              {additionalIcds.length > 0 && (
                <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <span>
                        {additionalIcds.length} more mapping{additionalIcds.length > 1 ? "s" : ""}
                      </span>
                      {isExpanded ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2">
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="space-y-2"
                        >
                          {additionalIcds.map((icd, index) => {
                            const addlConfidenceInfo = confidenceConfig[icd.confidence]
                            const AddlConfidenceIcon = addlConfidenceInfo.icon

                            return (
                              <div key={index} className="flex items-center gap-2 pl-4 border-l-2 border-muted">
                                <Badge variant="outline" className="text-xs font-mono">
                                  {icd.code}
                                </Badge>
                                <span className="text-sm text-muted-foreground truncate">{icd.display}</span>
                                <Badge className={cn("text-xs border", addlConfidenceInfo.color)}>
                                  <AddlConfidenceIcon className="h-3 w-3 mr-1" />
                                  {addlConfidenceInfo.label}
                                </Badge>
                              </div>
                            )
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CollapsibleContent>
                </Collapsible>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2">
              <Button
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  handleAddToProblemList()
                }}
                className="whitespace-nowrap"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add to Problems
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  setIsExpanded(!isExpanded)
                }}
                className="whitespace-nowrap"
              >
                <Info className="h-3 w-3 mr-1" />
                Details
              </Button>
            </div>
          </div>

          {/* Confidence Description */}
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-3 pt-3 border-t text-xs text-muted-foreground"
            >
              <div className="flex items-center gap-2">
                <ConfidenceIcon className="h-3 w-3" />
                <span>{confidenceInfo.description}</span>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

