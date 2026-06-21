Write-Host "Resetting PostgreSQL password..."
Restart-Service postgresql-x64-17 -Force
Start-Sleep 4
$env:PGPASSWORD=""
& "C:\Program Files\PostgreSQL\17\bin\psql" -U postgres -h localhost -c "ALTER USER postgres PASSWORD 'postgres'"
$env:PGPASSWORD="postgres"
& "C:\Program Files\PostgreSQL\17\bin\createdb" -U postgres shopify_analytics -ErrorAction SilentlyContinue
& "C:\Program Files\PostgreSQL\17\bin\psql" -U postgres -h localhost -c "SELECT 1 AS connected"
Write-Host "Done!"
Read-Host "Press Enter to close"
