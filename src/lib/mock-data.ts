// Mock data for charts and analytics

export const mockMorbidityTrends = [
  { date: "2025-01-01", events: 45 },
  { date: "2025-01-02", events: 52 },
  { date: "2025-01-03", events: 38 },
  { date: "2025-01-04", events: 61 },
  { date: "2025-01-05", events: 47 },
  { date: "2025-01-06", events: 55 },
  { date: "2025-01-07", events: 43 },
  { date: "2025-01-08", events: 58 },
  { date: "2025-01-09", events: 49 },
  { date: "2025-01-10", events: 67 },
  { date: "2025-01-11", events: 52 },
  { date: "2025-01-12", events: 44 },
  { date: "2025-01-13", events: 59 },
  { date: "2025-01-14", events: 48 },
  { date: "2025-01-15", events: 63 },
]

export const mockMappingQuality = [
  { name: "Equivalent", value: 65, color: "#22c55e" },
  { name: "Related", value: 25, color: "#f59e0b" },
  { name: "Uncertain", value: 8, color: "#ef4444" },
  { name: "Unmapped", value: 2, color: "#6b7280" },
]

export const mockMappingQualityTrend = [
  { date: "2025-01-01", equivalent: 62, related: 26, uncertain: 9, unmapped: 3 },
  { date: "2025-01-02", equivalent: 63, related: 25, uncertain: 9, unmapped: 3 },
  { date: "2025-01-03", equivalent: 61, related: 27, uncertain: 9, unmapped: 3 },
  { date: "2025-01-04", equivalent: 64, related: 25, uncertain: 8, unmapped: 3 },
  { date: "2025-01-05", equivalent: 65, related: 24, uncertain: 8, unmapped: 3 },
  { date: "2025-01-06", equivalent: 66, related: 23, uncertain: 8, unmapped: 3 },
  { date: "2025-01-07", equivalent: 64, related: 25, uncertain: 8, unmapped: 3 },
  { date: "2025-01-08", equivalent: 67, related: 23, uncertain: 7, unmapped: 3 },
  { date: "2025-01-09", equivalent: 66, related: 24, uncertain: 7, unmapped: 3 },
  { date: "2025-01-10", equivalent: 68, related: 22, uncertain: 7, unmapped: 3 },
  { date: "2025-01-11", equivalent: 67, related: 23, uncertain: 7, unmapped: 3 },
  { date: "2025-01-12", equivalent: 69, related: 21, uncertain: 7, unmapped: 3 },
  { date: "2025-01-13", equivalent: 70, related: 20, uncertain: 7, unmapped: 3 },
  { date: "2025-01-14", equivalent: 71, related: 19, uncertain: 7, unmapped: 3 },
  { date: "2025-01-15", equivalent: 72, related: 18, uncertain: 7, unmapped: 3 },
]

export const mockTopCategories = [
  { category: "Respiratory", count: 234 },
  { category: "Digestive", count: 189 },
  { category: "Neurological", count: 156 },
  { category: "Musculoskeletal", count: 143 },
  { category: "Cardiovascular", count: 128 },
  { category: "Dermatological", count: 98 },
]

export const mockRecentUploads = [
  {
    id: "upload-001",
    timestamp: "2025-01-15T14:30:00Z",
    user: "Dr. Sharma",
    status: "success",
    diagnosisCount: 3,
  },
  {
    id: "upload-002",
    timestamp: "2025-01-15T13:45:00Z",
    user: "Dr. Kumar",
    status: "success",
    diagnosisCount: 2,
  },
  {
    id: "upload-003",
    timestamp: "2025-01-15T12:20:00Z",
    user: "Dr. Patel",
    status: "pending",
    diagnosisCount: 4,
  },
  {
    id: "upload-004",
    timestamp: "2025-01-15T11:15:00Z",
    user: "Dr. Singh",
    status: "success",
    diagnosisCount: 1,
  },
  {
    id: "upload-005",
    timestamp: "2025-01-15T10:30:00Z",
    user: "Dr. Gupta",
    status: "error",
    diagnosisCount: 2,
  },
]
