# PowerShell script to reset the terminology database
# This script drops all tables and recreates a clean schema

param(
    [switch]$Force,
    [string]$DatabaseUrl = $env:DATABASE_URL
)

Write-Host "🗑️  Database Reset Script" -ForegroundColor Yellow
Write-Host "=========================" -ForegroundColor Yellow
Write-Host ""

if (-not $Force) {
    Write-Host "⚠️  WARNING: This will permanently delete ALL data in the database!" -ForegroundColor Red
    Write-Host ""
    $confirmation = Read-Host "Are you sure you want to continue? Type 'RESET' to confirm"
    if ($confirmation -ne "RESET") {
        Write-Host "❌ Database reset cancelled." -ForegroundColor Red
        exit 1
    }
}

Write-Host "🔍 Checking Docker services..." -ForegroundColor Blue

# Check if PostgreSQL container is running
$postgresRunning = docker-compose ps postgres --filter "status=running" -q
if (-not $postgresRunning) {
    Write-Host "❌ PostgreSQL container is not running. Starting services..." -ForegroundColor Red
    docker-compose up -d postgres
    Start-Sleep -Seconds 10
}

Write-Host "🗃️  Executing database reset..." -ForegroundColor Blue

try {
    # Execute the SQL reset script
    docker-compose exec -T postgres psql -U postgres -d terminology_db -f - < scripts/reset-database.sql
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database tables dropped successfully!" -ForegroundColor Green
        
        Write-Host "🔄 Running Prisma migrations to recreate schema..." -ForegroundColor Blue
        
        # Reset and apply migrations
        docker-compose exec app-api npx prisma migrate reset --force --skip-generate
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Database schema recreated successfully!" -ForegroundColor Green
            Write-Host ""
            Write-Host "🎉 Database reset completed!" -ForegroundColor Green
            Write-Host "   - All tables dropped" -ForegroundColor Gray
            Write-Host "   - Fresh schema created" -ForegroundColor Gray
            Write-Host "   - Ready for new data" -ForegroundColor Gray
        } else {
            Write-Host "❌ Failed to recreate schema" -ForegroundColor Red
            exit 1
        }
    } else {
        Write-Host "❌ Failed to drop tables" -ForegroundColor Red
        exit 1
    }
    
} catch {
    Write-Host "❌ Error during database reset:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📊 Verifying clean database..." -ForegroundColor Blue

# Verify the reset
$tableCount = docker-compose exec -T postgres psql -U postgres -d terminology_db -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';"

if ($tableCount -and $tableCount.Trim() -eq "4") {
    Write-Host "✅ Clean database verified! Schema tables present: $($tableCount.Trim())" -ForegroundColor Green
} else {
    Write-Host "⚠️  Unexpected table count: $($tableCount.Trim())" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🚀 Database is ready for fresh data ingestion!" -ForegroundColor Green
