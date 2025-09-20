import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import {
  Home,
  LayoutDashboard,
  Search,
  FileText,
  Upload,
  Clock,
  Shield,
  Settings,
  Menu,
  X,
  Moon,
  Sun,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import { useAppStore } from "@/store/useAppStore"

const navItems = [
  { path: "/", label: "Home", icon: Home },
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/search", label: "Search", icon: Search },
  { path: "/problems", label: "Problems", icon: FileText },
  { path: "/upload", label: "Upload", icon: Upload },
  { path: "/pending", label: "Pending", icon: Clock },
  { path: "/audit", label: "Audit", icon: Shield },
  { path: "/settings", label: "Settings", icon: Settings },
]

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [logoError, setLogoError] = useState(false)
  const location = useLocation()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const { user, setUser, setAuthModalOpen } = useAppStore()

  const isAuthenticated = Boolean(user?.abhaId)

  const getAvatarFallback = () => {
    if (!user?.name) return "G"
    const isDemo = user.id?.startsWith("demo-") || user.name.toLowerCase().includes("demo")
    if (isDemo) return "G"
    const parts = user.name.trim().split(/\s+/)
    const letters = (parts[0]?.[0] || "").concat(parts[1]?.[0] || "")
    return letters.toUpperCase() || "U"
  }

  const handleLogout = () => {
    setUser({ id: "guest", name: "Guest", abhaId: "", role: "clinician" })
    navigate("/")
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg overflow-hidden bg-muted flex items-center justify-center">
              {logoError ? (
                <span className="text-foreground font-bold text-sm">EMR</span>
              ) : (
                <img
                  src="/image.png"
                  alt="App logo"
                  className="h-full w-full object-cover object-center"
                  onError={() => setLogoError(true)}
                />
              )}
            </div>
            <span className="font-semibold text-lg">Dual-Coding</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={(e) => {
                    if (!isAuthenticated && item.path !== "/") {
                      e.preventDefault()
                      setAuthModalOpen(true)
                    }
                  }}
                >
                  <Button
                    variant={isActive ? "secondary" : "ghost"}
                    size="sm"
                    className={cn("flex items-center space-x-2 relative", isActive && "bg-secondary")}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.div
                        className="absolute inset-0 bg-secondary rounded-md -z-10"
                        layoutId="navbar-active"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                  </Button>
                </Link>
              )
            })}
            {isAuthenticated && (
              <>
                <div className="h-8 w-8 rounded-full overflow-hidden flex items-center justify-center border ml-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{getAvatarFallback()}</AvatarFallback>
                  </Avatar>
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout} className="ml-1">
                  Logout
                </Button>
              </>
            )}
          </div>

          {/* Theme Toggle & Mobile Menu */}
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="h-9 w-9 p-0"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>

            {/* Mobile Menu Button */}
            <Button variant="ghost" size="sm" className="md:hidden h-9 w-9 p-0" onClick={() => setIsOpen(!isOpen)}>
              {isOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t py-4"
          >
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={(e) => {
                      if (!isAuthenticated && item.path !== "/") {
                        e.preventDefault()
                        setAuthModalOpen(true)
                      } else {
                        setIsOpen(false)
                      }
                    }}
                  >
                    <Button variant={isActive ? "secondary" : "ghost"} className="w-full justify-start space-x-2">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Button>
                  </Link>
                )
              })}
              {isAuthenticated && (
                <>
                  <div className="col-span-2 flex items-center gap-2 px-2">
                    <div className="h-8 w-8 rounded-full overflow-hidden flex items-center justify-center border">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>{getAvatarFallback()}</AvatarFallback>
                      </Avatar>
                    </div>
                    <div className="text-sm">
                      <div className="font-medium leading-none">{user.name}</div>
                      <div className="text-xs text-muted-foreground">{user.abhaId}</div>
                    </div>
                  </div>
                  <Button variant="ghost" className="w-full justify-start space-x-2 col-span-2" onClick={() => { setIsOpen(false); handleLogout() }}>
                    Logout
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </nav>
  )
}
