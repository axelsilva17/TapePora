# Despliega la API en Azure SIN Azure CLI (nada de 'az login').
# Usa el "publish profile" que se baja del portal y la API de Kudu (SCM) del App Service.
#
# Uso:
#   powershell -ExecutionPolicy Bypass -File deploy/deploy-api-sin-az.ps1 `
#       -WebApp tapepora-api-1234 -PublishProfile "C:\ruta\tapepora-api-1234.PublishSettings"
#
# Requisitos: la Web App ya creada en el portal, y las migraciones ya aplicadas
# (deploy/aplicar-migraciones.ps1).
param(
    [Parameter(Mandatory = $true)][string]$WebApp,
    [Parameter(Mandatory = $true)][string]$PublishProfile,
    [string]$ConnectionString = "",
    [string]$JwtKey = "",
    [string]$SemillaClave = "",
    [string]$CorsOrigin = "",
    [string]$GroqApiKey = "",
    [string]$OpenRouterApiKey = "",
    [switch]$SoloDesplegar,
    [string]$PublishDir = ""
)

$ErrorActionPreference = "Stop"
$repo = Split-Path $PSScriptRoot -Parent

function Paso($t) { Write-Host "`n== $t" -ForegroundColor Cyan }
function Aviso($t) { Write-Host "   $t" -ForegroundColor DarkGray }

# --- credenciales del publish profile ---------------------------------------
if (-not (Test-Path $PublishProfile)) { throw "No encontré el publish profile: $PublishProfile" }
[xml]$perfil = Get-Content $PublishProfile
$nodo = $perfil.publishData.publishProfile | Where-Object { $_.publishMethod -eq "MSDeploy" } | Select-Object -First 1
if (-not $nodo) { $nodo = $perfil.publishData.publishProfile | Select-Object -First 1 }
if (-not $nodo.userName -or -not $nodo.userPWD) { throw "El publish profile no tiene userName/userPWD." }

$par = "$($nodo.userName):$($nodo.userPWD)"
$auth = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($par))
$scm = "https://$WebApp.scm.azurewebsites.net"
$apiUrl = "https://$WebApp.azurewebsites.net"
Aviso "Web App: $WebApp"

# --- application settings por la API de Kudu --------------------------------
if (-not $SoloDesplegar) {
    Paso "Configurando variables de entorno"

    if (-not $ConnectionString) {
        Write-Host "Pegá la cadena ADO.NET de Azure SQL (portal > base > Connection strings)" -ForegroundColor Yellow
        $ConnectionString = Read-Host "Cadena"
    }
    if (-not $ConnectionString -or $ConnectionString -notmatch "database\.windows\.net") {
        throw "La cadena de conexión no parece de Azure (falta *.database.windows.net)."
    }

    if (-not $GroqApiKey) {
        $lista = & dotnet user-secrets list --project (Join-Path $repo "TapePora.API") 2>$null
        $l = $lista | Where-Object { $_ -match "^Groq:ApiKey" }
        if ($l) { $GroqApiKey = ($l -replace "^Groq:ApiKey\s*=\s*", "").Trim() }
    }
    if (-not $GroqApiKey) { $GroqApiKey = Read-Host "Groq API key (IA primaria)" }

    if (-not $OpenRouterApiKey) {
        $lista = & dotnet user-secrets list --project (Join-Path $repo "TapePora.API") 2>$null
        $l = $lista | Where-Object { $_ -match "^OpenRouter:ApiKey" }
        if ($l) { $OpenRouterApiKey = ($l -replace "^OpenRouter:ApiKey\s*=\s*", "").Trim() }
    }

    # Jwt__Key tiene que ser estable: si se regenera en cada deploy, se invalidan las sesiones.
    if (-not $JwtKey) {
        $b = New-Object byte[] 48
        [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
        $JwtKey = [Convert]::ToBase64String($b)
        Write-Host "   Jwt__Key generada (guardala si vas a redesplegar): $JwtKey" -ForegroundColor Yellow
    }
    if (-not $SemillaClave) {
        $b2 = New-Object byte[] 12
        [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b2)
        $SemillaClave = [Convert]::ToBase64String($b2)
        Write-Host "   Semilla__Clave generada (cuentas demo): $SemillaClave" -ForegroundColor Yellow
    }

    $ajustes = [ordered]@{
        "Database__Provider"              = "SqlServer"
        "ConnectionStrings__DefaultConnection" = $ConnectionString
        "Jwt__Key"                        = $JwtKey
        "Semilla__Clave"                  = $SemillaClave
        "Groq__ApiKey"                    = $GroqApiKey
        "TikyMemoria__ConnectionString"   = "Data Source=/home/tiky-memory.db"
        "Ia__TiempoLimiteSegundos"        = "8"
        "ASPNETCORE_ENVIRONMENT"          = "Production"
    }
    if ($OpenRouterApiKey) { $ajustes["OpenRouter__ApiKey"] = $OpenRouterApiKey }
    if ($CorsOrigin) { $ajustes["Cors__OrigenPermitidoUI"] = $CorsOrigin }

    $json = $ajustes | ConvertTo-Json -Compress
    $tmp = Join-Path $env:TEMP "tp-settings.json"
    Set-Content -Path $tmp -Value $json -Encoding UTF8

    Invoke-RestMethod -Uri "$scm/api/settings" -Method Post -Headers @{ Authorization = $auth } `
        -ContentType "application/json" -InFile $tmp | Out-Null
    Remove-Item $tmp -Force
    Aviso "cargadas $($ajustes.Count) variables (la app se reinicia sola)"
}

# --- publish + zip deploy ---------------------------------------------------
Paso "Publicando (Release)"
Push-Location $repo
try {
    if (-not $PublishDir) { $PublishDir = Join-Path $PSScriptRoot "publish" }
    if (Test-Path $PublishDir) { Remove-Item $PublishDir -Recurse -Force }
    & dotnet publish TapePora.API -c Release -o $PublishDir
    if ($LASTEXITCODE -ne 0) { throw "Falló 'dotnet publish' (exit $LASTEXITCODE)" }
}
finally { Pop-Location }

Paso "Empaquetando"
$zip = Join-Path $env:TEMP "tapepora-api.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path (Join-Path $PublishDir "*") -DestinationPath $zip

Paso "Subiendo a la Web App (zipdeploy)"
$resp = Invoke-WebRequest -Uri "$scm/api/zipdeploy?isAsync=false" -Method Post `
    -Headers @{ Authorization = $auth } -ContentType "application/zip" `
    -InFile $zip -UseBasicParsing -TimeoutSec 600
Aviso "HTTP $($resp.StatusCode)"
Remove-Item $zip -Force

Write-Host "`n== Desplegado: $apiUrl" -ForegroundColor Green
Write-Host "   Cold start de F1: el primer request tarda 20-40 s."
Write-Host "   Verificá con: powershell -File deploy/verificar.ps1 -ApiUrl $apiUrl"
