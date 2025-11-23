# Database Setup Script for Cosmic Explorer Platform (PowerShell)
# Sets up Neo4j, InfluxDB, and Redis databases

Write-Host 'Setting up Cosmic Explorer Platform Databases...' -ForegroundColor Green

# Start Docker containers
Write-Host 'Starting database containers...' -ForegroundColor Yellow
docker-compose up -d neo4j influxdb redis

if ($LASTEXITCODE -ne 0) {
    Write-Host 'Failed to start Docker containers' -ForegroundColor Red
    exit 1
}

# Wait for services to be ready
Write-Host 'Waiting for databases to initialize...' -ForegroundColor Yellow
Start-Sleep -Seconds 30

Write-Host 'Database containers started successfully!' -ForegroundColor Green
Write-Host ''
Write-Host 'Access URLs:' -ForegroundColor Cyan
Write-Host '  Neo4j Browser: http://localhost:7474' -ForegroundColor White
Write-Host '  InfluxDB UI: http://localhost:8086' -ForegroundColor White
Write-Host '  Redis: localhost:6379' -ForegroundColor White
Write-Host ''
Write-Host 'Credentials:' -ForegroundColor Cyan
Write-Host '  Neo4j: neo4j / cosmicexplorer' -ForegroundColor White
Write-Host '  InfluxDB: admin / cosmicexplorer' -ForegroundColor White
Write-Host ''
Write-Host 'Next Steps:' -ForegroundColor Cyan
Write-Host '  1. Open Neo4j Browser and run the schema setup scripts' -ForegroundColor White
Write-Host '  2. Open InfluxDB UI to verify bucket creation' -ForegroundColor White
Write-Host '  3. The databases are now ready for the application services' -ForegroundColor White
