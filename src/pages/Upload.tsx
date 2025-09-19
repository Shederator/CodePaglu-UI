import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Link } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { UploadIcon, FileText, CheckCircle, AlertCircle, Clock, ArrowRight, Sparkles, Shield, User } from "lucide-react"
import ConsentModal from "@/components/ConsentModal"
import { useAppStore } from "@/store/useAppStore"
import { uploadEncounter } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

type UploadState = "idle" | "consent" | "uploading" | "success" | "error"

export default function Upload() {
  const { selectedDiagnoses, user, addUpload } = useAppStore()
  const { toast } = useToast()
  const [uploadState, setUploadState] = useState<UploadState>("idle")
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadResult, setUploadResult] = useState<{
    bundleId?: string
    provenanceId?: string
    message?: string
  }>({})

  const handleStartUpload = () => {
    if (selectedDiagnoses.length === 0) {
      toast({
        title: "No Problems to Upload",
        description: "Please add problems to your list before uploading",
        variant: "destructive",
      })
      return
    }
    setUploadState("consent")
  }

  const handleConsent = async () => {
    setUploadState("uploading")
    setUploadProgress(0)

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return prev
        }
        return prev + Math.random() * 15
      })
    }, 200)

    try {
      const result = await uploadEncounter({
        patient: {
          id: user.abhaId,
          name: user.name,
        },
        diagnoses: selectedDiagnoses,
        timestamp: new Date().toISOString(),
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (result.status === "success") {
        setUploadResult({
          bundleId: result.bundleId,
          provenanceId: result.provenanceId,
        })
        setUploadState("success")

        // Add to recent uploads
        addUpload({
          id: result.bundleId || `upload-${Date.now()}`,
          timestamp: new Date().toISOString(),
          status: "success",
        })

        // Confetti animation
        setTimeout(() => {
          // In a real app, you might use a confetti library here
          toast({
            title: "Upload Successful! 🎉",
            description: "Encounter data has been successfully uploaded",
            variant: "success",
          })
        }, 500)
      } else {
        throw new Error(result.message || "Upload failed")
      }
    } catch (error) {
      clearInterval(progressInterval)
      setUploadResult({
        message: error instanceof Error ? error.message : "Upload failed",
      })
      setUploadState("error")
      toast({
        title: "Upload Failed",
        description: "Failed to upload encounter data. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleReset = () => {
    setUploadState("idle")
    setUploadProgress(0)
    setUploadResult({})
  }

  const getStatusIcon = () => {
    switch (uploadState) {
      case "success":
        return CheckCircle
      case "error":
        return AlertCircle
      case "uploading":
        return Clock
      default:
        return UploadIcon
    }
  }

  const StatusIcon = getStatusIcon()

  return (
    <div className="container mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        {/* Header */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Upload Encounter</h1>
            <p className="text-muted-foreground text-balance">
              Upload your dual-coded problem list as a FHIR encounter with full audit trail
            </p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Upload Card */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <StatusIcon
                      className={`h-5 w-5 ${
                        uploadState === "success"
                          ? "text-success"
                          : uploadState === "error"
                            ? "text-destructive"
                            : uploadState === "uploading"
                              ? "text-info"
                              : "text-muted-foreground"
                      }`}
                    />
                    <span>Encounter Upload</span>
                    {selectedDiagnoses.length > 0 && (
                      <Badge variant="secondary">{selectedDiagnoses.length} problems</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <AnimatePresence mode="wait">
                    {uploadState === "idle" && (
                      <motion.div
                        key="idle"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-6"
                      >
                        {selectedDiagnoses.length === 0 ? (
                          <div className="text-center py-12">
                            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-lg font-medium mb-2">No Problems to Upload</h3>
                            <p className="text-muted-foreground mb-6">
                              Add problems to your list before uploading an encounter
                            </p>
                            <Link to="/search">
                              <Button>
                                <FileText className="h-4 w-4 mr-2" />
                                Add Problems
                              </Button>
                            </Link>
                          </div>
                        ) : (
                          <>
                            {/* Upload Summary */}
                            <div className="space-y-4">
                              <h3 className="font-semibold">Ready to Upload</h3>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="p-4 bg-muted/50 rounded-lg text-center">
                                  <div className="text-2xl font-bold text-primary">{selectedDiagnoses.length}</div>
                                  <div className="text-sm text-muted-foreground">Problems</div>
                                </div>
                                <div className="p-4 bg-muted/50 rounded-lg text-center">
                                  <div className="text-2xl font-bold text-primary">
                                    {selectedDiagnoses.reduce((acc, d) => acc + d.icd11.length, 0)}
                                  </div>
                                  <div className="text-sm text-muted-foreground">ICD-11 Codes</div>
                                </div>
                                <div className="p-4 bg-muted/50 rounded-lg text-center">
                                  <div className="text-2xl font-bold text-primary">1</div>
                                  <div className="text-sm text-muted-foreground">FHIR Bundle</div>
                                </div>
                              </div>
                            </div>

                            {/* Problem List Preview */}
                            <div className="space-y-3">
                              <h4 className="font-medium">Problems to Upload</h4>
                              <div className="space-y-2 max-h-60 overflow-y-auto">
                                {selectedDiagnoses.map((diagnosis) => (
                                  <div
                                    key={diagnosis.id}
                                    className="flex items-center justify-between p-3 border rounded-lg"
                                  >
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center space-x-2 mb-1">
                                        <Badge variant="outline" className="text-xs">
                                          {diagnosis.namaste.code}
                                        </Badge>
                                        <span className="text-sm font-medium truncate">
                                          {diagnosis.namaste.display}
                                        </span>
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {diagnosis.icd11.map((icd) => icd.code).join(", ")}
                                      </div>
                                    </div>
                                    {diagnosis.severity && (
                                      <Badge variant="secondary" className="text-xs">
                                        {diagnosis.severity}
                                      </Badge>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>

                            <Button onClick={handleStartUpload} className="w-full" size="lg">
                              <UploadIcon className="h-4 w-4 mr-2" />
                              Start Upload Process
                            </Button>
                          </>
                        )}
                      </motion.div>
                    )}

                    {uploadState === "success" && (
                      <motion.div
                        key="success"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="text-center py-12"
                      >
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: 0.2, type: "spring", bounce: 0.5 }}
                        >
                          <div className="relative mb-6">
                            <CheckCircle className="h-16 w-16 text-success mx-auto" />
                            <motion.div
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ delay: 0.5 }}
                              className="absolute -top-2 -right-2"
                            >
                              <Sparkles className="h-6 w-6 text-accent" />
                            </motion.div>
                          </div>
                        </motion.div>

                        <h3 className="text-xl font-semibold mb-2 text-success">Upload Successful!</h3>
                        <p className="text-muted-foreground mb-6">
                          Your encounter data has been successfully uploaded and processed
                        </p>

                        <div className="space-y-4 mb-6">
                          {uploadResult.bundleId && (
                            <div className="p-3 bg-success/10 border border-success/30 rounded-lg">
                              <div className="text-sm">
                                <span className="font-medium">Bundle ID:</span>
                                <span className="ml-2 font-mono text-success">{uploadResult.bundleId}</span>
                              </div>
                            </div>
                          )}
                          {uploadResult.provenanceId && (
                            <div className="p-3 bg-info/10 border border-info/30 rounded-lg">
                              <div className="text-sm">
                                <span className="font-medium">Provenance ID:</span>
                                <span className="ml-2 font-mono text-info">{uploadResult.provenanceId}</span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                          <Link to="/audit">
                            <Button variant="outline">
                              View Audit Trail
                              <ArrowRight className="h-4 w-4 ml-2" />
                            </Button>
                          </Link>
                          <Button onClick={handleReset}>Upload Another</Button>
                        </div>
                      </motion.div>
                    )}

                    {uploadState === "error" && (
                      <motion.div
                        key="error"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="text-center py-12"
                      >
                        <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-6" />
                        <h3 className="text-xl font-semibold mb-2 text-destructive">Upload Failed</h3>
                        <p className="text-muted-foreground mb-6">
                          {uploadResult.message || "An error occurred during upload"}
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                          <Button onClick={handleReset} variant="outline">
                            Try Again
                          </Button>
                          <Link to="/dashboard">
                            <Button>Go to Dashboard</Button>
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Patient Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <User className="h-5 w-5" />
                    <span>Patient Info</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm text-muted-foreground">Name</div>
                      <div className="font-medium">{user.name}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">ABHA ID</div>
                      <div className="font-mono text-sm">{user.abhaId}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Role</div>
                      <Badge variant="outline" className="text-xs">
                        {user.role}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Security Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Shield className="h-5 w-5" />
                    <span>Security</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-success" />
                      <span>End-to-end encryption</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-success" />
                      <span>Audit trail logging</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-success" />
                      <span>FHIR R4 compliance</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-success" />
                      <span>Patient consent verified</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Upload Tips */}
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  Uploads are processed securely and create permanent audit records. Ensure all problem list data is
                  accurate before proceeding.
                </AlertDescription>
              </Alert>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Consent Modal */}
      <ConsentModal
        open={uploadState === "consent"}
        onOpenChange={(open) => !open && setUploadState("idle")}
        diagnoses={selectedDiagnoses}
        onConsent={handleConsent}
        isUploading={uploadState === "uploading"}
        uploadProgress={uploadProgress}
      />
    </div>
  )
}
