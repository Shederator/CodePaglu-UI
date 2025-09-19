import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { SettingsIcon, User, Shield, Database, Moon, Sun, Monitor } from "lucide-react"
import { useAppStore } from "@/store/useAppStore"
import { useTheme } from "next-themes"
import { useToast } from "@/hooks/use-toast"

export default function Settings() {
  const { settings, updateSettings, user } = useAppStore()
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()

  const handleSettingChange = (key: keyof typeof settings, value: any) => {
    updateSettings({ [key]: value })
    toast({
      title: "Settings Updated",
      description: `${key.replace(/([A-Z])/g, " $1").trim()} has been updated`,
    })
  }

  const themeOptions = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ]

  return (
    <div className="container mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Settings</h1>
          <p className="text-muted-foreground">Manage your application preferences and account settings</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* User Profile */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="h-5 w-5" />
                  <span>User Profile</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center">
                    <span className="text-primary-foreground font-bold text-xl">
                      {user.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">{user.name}</h3>
                    <p className="text-sm text-muted-foreground">{user.abhaId}</p>
                    <Badge variant="outline" className="mt-1">
                      {user.role}
                    </Badge>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium">Name</label>
                    <p className="text-sm text-muted-foreground">{user.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">ABHA ID</label>
                    <p className="text-sm text-muted-foreground font-mono">{user.abhaId}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Role</label>
                    <p className="text-sm text-muted-foreground capitalize">{user.role}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Application Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-2"
          >
            <div className="space-y-6">
              {/* General Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <SettingsIcon className="h-5 w-5" />
                    <span>General Settings</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Theme Selection */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium">Theme</label>
                    <div className="grid grid-cols-3 gap-3">
                      {themeOptions.map((option) => {
                        const Icon = option.icon
                        return (
                          <Button
                            key={option.value}
                            variant={theme === option.value ? "default" : "outline"}
                            onClick={() => setTheme(option.value)}
                            className="flex items-center space-x-2 justify-start"
                          >
                            <Icon className="h-4 w-4" />
                            <span>{option.label}</span>
                          </Button>
                        )
                      })}
                    </div>
                  </div>

                  <Separator />

                  {/* Offline Mode */}
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <label className="text-sm font-medium">Offline Demo Mode</label>
                      <p className="text-sm text-muted-foreground">Use mock data instead of live API calls</p>
                    </div>
                    <Switch
                      checked={settings.offlineMode}
                      onCheckedChange={(checked) => handleSettingChange("offlineMode", checked)}
                    />
                  </div>

                  <Separator />

                  {/* API Mode */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium">API Mode</label>
                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        variant={settings.apiMode === "sandbox" ? "default" : "outline"}
                        onClick={() => handleSettingChange("apiMode", "sandbox")}
                        className="justify-start"
                      >
                        Sandbox
                      </Button>
                      <Button
                        variant={settings.apiMode === "prod" ? "default" : "outline"}
                        onClick={() => handleSettingChange("apiMode", "prod")}
                        className="justify-start"
                      >
                        Production
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {settings.apiMode === "sandbox"
                        ? "Using sandbox environment for testing"
                        : "Using production environment"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Security Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Shield className="h-5 w-5" />
                    <span>Security & Privacy</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <Shield className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">Data Encryption</span>
                      </div>
                      <p className="text-xs text-muted-foreground">End-to-end encryption enabled</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <Shield className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">Audit Logging</span>
                      </div>
                      <p className="text-xs text-muted-foreground">All actions are logged</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <Shield className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">FHIR Compliance</span>
                      </div>
                      <p className="text-xs text-muted-foreground">FHIR R4 standard compliant</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <Shield className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">Access Control</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Role-based permissions</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* System Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Database className="h-5 w-5" />
                    <span>System Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Version:</span>
                      <span className="ml-2 font-mono">1.0.0</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Environment:</span>
                      <span className="ml-2 capitalize">{settings.apiMode}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Last Updated:</span>
                      <span className="ml-2">{new Date().toLocaleDateString()}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Status:</span>
                      <Badge variant="outline" className="ml-2 text-green-600">
                        Online
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}
