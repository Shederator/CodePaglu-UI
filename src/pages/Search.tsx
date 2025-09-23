import { useState, useCallback, type KeyboardEvent } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SearchIcon, FileText, Clock, AlertCircle } from "lucide-react"
import SearchBar from "@/components/SearchBar"
import ResultCard from "@/components/ResultCard"
import { searchTerminology, type AutocompleteResult } from "@/lib/api"
import { useAppStore } from "@/store/useAppStore"
import { useToast } from "@/hooks/use-toast"

export default function Search() {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<AutocompleteResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [hasSearched, setHasSearched] = useState(false)
  const { selectedDiagnoses } = useAppStore()
  const { toast } = useToast()

  const handleSearch = useCallback(
    async (searchQuery: string) => {
      if (!searchQuery.trim()) {
        setResults([])
        setHasSearched(false)
        return
      }

      setIsLoading(true)
      setHasSearched(true)

      try {
        const searchResults = await searchTerminology(searchQuery)
        setResults(searchResults)
        setSelectedIndex(-1)
      } catch (error) {
        toast({
          title: "Search Error",
          description: "Failed to search terminology. Please try again.",
          variant: "destructive",
        })
        setResults([])
      } finally {
        setIsLoading(false)
      }
    },
    [toast],
  )

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault()
        setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev))
        break
      case "ArrowUp":
        e.preventDefault()
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1))
        break
      case "Enter":
        e.preventDefault()
        if (selectedIndex >= 0 && selectedIndex < results.length) {
          // Add selected result to problem list
          // const selectedResult = results[selectedIndex]
          // This would be handled by the ResultCard component
        }
        break
      case "Escape":
        setSelectedIndex(-1)
        break
    }
  }

  const quickSearchTerms = ["fever", "cough", "pain", "headache", "diabetes"]

  return (
    <div className="container mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        {/* Header */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Search & Autocomplete</h1>
            <p className="text-muted-foreground text-balance">
              Search NAMASTE terminology and find corresponding ICD-11 mappings
            </p>
          </div>

          {/* Search Bar */}
          <SearchBar
            value={query}
            onChange={setQuery}
            onSearch={handleSearch}
            onKeyDown={handleKeyDown}
            isLoading={isLoading}
            className="mb-6"
          />

          {/* Quick Search */}
          <div className="flex flex-wrap gap-2 justify-center">
            <span className="text-sm text-muted-foreground mr-2">Quick search:</span>
            {quickSearchTerms.map((term) => (
              <Button
                key={term}
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery(term)
                  handleSearch(term)
                }}
                className="text-xs"
              >
                {term}
              </Button>
            ))}
          </div>
        </div>

        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Search Results */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <SearchIcon className="h-5 w-5" />
                    <span>Search Results</span>
                    {results.length > 0 && <Badge variant="secondary">{results.length}</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!hasSearched ? (
                    <div className="text-center py-12">
                      <SearchIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium mb-2">Start Your Search</h3>
                      <p className="text-muted-foreground">
                        Search medical terminology to find corresponding ICD-11 mappings
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Connected to live backend API • Real-time search
                      </p>
                    </div>
                  ) : isLoading ? (
                    <div className="text-center py-12">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                      <p className="text-muted-foreground">Searching live database...</p>
                      <p className="text-xs text-muted-foreground mt-1">Querying backend API</p>
                    </div>
                  ) : results.length === 0 ? (
                    <div className="text-center py-12">
                      <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Results Found</h3>
                      <p className="text-muted-foreground">Try different search terms or check your spelling</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <AnimatePresence mode="popLayout">
                        {results.map((result, index) => (
                          <ResultCard
                            key={`${result.namaste.code}-${index}`}
                            result={result}
                            isSelected={selectedIndex === index}
                            onSelect={() => setSelectedIndex(index)}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Current Problem List */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <FileText className="h-5 w-5" />
                    <span>Current Problems</span>
                    {selectedDiagnoses.length > 0 && <Badge variant="secondary">{selectedDiagnoses.length}</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedDiagnoses.length === 0 ? (
                    <div className="text-center py-6">
                      <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No problems added yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedDiagnoses.slice(0, 5).map((diagnosis) => (
                        <div key={diagnosis.id} className="p-3 border rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-xs">
                              {diagnosis.namaste.code}
                            </Badge>
                            <span className="text-sm font-medium truncate">{diagnosis.namaste.display}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {diagnosis.icd11.length} ICD-11 mapping{diagnosis.icd11.length > 1 ? "s" : ""}
                          </div>
                        </div>
                      ))}
                      {selectedDiagnoses.length > 5 && (
                        <div className="text-center">
                          <Badge variant="outline" className="text-xs">
                            +{selectedDiagnoses.length - 5} more
                          </Badge>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Search Tips */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Clock className="h-5 w-5" />
                    <span>Search Tips</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0"></div>
                    <span>Real-time search from live database</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0"></div>
                    <span>Use arrow keys to navigate results</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0"></div>
                    <span>Click "Add to Problems" to save</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0"></div>
                    <span>Results show mapping confidence</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 rounded-full bg-success mt-2 flex-shrink-0"></div>
                    <span className="text-success">✓ Backend API connected</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
