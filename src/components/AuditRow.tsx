"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, ChevronUp, User, Clock, FileText, Activity, Shield } from "lucide-react"
import ReactJsonView from "react-json-view"
import type { ProvenanceLog } from "@/lib/api"
import { cn } from "@/lib/utils"

interface AuditRowProps {
  log: ProvenanceLog
  className?: string
}

const actionConfig = {
  encounter_upload: {
    icon: FileText,
    label: "Encounter Upload",
    color: "bg-info/15 text-info",
    description: "Patient encounter data uploaded",
  },
  mapping_approved: {
    icon: Shield,
    label: "Mapping Approved",
    color: "bg-success/15 text-success",
    description: "Terminology mapping approved by curator",
  },
  mapping_rejected: {
    icon: Activity,
    label: "Mapping Rejected",
    color: "bg-destructive/15 text-destructive",
    description: "Terminology mapping rejected",
  },
  data_access: {
    icon: User,
    label: "Data Access",
    color: "bg-secondary/15 text-secondary",
    description: "User accessed patient data",
  },
  system_sync: {
    icon: Activity,
    label: "System Sync",
    color: "bg-accent/15 text-accent",
    description: "System synchronization performed",
  },
}

export default function AuditRow({ log, className }: AuditRowProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const actionInfo = actionConfig[log.action as keyof typeof actionConfig] || {
    icon: Activity,
    label: log.action,
    color: "bg-gray-100 text-gray-800",
    description: "System action performed",
  }

  const ActionIcon = actionInfo.icon

  // Generate mock FHIR Provenance resource for display
  const provenanceResource = {
    resourceType: "Provenance",
    id: log.id,
    meta: {
      lastUpdated: log.timestamp,
      profile: ["http://hl7.org/fhir/StructureDefinition/Provenance"],
    },
    target: log.bundleId
      ? [
          {
            reference: `Bundle/${log.bundleId}`,
          },
        ]
      : undefined,
    occurredDateTime: log.timestamp,
    recorded: log.timestamp,
    activity: {
      coding: [
        {
          system: "http://terminology.hl7.org/CodeSystem/v3-DataOperation",
          code: log.action.toUpperCase(),
          display: actionInfo.label,
        },
      ],
    },
    agent: [
      {
        type: {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/provenance-participant-type",
              code: "author",
              display: "Author",
            },
          ],
        },
        who: {
          reference: `Practitioner/${log.user.replace(/\s+/g, "-").toLowerCase()}`,
          display: log.user,
        },
      },
    ],
    signature: [
      {
        type: [
          {
            system: "urn:iso-astm:E1762-95:2013",
            code: "1.2.840.10065.1.12.1.1",
            display: "Author's Signature",
          },
        ],
        when: log.timestamp,
        who: {
          reference: `Practitioner/${log.user.replace(/\s+/g, "-").toLowerCase()}`,
          display: log.user,
        },
        data: btoa(`${log.id}-${log.timestamp}-${log.user}`),
      },
    ],
    ...log.details,
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={className}
    >
      <Card className="transition-all duration-200 hover:shadow-sm">
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <CardContent className="p-4 cursor-pointer hover:bg-muted/30 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <ActionIcon className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <Badge className={cn("text-xs", actionInfo.color)}>{actionInfo.label}</Badge>
                      {log.bundleId && (
                        <Badge variant="outline" className="text-xs font-mono">
                          {log.bundleId}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <User className="h-3 w-3" />
                        <span>{log.user}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-muted-foreground">{Object.keys(log.details).length} details</span>
                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </div>
              </div>
            </CardContent>
          </CollapsibleTrigger>

          <CollapsibleContent>
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="border-t"
                >
                  <div className="p-4 space-y-4">
                    {/* Action Description */}
                    <div className="text-sm text-muted-foreground">{actionInfo.description}</div>

                    {/* Details Summary */}
                    {Object.keys(log.details).length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium">Action Details</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {Object.entries(log.details).map(([key, value]) => (
                            <div key={key} className="p-2 bg-muted/50 rounded text-sm">
                              <div className="font-medium capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</div>
                              <div className="text-muted-foreground">
                                {typeof value === "object" ? JSON.stringify(value) : String(value)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* FHIR Provenance Resource */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium">FHIR Provenance Resource</h4>
                      <div className="border rounded-lg overflow-hidden">
                        <ReactJsonView
                          src={provenanceResource}
                          theme="rjv-default"
                          name="provenance"
                          collapsed={2}
                          displayDataTypes={false}
                          displayObjectSize={false}
                          enableClipboard={false}
                          style={{
                            padding: "12px",
                            fontSize: "11px",
                            fontFamily: "ui-monospace, SFMono-Regular, monospace",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </motion.div>
  )
}
