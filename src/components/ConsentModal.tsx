import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Shield, User, FileText, CheckCircle, AlertTriangle } from "lucide-react"
import type { DiagnosisMapping } from "@/store/useAppStore"
import { useAppStore } from "@/store/useAppStore"
import { cn } from "@/lib/utils"

interface ConsentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  diagnoses: DiagnosisMapping[]
  onConsent: () => void
  isUploading?: boolean
  uploadProgress?: number
}

const consentSteps = [
  {
    id: "data-review",
    title: "Data Review",
    description: "Review the data to be uploaded",
    icon: FileText,
  },
  {
    id: "patient-consent",
    title: "Patient Consent",
    description: "Confirm patient consent for data sharing",
    icon: User,
  },
  {
    id: "privacy-agreement",
    title: "Privacy Agreement",
    description: "Acknowledge privacy and security terms",
    icon: Shield,
  },
]

export default function ConsentModal({
  open,
  onOpenChange,
  diagnoses,
  onConsent,
  isUploading = false,
  uploadProgress = 0,
}: ConsentModalProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [consents, setConsents] = useState({
    dataReview: false,
    patientConsent: false,
    privacyAgreement: false,
  })
  const { user } = useAppStore()

  const handleConsentChange = (key: keyof typeof consents, checked: boolean) => {
    setConsents((prev) => ({ ...prev, [key]: checked }))
  }

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return consents.dataReview
      case 1:
        return consents.patientConsent
      case 2:
        return consents.privacyAgreement
      default:
        return false
    }
  }

  const allConsentsGiven = Object.values(consents).every(Boolean)

  const handleNext = () => {
    if (currentStep < consentSteps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else if (allConsentsGiven) {
      onConsent()
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const resetModal = () => {
    setCurrentStep(0)
    setConsents({
      dataReview: false,
      patientConsent: false,
      privacyAgreement: false,
    })
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !isUploading) {
      resetModal()
    }
    onOpenChange(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <span>Consent Required for Upload</span>
          </DialogTitle>
          <DialogDescription>Please review and provide consent before uploading encounter data</DialogDescription>
        </DialogHeader>

        {/* Progress Indicator */}
        <div className="flex items-center justify-between mb-6">
          {consentSteps.map((step, index) => {
            const StepIcon = step.icon
            const isActive = index === currentStep
            const isCompleted = index < currentStep || (index === currentStep && canProceed())

            return (
              <div key={step.id} className="flex items-center">
                <div
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all",
                    isCompleted
                      ? "bg-primary border-primary text-primary-foreground"
                      : isActive
                        ? "border-primary text-primary"
                        : "border-muted text-muted-foreground",
                  )}
                >
                  {isCompleted ? <CheckCircle className="h-4 w-4" /> : <StepIcon className="h-4 w-4" />}
                </div>
                {index < consentSteps.length - 1 && (
                  <div className={cn("w-12 h-0.5 mx-2 transition-all", isCompleted ? "bg-primary" : "bg-muted")} />
                )}
              </div>
            )
          })}
        </div>

        {/* Upload Progress */}
        {isUploading && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mb-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Uploading encounter data...</span>
                <span>{Math.round(uploadProgress)}%</span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
            </div>
          </motion.div>
        )}

        {/* Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {currentStep === 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Review Data to be Uploaded</h3>

                {/* Patient Information */}
                <Card>
                  <CardContent className="p-4">
                    <h4 className="font-medium mb-3 flex items-center space-x-2">
                      <User className="h-4 w-4" />
                      <span>Patient Information</span>
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Name:</span>
                        <span className="ml-2 font-medium">{user.name}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">ABHA ID:</span>
                        <span className="ml-2 font-mono">{user.abhaId}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Diagnoses Summary */}
                <Card>
                  <CardContent className="p-4">
                    <h4 className="font-medium mb-3 flex items-center space-x-2">
                      <FileText className="h-4 w-4" />
                      <span>Diagnoses ({diagnoses.length})</span>
                    </h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {diagnoses.map((diagnosis) => (
                        <div key={diagnosis.id} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <Badge variant="outline" className="text-xs">
                                {diagnosis.namaste.code}
                              </Badge>
                              <span className="text-sm font-medium truncate">{diagnosis.namaste.display}</span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {diagnosis.icd11.length} ICD-11 mapping{diagnosis.icd11.length > 1 ? "s" : ""}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="data-review"
                    checked={consents.dataReview}
                    onCheckedChange={(checked) => handleConsentChange("dataReview", checked as boolean)}
                  />
                  <label htmlFor="data-review" className="text-sm">
                    I have reviewed the data and confirm it is accurate
                  </label>
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Patient Consent</h3>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
                    <div className="space-y-2 text-sm">
                      <p className="font-medium">Patient Consent Declaration</p>
                      <p>By proceeding, you confirm that the patient has provided informed consent for:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Collection and processing of medical data</li>
                        <li>Dual-coding of traditional medicine diagnoses</li>
                        <li>Storage in secure healthcare systems</li>
                        <li>Use for treatment and care coordination</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="patient-consent"
                    checked={consents.patientConsent}
                    onCheckedChange={(checked) => handleConsentChange("patientConsent", checked as boolean)}
                  />
                  <label htmlFor="patient-consent" className="text-sm">
                    I confirm that valid patient consent has been obtained
                  </label>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Privacy & Security Agreement</h3>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Shield className="h-5 w-5 text-blue-500 mt-0.5" />
                    <div className="space-y-2 text-sm">
                      <p className="font-medium">Data Protection Commitment</p>
                      <p>Your data will be protected according to healthcare privacy standards:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>End-to-end encryption during transmission</li>
                        <li>Secure storage with access controls</li>
                        <li>Audit logging for all data access</li>
                        <li>Compliance with healthcare regulations</li>
                        <li>No sharing without explicit consent</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="privacy-agreement"
                    checked={consents.privacyAgreement}
                    onCheckedChange={(checked) => handleConsentChange("privacyAgreement", checked as boolean)}
                  />
                  <label htmlFor="privacy-agreement" className="text-sm">
                    I acknowledge and agree to the privacy and security terms
                  </label>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <DialogFooter className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {currentStep > 0 && (
              <Button variant="outline" onClick={handleBack} disabled={isUploading}>
                Back
              </Button>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isUploading}>
              Cancel
            </Button>

            {currentStep < consentSteps.length - 1 ? (
              <Button onClick={handleNext} disabled={!canProceed() || isUploading}>
                Next
              </Button>
            ) : (
              <Button onClick={handleNext} disabled={!allConsentsGiven || isUploading}>
                {isUploading ? "Uploading..." : "Upload Encounter"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
