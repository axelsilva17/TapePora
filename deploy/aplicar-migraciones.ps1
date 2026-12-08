# Aplica las migraciones EF contra la base de Azure.
# La API NO migra al arrancar: este paso va ANTES del primer request.
# Uso:  powershell -ExecutionPolicy Bypass -File deploy/aplicar-migraciones.ps1
#       (te pide la cadena de conexión; la muestra el setup-azure.ps1 / portal)
param(
    [string]$ConnectionString = ""
)

$ErrorActionPreference = "Stop"
$repo = Split-Path $PSScriptRoot -Parent

if (-not $ConnectionString) {
    Write-Host "Pegá la cadena ADO.NET de Azure SQL (portal > base > Connection strings > ADO.NET)" -ForegroundColor Cyan
    $ConnectionString = Read-Host "Cadena"
}
if ($ConnectionString -notmatch "database\.windows\.net") {
    Write-Warning "La cadena no apunta a *.database.windows.net. ¿Es la de local?"
}

# La variable de entorno gana sobre user-secrets, así que no tocamos tus secretos locales.
$env:ConnectionStrings__DefaultConnection = $ConnectionString

Push-Location $repo
try {
    Write-Host "`n== Aplicando migraciones" -ForegroundColor Cyan
    & dotnet ef database update --project TapePora.Infraestructura --startup-project TapePora.API
    if ($LASTEXITCODE -ne 0) { throw "Falló 'dotnet ef database update' (exit $LASTEXITCODE)" }

    Write-Host "`n== Migraciones aplicadas. Verificá las tablas en el Query editor del portal." -ForegroundColor Green
    Write-Host "   La tabla 'Turnos' se completa con el seed al primer arranque de la API."
}
finally {
    Pop-Location
    Remove-Item Env:\ConnectionStrings__DefaultConnection -ErrorAction SilentlyContinue
}
