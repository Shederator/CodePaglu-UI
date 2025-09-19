export default function Footer() {
  return (
    <footer className="border-t bg-muted/50">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="flex items-center space-x-2">
            <div className="h-6 w-6 rounded overflow-hidden bg-muted flex items-center justify-center">
              <img src="/image.png" alt="App logo" className="h-full w-full object-cover object-center" />
            </div>
            <span className="text-sm text-muted-foreground">Dual-Coding EMR Tool - NAMASTE ↔ ICD-11</span>
          </div>

          <div className="flex items-center space-x-6 text-sm text-muted-foreground">
            <span>Interoperability</span>
            <span>•</span>
            <span>Dual-Coding</span>
            <span>•</span>
            <span>Audit-Ready</span>
          </div>

          <div className="text-sm text-muted-foreground">© 2025 EMR Dual-Coding Tool</div>
        </div>
      </div>
    </footer>
  )
}
