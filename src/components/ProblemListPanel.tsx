"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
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
import {
  Edit3,
  Trash2,
  GripVertical,
  Check,
  X,
  MoreVertical,
  ChevronUp,
  ChevronDown,
  FileText,
  CheckCircle,
  AlertTriangle,
  HelpCircle,
} from "lucide-react"
import type { DiagnosisMapping } from "@/store/useAppStore"
import { useAppStore } from "@/store/useAppStore"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface ProblemListPanelProps {
  className?: string
}

const severityOptions = [
  { value: "mild", label: "Mild" },
  { value: "moderate", label: "Moderate" },
  { value: "severe", label: "Severe" },
  { value: "critical", label: "Critical" },
]

const confidenceConfig = {
  exact: { icon: CheckCircle, color: "text-success", bg: "bg-success/15" },
  related: { icon: AlertTriangle, color: "text-accent", bg: "bg-accent/15" },
  uncertain: { icon: HelpCircle, color: "text-destructive", bg: "bg-destructive/15" },
}

export default function ProblemListPanel({ className }: ProblemListPanelProps) {
  const { selectedDiagnoses, updateDiagnosis, removeDiagnosis, reorderDiagnoses, clearDiagnoses } = useAppStore()
  const { toast } = useToast()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<{
    severity: string
    notes: string
  }>({ severity: "", notes: "" })

  const handleStartEdit = (diagnosis: DiagnosisMapping) => {
    setEditingId(diagnosis.id)
    setEditForm({
      severity: diagnosis.severity || "",
      notes: diagnosis.notes || "",
    })
  }

  const handleSaveEdit = () => {
    if (editingId) {
      updateDiagnosis(editingId, {
        severity: editForm.severity || undefined,
        notes: editForm.notes || undefined,
      })
      setEditingId(null)
      toast({
        title: "Problem Updated",
        description: "Problem details have been saved",
      })
    }
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditForm({ severity: "", notes: "" })
  }

  const handleDelete = (id: string) => {
    removeDiagnosis(id)
    setDeleteId(null)
    toast({
      title: "Problem Removed",
      description: "Problem has been removed from the list",
    })
  }

  const handleMoveUp = (index: number) => {
    if (index > 0) {
      reorderDiagnoses(index, index - 1)
    }
  }

  const handleMoveDown = (index: number) => {
    if (index < selectedDiagnoses.length - 1) {
      reorderDiagnoses(index, index + 1)
    }
  }

  const handleClearAll = () => {
    clearDiagnoses()
    toast({
      title: "Problem List Cleared",
      description: "All problems have been removed",
    })
  }

  if (selectedDiagnoses.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Problem List</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Problems Added</h3>
            <p className="text-muted-foreground">Search for NAMASTE terms and add them to build your problem list</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>Problem List</span>
              <Badge variant="secondary">{selectedDiagnoses.length}</Badge>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={handleClearAll}>
                Clear All
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <AnimatePresence>
              {selectedDiagnoses.map((diagnosis, index) => {
                const isEditing = editingId === diagnosis.id
                const primaryIcd = diagnosis.icd11[0]
                const confidenceInfo = confidenceConfig[primaryIcd.confidence]
                const ConfidenceIcon = confidenceInfo.icon

                return (
                  <motion.div
                    key={diagnosis.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className={cn(
                      "border rounded-lg p-4 bg-card transition-all duration-200",
                      isEditing && "ring-2 ring-primary",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {/* Drag Handle */}
                      <div className="flex flex-col items-center space-y-1 pt-1">
                        <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                        <div className="flex flex-col space-y-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleMoveUp(index)}
                            disabled={index === 0}
                            className="h-6 w-6 p-0"
                          >
                            <ChevronUp className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleMoveDown(index)}
                            disabled={index === selectedDiagnoses.length - 1}
                            className="h-6 w-6 p-0"
                          >
                            <ChevronDown className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {/* NAMASTE & ICD-11 */}
                        <div className="mb-3">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs font-mono">
                              {diagnosis.namaste.code}
                            </Badge>
                            <span className="font-semibold">{diagnosis.namaste.display}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs font-mono">
                              {primaryIcd.code}
                            </Badge>
                            <span className="text-sm text-muted-foreground">{primaryIcd.display}</span>
                            <div
                              className={cn(
                                "flex items-center gap-1 px-2 py-1 rounded-full text-xs",
                                confidenceInfo.bg,
                              )}
                            >
                              <ConfidenceIcon className={cn("h-3 w-3", confidenceInfo.color)} />
                              <span className={confidenceInfo.color}>{primaryIcd.confidence}</span>
                            </div>
                          </div>
                          {diagnosis.icd11.length > 1 && (
                            <div className="text-xs text-muted-foreground mt-1">
                              +{diagnosis.icd11.length - 1} additional mapping{diagnosis.icd11.length > 2 ? "s" : ""}
                            </div>
                          )}
                        </div>

                        {/* Editable Fields */}
                        {isEditing ? (
                          <div className="space-y-3">
                            <div>
                              <label className="text-sm font-medium mb-1 block">Severity</label>
                              <Select
                                value={editForm.severity}
                                onValueChange={(value) => setEditForm({ ...editForm, severity: value })}
                              >
                                <SelectTrigger className="h-8">
                                  <SelectValue placeholder="Select severity" />
                                </SelectTrigger>
                                <SelectContent>
                                  {severityOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <label className="text-sm font-medium mb-1 block">Notes</label>
                              <Textarea
                                value={editForm.notes}
                                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                                placeholder="Add clinical notes..."
                                className="min-h-[60px] text-sm"
                              />
                            </div>
                            <div className="flex items-center space-x-2">
                              <Button size="sm" onClick={handleSaveEdit}>
                                <Check className="h-3 w-3 mr-1" />
                                Save
                              </Button>
                              <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                                <X className="h-3 w-3 mr-1" />
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {diagnosis.severity && (
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">Severity:</span>
                                <Badge variant="secondary" className="text-xs">
                                  {diagnosis.severity}
                                </Badge>
                              </div>
                            )}
                            {diagnosis.notes && (
                              <div>
                                <span className="text-sm font-medium">Notes:</span>
                                <p className="text-sm text-muted-foreground mt-1">{diagnosis.notes}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      {!isEditing && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleStartEdit(diagnosis)}>
                              <Edit3 className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeleteId(diagnosis.id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Problem</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this problem from the list? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && handleDelete(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
