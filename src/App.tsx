import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom"
import { useEffect } from "react"
import { AnimatePresence } from "framer-motion"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import Landing from "@/pages/Landing"
import Dashboard from "@/pages/Dashboard"
import Search from "@/pages/Search"
import ProblemList from "@/pages/ProblemList"
import Upload from "@/pages/Upload"
import Pending from "@/pages/Pending"
import Audit from "@/pages/Audit"
import Settings from "@/pages/Settings"
import NotFound from "@/pages/NotFound"
import AbhaLoginModal from "@/components/AbhaLoginModal"
import { useAppStore } from "@/store/useAppStore"

function AppShell() {
  const location = useLocation()
  const isLanding = location.pathname === "/"
  const { user, authModalOpen, setAuthModalOpen } = useAppStore()
  const isAuthenticated = Boolean(user?.abhaId)

  function RequireAuth({ children }: { children: React.ReactElement }) {
    useEffect(() => {
      if (!isAuthenticated) {
        setAuthModalOpen(true)
      }
    }, [isAuthenticated, setAuthModalOpen])
    if (isAuthenticated) return children
    return <Navigate to="/" replace />
  }

  return (
    <div className="min-h-screen bg-background flex flex-col relative">
      {!isLanding && (
        <>
          <div className="page-aurora" aria-hidden="true" />
          <div className="page-dots" aria-hidden="true" />
          <div className="page-noise" aria-hidden="true" />
        </>
      )}
      <div className="relative z-10">
        <Navbar />
      </div>
      <main className="flex-1 relative z-10">
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
            <Route path="/search" element={<RequireAuth><Search /></RequireAuth>} />
            <Route path="/problems" element={<RequireAuth><ProblemList /></RequireAuth>} />
            <Route path="/upload" element={<RequireAuth><Upload /></RequireAuth>} />
            <Route path="/pending" element={<RequireAuth><Pending /></RequireAuth>} />
            <Route path="/audit" element={<RequireAuth><Audit /></RequireAuth>} />
            <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AnimatePresence>
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
      {/* Global Auth Modal */}
      <AbhaLoginModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="emr-theme">
      <Router>
        <AppShell />
        <Toaster />
      </Router>
    </ThemeProvider>
  )
}
