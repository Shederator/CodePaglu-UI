import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Check, X, Edit3, User, Clock, AlertTriangle, CheckCircle, HelpCircle } from "lucide-react"
import type { PendingMapping } from "@/lib/api"
import { approvePendingMapping, rejectPendingMapping } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface PendingItemProps {
  item: PendingMapping
  onApprove: (id: string) => void
  onReject: (id: string) => void
  className?: string
}

const confidenceConfig = {
  exact: { icon: CheckCircle, color: "text-success", bg: "bg-success/15" },
  related: { icon: AlertTriangle, color: "text-accent", bg: "bg-accent/15" },
  uncertain: { icon: HelpCircle, color: "text-destructive", bg: "bg-destructive/15" },
}

export default function PendingItem({ item, onApprove, onReject, className }: PendingItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [editNotes, setEditNotes] = useState("")
  const [selectedMapping, setSelectedMapping] = useState(item.candidateIcd[0]?.code || "")
  const [isProcessing, setIsProcessing] = useState(false)
  const { toast } = useToast()

  const handleApprove = async () => {
    setIsProcessing(true)
    try {
      await approvePendingMapping(item.id)
      onApprove(item.id)
      toast({
        title: "Mapping Approved",
        description: `${item.namaste.display} mapping has been approved`,
      })
    } catch (error) {
      toast({
        title: "Approval Failed",
        description: "Failed to approve mapping. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleReject = async () => {
    setIsProcessing(true)
    try {
      await rejectPendingMapping(item.id)
      onReject(item.id)
      setShowRejectDialog(false)
      toast({
        title: "Mapping Rejected",
        description: `${item.namaste.display} mapping has been rejected`,
      })
    } catch (error) {
      toast({
        title: "Rejection Failed",
        description: "Failed to reject mapping. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleEdit = () => {
    setIsEditing(true)
    setEditNotes("")
  }

  const handleSaveEdit = () => {
    // In a real app, this would save the edited mapping
    setIsEditing(false)
    toast({
      title: "Mapping Updated",
      description: "Mapping has been updated and marked for manual review",
    })
  }

  const primaryCandidate = item.candidateIcd[0]
  const confidenceInfo = primaryCandidate ? confidenceConfig[primaryCandidate.confidence] : null
  // const ConfidenceIcon = confidenceInfo?.icon

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ duration: 0.3 }}
        className={className}
      >
        <Card className={cn("transition-all duration-200", isEditing && "ring-2 ring-primary")}>
          <CardContent className="p-4">
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-xs font-mono">
                      {item.namaste.code}
                    </Badge>
                    <span className="font-semibold text-base">{item.namaste.display}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="h-3 w-3" />
                    <span>Submitted by {item.submittedBy}</span>
                    <Clock className="h-3 w-3 ml-2" />
                    <span>{new Date(item.submittedAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={cn("text-xs", confidenceInfo && `${confidenceInfo.bg} ${confidenceInfo.color}`)}
                >
                  {item.confidence}
                </Badge>
              </div>

              {/* Candidate Mappings */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium">Candidate ICD-11 Mappings</h4>
                {isEditing ? (
                  <div className="space-y-3">
                    <Select value={selectedMapping} onValueChange={setSelectedMapping}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select preferred mapping" />
                      </SelectTrigger>
                      <SelectContent>
                        {item.candidateIcd.map((candidate, index) => (
                          <SelectItem key={index} value={candidate.code}>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-xs">{candidate.code}</span>
                              <span>{candidate.display}</span>
                              <Badge variant="outline" className="text-xs">
                                {candidate.confidence}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Textarea
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Add curator notes..."
                      className="min-h-[60px] text-sm"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {item.candidateIcd.map((candidate, index) => {
                      const candidateConfidenceInfo = confidenceConfig[candidate.confidence]
                      const CandidateIcon = candidateConfidenceInfo.icon

                      return (
                        <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Badge variant="outline" className="text-xs font-mono">
                              {candidate.code}
                            </Badge>
                            <span className="text-sm truncate">{candidate.display}</span>
                          </div>
                          <div
                            className={cn(
                              "flex items-center gap-1 px-2 py-1 rounded-full text-xs",
                              candidateConfidenceInfo.bg,
                            )}
                          >
                            <CandidateIcon className={cn("h-3 w-3", candidateConfidenceInfo.color)} />
                            <span className={candidateConfidenceInfo.color}>{candidate.confidence}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-2 border-t">
                {isEditing ? (
                  <div className="flex items-center space-x-2">
                    <Button size="sm" onClick={handleSaveEdit}>
                      <Check className="h-3 w-3 mr-1" />
                      Save Changes
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                      <X className="h-3 w-3 mr-1" />
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      onClick={handleApprove}
                      disabled={isProcessing}
                      className="bg-success text-success-foreground hover:bg-success/90"
                    >
                      <Check className="h-3 w-3 mr-1" />
                      Approve
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleEdit} disabled={isProcessing}>
                      <Edit3 className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowRejectDialog(true)}
                      disabled={isProcessing}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <X className="h-3 w-3 mr-1" />
                      Reject
                    </Button>
                  </div>
                )}

                <div className="text-xs text-muted-foreground">
                  Pending {Math.ceil((Date.now() - new Date(item.submittedAt).getTime()) / (1000 * 60 * 60 * 24))} days
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Reject Confirmation Dialog */}
      <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Mapping</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to reject this mapping for "{item.namaste.display}"? This action will remove it from
              the pending queue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReject}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Reject Mapping
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
