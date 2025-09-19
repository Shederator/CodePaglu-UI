
import { useState, useEffect, useRef, type KeyboardEvent } from "react"
import { Search, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  onSearch: (query: string) => void
  isLoading?: boolean
  placeholder?: string
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void
  className?: string
}

export default function SearchBar({
  value,
  onChange,
  onSearch,
  isLoading = false,
  placeholder = "Search NAMASTE terminology...",
  onKeyDown,
  className,
}: SearchBarProps) {
  const [isFocused, setIsFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (value.trim()) {
        onSearch(value.trim())
      }
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [value, onSearch])

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (onKeyDown) {
      onKeyDown(e)
    }
  }

  return (
    <div className={cn("relative", className)}>
      <div
        className={cn(
          "relative flex items-center transition-all duration-200",
          isFocused && "ring-2 ring-primary ring-offset-2 rounded-lg",
        )}
      >
        <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className="pl-10 pr-10 h-12 text-base"
          aria-label="Search terminology"
          aria-describedby="search-help"
        />
        {isLoading && (
          <div className="absolute right-3">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>
      <div id="search-help" className="sr-only">
        Use arrow keys to navigate results, Enter to select
      </div>
    </div>
  )
}

