import { create } from "zustand"
import { persist } from "zustand/middleware"

export interface NAMASTECode {
  code: string
  display: string
}

export interface ICD11Code {
  code: string
  display: string
  confidence: "exact" | "related" | "uncertain"
}

export interface DiagnosisMapping {
  id: string
  namaste: NAMASTECode
  icd11: ICD11Code[]
  severity?: string
  notes?: string
  addedAt: string
}

export interface AppSettings {
  offlineMode: boolean
  theme: "light" | "dark" | "system"
  apiMode: "sandbox" | "prod"
}

export interface MockUser {
  id: string
  name: string
  abhaId: string
  role: "clinician" | "curator"
}

interface AppState {
  // Problem List
  selectedDiagnoses: DiagnosisMapping[]
  addDiagnosis: (diagnosis: Omit<DiagnosisMapping, "id" | "addedAt">) => void
  removeDiagnosis: (id: string) => void
  updateDiagnosis: (id: string, updates: Partial<DiagnosisMapping>) => void
  reorderDiagnoses: (startIndex: number, endIndex: number) => void
  clearDiagnoses: () => void

  // Settings
  settings: AppSettings
  updateSettings: (updates: Partial<AppSettings>) => void

  // User
  user: MockUser
  setUser: (user: MockUser) => void

  // Auth Modal
  authModalOpen: boolean
  setAuthModalOpen: (open: boolean) => void

  // Cache
  recentUploads: Array<{ id: string; timestamp: string; status: string }>
  addUpload: (upload: { id: string; timestamp: string; status: string }) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Problem List
      selectedDiagnoses: [],
      addDiagnosis: (diagnosis) => {
        const newDiagnosis: DiagnosisMapping = {
          ...diagnosis,
          id: crypto.randomUUID(),
          addedAt: new Date().toISOString(),
        }
        set((state) => ({
          selectedDiagnoses: [...state.selectedDiagnoses, newDiagnosis],
        }))
      },
      removeDiagnosis: (id) => {
        set((state) => ({
          selectedDiagnoses: state.selectedDiagnoses.filter((d) => d.id !== id),
        }))
      },
      updateDiagnosis: (id, updates) => {
        set((state) => ({
          selectedDiagnoses: state.selectedDiagnoses.map((d) => (d.id === id ? { ...d, ...updates } : d)),
        }))
      },
      reorderDiagnoses: (startIndex, endIndex) => {
        set((state) => {
          const result = Array.from(state.selectedDiagnoses)
          const [removed] = result.splice(startIndex, 1)
          result.splice(endIndex, 0, removed)
          return { selectedDiagnoses: result }
        })
      },
      clearDiagnoses: () => {
        set({ selectedDiagnoses: [] })
      },

      // Settings
      settings: {
        offlineMode: true,
        theme: "system",
        apiMode: "sandbox",
      },
      updateSettings: (updates) => {
        set((state) => ({
          settings: { ...state.settings, ...updates },
        }))
      },

      // User
      user: {
        id: "user-001",
        name: "Dr. Priya Sharma",
        abhaId: "ABHA-1234567890",
        role: "clinician",
      },
      setUser: (user) => set({ user }),

      // Auth Modal
      authModalOpen: false,
      setAuthModalOpen: (open) => set({ authModalOpen: open }),

      // Cache
      recentUploads: [],
      addUpload: (upload) => {
        set((state) => ({
          recentUploads: [upload, ...state.recentUploads.slice(0, 9)], // Keep last 10
        }))
      },
    }),
    {
      name: "emr-app-storage",
      partialize: (state) => ({
        selectedDiagnoses: state.selectedDiagnoses,
        settings: state.settings,
        recentUploads: state.recentUploads,
      }),
    },
  ),
)
