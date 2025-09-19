import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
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

export default function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="emr-theme">
      <Router>
        <div className="min-h-screen bg-background flex flex-col">
          <Navbar />
          <main className="flex-1">
            <AnimatePresence mode="wait">
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/search" element={<Search />} />
                <Route path="/problems" element={<ProblemList />} />
                <Route path="/upload" element={<Upload />} />
                <Route path="/pending" element={<Pending />} />
                <Route path="/audit" element={<Audit />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </AnimatePresence>
          </main>
          <Footer />
        </div>
        <Toaster />
      </Router>
    </ThemeProvider>
  )
}
