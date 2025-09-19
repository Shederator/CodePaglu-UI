import type { NAMASTECode, ICD11Code } from "@/store/useAppStore"

// Simulate network latency
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export interface AutocompleteResult {
  namaste: NAMASTECode
  icd11: ICD11Code[]
}

export interface UploadResponse {
  status: "success" | "error"
  bundleId?: string
  provenanceId?: string
  message?: string
}

export interface AdminStatus {
  namasteLastIngest: string
  whoLastSync: string
  totalConcepts: number
  mappedConcepts: number
  pendingMappings: number
  uploadsToday: number
}

export interface PendingMapping {
  id: string
  namaste: NAMASTECode
  candidateIcd: ICD11Code[]
  confidence: string
  submittedBy: string
  submittedAt: string
}

export interface ProvenanceLog {
  id: string
  action: string
  user: string
  timestamp: string
  details: Record<string, any>
  bundleId?: string
}

// Mock data
const mockAutocompleteData: AutocompleteResult[] = [
  {
    namaste: { code: "NAM:0001", display: "Shiro-ruja" },
    icd11: [{ code: "1435254666", display: "Migraine", confidence: "exact" }],
  },
  {
    namaste: { code: "NAM:0020", display: "Amlapitta" },
    icd11: [{ code: "1214563220", display: "Gastro-esophageal reflux disease", confidence: "related" }],
  },
  {
    namaste: { code: "NAM:0045", display: "Kasa" },
    icd11: [
      { code: "1298374561", display: "Cough", confidence: "exact" },
      { code: "1298374562", display: "Bronchitis", confidence: "related" },
    ],
  },
  {
    namaste: { code: "NAM:0067", display: "Jwara" },
    icd11: [{ code: "1435254667", display: "Fever", confidence: "exact" }],
  },
  {
    namaste: { code: "NAM:0089", display: "Atisara" },
    icd11: [{ code: "1214563221", display: "Diarrhoea", confidence: "exact" }],
  },
]

const mockPendingMappings: PendingMapping[] = [
  {
    id: "pending-001",
    namaste: { code: "NAM:0123", display: "Vata-rakta" },
    candidateIcd: [
      { code: "1435254668", display: "Gout", confidence: "related" },
      { code: "1435254669", display: "Arthritis", confidence: "uncertain" },
    ],
    confidence: "uncertain",
    submittedBy: "Dr. Kumar",
    submittedAt: "2025-01-15T10:30:00Z",
  },
  {
    id: "pending-002",
    namaste: { code: "NAM:0156", display: "Pandu-roga" },
    candidateIcd: [{ code: "1214563222", display: "Anaemia", confidence: "related" }],
    confidence: "related",
    submittedBy: "Dr. Patel",
    submittedAt: "2025-01-15T09:15:00Z",
  },
]

const mockProvenanceLogs: ProvenanceLog[] = [
  {
    id: "prov-001",
    action: "encounter_upload",
    user: "Dr. Priya Sharma",
    timestamp: "2025-01-15T14:30:00Z",
    details: { patientId: "P001", diagnosisCount: 3 },
    bundleId: "bundle-12345",
  },
  {
    id: "prov-002",
    action: "mapping_approved",
    user: "Dr. Kumar",
    timestamp: "2025-01-15T13:45:00Z",
    details: { namasteCode: "NAM:0001", icdCode: "1435254666" },
  },
]

// API functions
export async function searchTerminology(query: string): Promise<AutocompleteResult[]> {
  await delay(Math.random() * 400 + 200) // 200-600ms delay

  if (!query.trim()) return []

  const filtered = mockAutocompleteData.filter(
    (item) =>
      item.namaste.display.toLowerCase().includes(query.toLowerCase()) ||
      item.namaste.code.toLowerCase().includes(query.toLowerCase()),
  )

  return filtered
}

export async function uploadEncounter(_data: any): Promise<UploadResponse> {
  await delay(Math.random() * 800 + 400) // 400-1200ms delay

  // Simulate occasional failures
  if (Math.random() < 0.1) {
    return {
      status: "error",
      message: "Upload failed due to network error",
    }
  }

  return {
    status: "success",
    bundleId: `bundle-${Date.now()}`,
    provenanceId: `prov-${Date.now()}`,
  }
}

export async function getAdminStatus(): Promise<AdminStatus> {
  await delay(Math.random() * 300 + 200)

  return {
    namasteLastIngest: "2025-01-15",
    whoLastSync: "2025-01-14",
    totalConcepts: 2847,
    mappedConcepts: 2156,
    pendingMappings: 23,
    uploadsToday: 47,
  }
}

export async function getPendingMappings(): Promise<PendingMapping[]> {
  await delay(Math.random() * 400 + 200)
  return mockPendingMappings
}

export async function getProvenanceLogs(): Promise<ProvenanceLog[]> {
  await delay(Math.random() * 400 + 200)
  return mockProvenanceLogs
}

export async function approvePendingMapping(id: string): Promise<void> {
  await delay(300)
  // In real app, would make API call
  console.log(`Approved pending mapping: ${id}`)
}

export async function rejectPendingMapping(id: string): Promise<void> {
  await delay(300)
  // In real app, would make API call
  console.log(`Rejected pending mapping: ${id}`)
}

export async function triggerWhoSync(): Promise<void> {
  await delay(2000)
  console.log("WHO sync triggered")
}

export async function triggerNamasteIngest(): Promise<void> {
  await delay(1500)
  console.log("NAMASTE ingest triggered")
}

// API Health
export type ApiStatus = "healthy" | "down"

export interface ApiHealth {
  status: ApiStatus
  latencyMs: number
  checkedAt: string
}

export async function getApiHealth(): Promise<ApiHealth> {
  const start = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now()
  // Simulate ping to health endpoint
  await delay(Math.random() * 200 + 100)
  const isDown = Math.random() < 0.08
  const end = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now()
  const baseLatency = end - start
  const jitter = isDown ? Math.random() * 300 + 200 : Math.random() * 100 + 40

  return {
    status: isDown ? "down" : "healthy",
    latencyMs: Math.max(1, Math.round(baseLatency + jitter)),
    checkedAt: new Date().toISOString(),
  }
}
