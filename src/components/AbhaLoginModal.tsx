import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Shield, Phone, KeyRound } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAppStore } from "@/store/useAppStore"

interface AbhaLoginModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function maskAbha(abha: string) {
  const compact = abha.replace(/\s|-/g, "")
  const last4 = compact.slice(-4)
  return `ABHA-${last4 || "XXXX"}`
}

export default function AbhaLoginModal({ open, onOpenChange }: AbhaLoginModalProps) {
  const [abhaNumber, setAbhaNumber] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)
  const navigate = useNavigate()
  const { toast } = useToast()
  const { setUser } = useAppStore()

  const demoOtp = useMemo(() => "123456", [])

  useEffect(() => {
    if (!open) {
      // reset state when closed
      setAbhaNumber("")
      setOtpSent(false)
      setOtp("")
      setIsVerifying(false)
    }
  }, [open])

  const handleSendOtp = () => {
    if (!abhaNumber.trim()) {
      toast({ title: "Enter ABHA Number", description: "Please enter your ABHA number to receive OTP." })
      return
    }
    setOtpSent(true)
    toast({ title: "Demo OTP", description: `Use ${demoOtp} to continue (demo).` })
  }

  const handleVerify = async () => {
    setIsVerifying(true)
    // Accept any OTP for demo
    setTimeout(() => {
      const masked = maskAbha(abhaNumber)
      setUser({
        id: `demo-${crypto.randomUUID()}`,
        name: "ABHA Demo User",
        abhaId: masked,
        role: "clinician",
      })

      toast({ title: `Welcome, ABHA Demo User (${masked})`, description: "You are now logged in (demo)." })
      onOpenChange(false)
      navigate("/dashboard")
    }, 650)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Shield className="h-5 w-5 text-primary" />
            <span>ABHA Login</span>
          </DialogTitle>
          <DialogDescription>Authenticate using your ABHA number and a one-time password.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border p-3 bg-muted/30">
            <div className="text-xs font-medium mb-1">IndiaHealth</div>
            <div className="inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold bg-gradient-to-r from-orange-500 via-white to-green-600 text-foreground border">
              ABHA
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="abha">ABHA Number</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Phone className="h-4 w-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="abha"
                  placeholder="ABHA-XXXX-XXXX"
                  value={abhaNumber}
                  onChange={(e) => setAbhaNumber(e.target.value.toUpperCase())}
                  className="pl-8"
                  disabled={otpSent}
                />
              </div>
              <Button onClick={handleSendOtp} disabled={otpSent || !abhaNumber.trim()}>
                Send OTP
              </Button>
            </div>
          </div>

          <AnimatePresence>
            {otpSent && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <div className="space-y-2">
                  <Label htmlFor="otp" className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-muted-foreground" />
                    Enter OTP
                  </Label>
                  <InputOTP maxLength={6} value={otp} onChange={(v) => setOtp(v)}>
                    <InputOTPGroup>
                      {Array.from({ length: 6 }).map((_, i) => (
                        <InputOTPSlot key={i} index={i} />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isVerifying}>
            Cancel
          </Button>
          <Button onClick={handleVerify} disabled={!otpSent || isVerifying}>
            {isVerifying ? "Verifying..." : "Verify & Login"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


