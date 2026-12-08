# Publica la API en la Web App de Azure (zip deploy).
# Uso:  powershell -ExecutionPolicy Bypass -File deploy/deploy-api.ps1
param(
    [string]$WebAppName = ""
)

$ErrorActionPreference = "Stop"
. "$PSScriptRoot/deploy.config.ps1"
$repo = Split-Path $PSScriptRoot -Parent

if (-not $WebAppName) {
    # el setup usa un sufijo aleatorio: lo buscamos en el resource group
    $WebAppName = az webapp list -g $Config.ResourceGroup --query "[?starts_with(name, '$($Config.BaseName)')].name | [0]" -o tsv
    if (-not $WebAppName) { throw "No encontré la Web App. Pasala con -WebAppName" }
}

$publish = Join-Path $PSScriptRoot "publish"
$zip = Join-Path $PSScriptRoot "api.zip"

Write-Host "`n== Publicando API (Release)" -ForegroundColor Cyan
Push-Location $repo
try {
    if (Test-Path $publish) { Remove-Item $publish -Recurse -Force }
    & dotnet publish TapePora.API -c Release -o $publish
    if ($LASTEXITCODE -ne 0) { throw "Falló 'dotnet publish' (exit $LASTEXITCODE)" }
}
finally { Pop-Location }

Write-Host "`n== Empaquetando" -ForegroundColor Cyan
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path (Join-Path $publish "*") -DestinationPath $zip

Write-Host "`n== Desplegando en '$WebAppName'" -ForegroundColor Cyan
az webapp deploy -g $Config.ResourceGroup -n $WebAppName --src-path $zip --type zip -o none
if ($LASTEXITCODE -ne 0) { throw "Falló 'az webapp deploy' (exit $LASTEXITCODE)" }

$apiUrl = "https://$WebAppName.azurewebsites.net"
Write-Host "`n== Desplegado: $apiUrl" -ForegroundColor Green
Write-Host "   Cold start de F1: el primer request puede tardar 20-40 s."
Write-Host "   Warm-up:  Invoke-WebRequest $apiUrl/api/copiloto/resumen  (espera 401)"
