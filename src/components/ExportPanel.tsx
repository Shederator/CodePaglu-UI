"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Download, Copy, FileText, Code, CheckCircle } from "lucide-react"
import ReactJsonView from "react-json-view"
import { useAppStore } from "@/store/useAppStore"
import { useToast } from "@/hooks/use-toast"

interface ExportPanelProps {
  className?: string
}

export default function ExportPanel({ className }: ExportPanelProps) {
  const { selectedDiagnoses, user } = useAppStore()
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)

  const generateFHIRBundle = () => {
    const bundle = {
      resourceType: "Bundle",
      id: `bundle-${Date.now()}`,
      meta: {
        lastUpdated: new Date().toISOString(),
        profile: ["http://hl7.org/fhir/StructureDefinition/Bundle"],
      },
      identifier: {
        system: "urn:ietf:rfc:3986",
        value: `urn:uuid:${crypto.randomUUID()}`,
      },
      type: "collection",
      timestamp: new Date().toISOString(),
      entry: selectedDiagnoses.map((diagnosis, index) => ({
        fullUrl: `urn:uuid:${crypto.randomUUID()}`,
        resource: {
          resourceType: "Condition",
          id: `condition-${index + 1}`,
          meta: {
            profile: ["http://hl7.org/fhir/StructureDefinition/Condition"],
          },
          clinicalStatus: {
            coding: [
              {
                system: "http://terminology.hl7.org/CodeSystem/condition-clinical",
                code: "active",
                display: "Active",
              },
            ],
          },
          verificationStatus: {
            coding: [
              {
                system: "http://terminology.hl7.org/CodeSystem/condition-ver-status",
                code: "confirmed",
                display: "Confirmed",
              },
            ],
          },
          category: [
            {
              coding: [
                {
                  system: "http://terminology.hl7.org/CodeSystem/condition-category",
                  code: "problem-list-item",
                  display: "Problem List Item",
                },
              ],
            },
          ],
          severity: diagnosis.severity
            ? {
                coding: [
                  {
                    system: "http://snomed.info/sct",
                    code: getSeverityCode(diagnosis.severity),
                    display: diagnosis.severity.charAt(0).toUpperCase() + diagnosis.severity.slice(1),
                  },
                ],
              }
            : undefined,
          code: {
            coding: [
              // NAMASTE coding
              {
                system: "http://namaste.terminology.org",
                code: diagnosis.namaste.code,
                display: diagnosis.namaste.display,
              },
              // ICD-11 coding(s)
              ...diagnosis.icd11.map((icd) => ({
                system: "http://id.who.int/icd/release/11/mms",
                code: icd.code,
                display: icd.display,
                extension: [
                  {
                    url: "http://hl7.org/fhir/StructureDefinition/data-absent-reason",
                    valueCode: icd.confidence,
                  },
                ],
              })),
            ],
            text: diagnosis.namaste.display,
          },
          subject: {
            reference: `Patient/${user.abhaId}`,
            display: user.name,
          },
          recordedDate: diagnosis.addedAt,
          recorder: {
            reference: `Practitioner/${user.id}`,
            display: user.name,
          },
          note: diagnosis.notes
            ? [
                {
                  text: diagnosis.notes,
                  time: new Date().toISOString(),
                  authorReference: {
                    reference: `Practitioner/${user.id}`,
                    display: user.name,
                  },
                },
              ]
            : undefined,
        },
      })),
    }

    return bundle
  }

  const getSeverityCode = (severity: string) => {
    const codes = {
      mild: "255604002",
      moderate: "6736007",
      severe: "24484000",
      critical: "442452003",
    }
    return codes[severity as keyof typeof codes] || "255604002"
  }

  const handleCopyToClipboard = async () => {
    try {
      const bundle = generateFHIRBundle()
      await navigator.clipboard.writeText(JSON.stringify(bundle, null, 2))
      setCopied(true)
      toast({
        title: "Copied to Clipboard",
        description: "FHIR Bundle has been copied to your clipboard",
      })
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      })
    }
  }

  const handleDownload = () => {
    const bundle = generateFHIRBundle()
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `fhir-bundle-${new Date().toISOString().split("T")[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast({
      title: "Download Started",
      description: "FHIR Bundle is being downloaded",
    })
  }

  const bundle = generateFHIRBundle()

  if (selectedDiagnoses.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Export FHIR Bundle</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <Code className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Data to Export</h3>
            <p className="text-muted-foreground">Add problems to your list to generate a FHIR Bundle</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Export FHIR Bundle</span>
            <Badge variant="secondary">{selectedDiagnoses.length} conditions</Badge>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={handleCopyToClipboard} disabled={copied}>
              {copied ? <CheckCircle className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
              {copied ? "Copied!" : "Copy"}
            </Button>
            <Button size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="preview" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="preview">Preview</TabsTrigger>
            <TabsTrigger value="raw">Raw JSON</TabsTrigger>
          </TabsList>

          <TabsContent value="preview" className="mt-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
              <div className="space-y-4">
                {/* Bundle Info */}
                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-2">Bundle Information</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Type:</span>
                      <span className="ml-2 font-mono">collection</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Entries:</span>
                      <span className="ml-2 font-mono">{bundle.entry.length}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Generated:</span>
                      <span className="ml-2 font-mono">{new Date(bundle.timestamp).toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Patient:</span>
                      <span className="ml-2">{user.name}</span>
                    </div>
                  </div>
                </div>

                {/* Conditions Preview */}
                <div className="space-y-3">
                  <h4 className="font-medium">Conditions</h4>
                  {selectedDiagnoses.map((diagnosis, index) => (
                    <div key={diagnosis.id} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{diagnosis.namaste.display}</span>
                        <Badge variant="outline" className="text-xs">
                          Condition {index + 1}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div>
                          <span className="font-medium">NAMASTE:</span> {diagnosis.namaste.code}
                        </div>
                        <div>
                          <span className="font-medium">ICD-11:</span>{" "}
                          {diagnosis.icd11.map((icd) => icd.code).join(", ")}
                        </div>
                        {diagnosis.severity && (
                          <div>
                            <span className="font-medium">Severity:</span> {diagnosis.severity}
                          </div>
                        )}
                        {diagnosis.notes && (
                          <div>
                            <span className="font-medium">Notes:</span> {diagnosis.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </TabsContent>

          <TabsContent value="raw" className="mt-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
              <div className="border rounded-lg overflow-hidden">
                <ReactJsonView
                  src={bundle}
                  theme="rjv-default"
                  name="fhirBundle"
                  collapsed={2}
                  displayDataTypes={false}
                  displayObjectSize={false}
                  enableClipboard={false}
                  style={{
                    padding: "16px",
                    fontSize: "12px",
                    fontFamily: "ui-monospace, SFMono-Regular, monospace",
                  }}
                />
              </div>
            </motion.div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
