
import { motion } from "framer-motion"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Search, Upload } from "lucide-react"
import ProblemListPanel from "@/components/ProblemListPanel"
import ExportPanel from "@/components/ExportPanel"
import { useAppStore } from "@/store/useAppStore"

export default function ProblemList() {
  const { selectedDiagnoses } = useAppStore()

  return (
    <div className="container mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Problem List Management</h1>
            <p className="text-muted-foreground">Manage your dual-coded problem list and export as FHIR Bundle</p>
          </div>

          <div className="flex items-center space-x-2 mt-4 md:mt-0">
            <Link to="/search">
              <Button variant="outline" className="flex items-center space-x-2 bg-transparent">
                <Search className="h-4 w-4" />
                <span>Add Problems</span>
              </Button>
            </Link>
            {selectedDiagnoses.length > 0 && (
              <Link to="/upload">
                <Button className="flex items-center space-x-2">
                  <Upload className="h-4 w-4" />
                  <span>Upload Encounter</span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Problem List Panel */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <ProblemListPanel />
          </motion.div>

          {/* Export Panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <ExportPanel />
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}

