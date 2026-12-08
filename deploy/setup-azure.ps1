# Provisiona en Azure todo lo necesario para la demo, con tiers gratuitos.
# Idempotente: si un recurso existe, sigue adelante.
# Uso:  powershell -ExecutionPolicy Bypass -File deploy/setup-azure.ps1
param(
    [string]$CorsOrigin = "",
    [string]$SemillaClave = "",
    [string]$GroqApiKey = "",
    [string]$OpenRouterApiKey = ""
)

$ErrorActionPreference = "Stop"
. "$PSScriptRoot/deploy.config.ps1"
$repo = Split-Path $PSScriptRoot -Parent

function Paso($texto) { Write-Host "`n== $texto" -ForegroundColor Cyan }
function Aviso($texto) { Write-Host "   $texto" -ForegroundColor DarkGray }

# --- 1. Azure CLI y sesión ---------------------------------------------------
Paso "Verificando Azure CLI"
$az = Get-Command az -ErrorAction SilentlyContinue
if (-not $az) {
    # Azure CLI instalado con 'pip install --user': queda en la carpeta de scripts de Python del usuario
    $candidatos = Get-ChildItem -Path (Join-Path $env:APPDATA "Python") -Directory -ErrorAction SilentlyContinue |
        ForEach-Object { Join-Path $_.FullName "Scripts\az.bat" } |
        Where-Object { Test-Path $_ }
    if (-not $candidatos) {
        $candidatos = Get-ChildItem -Path (Join-Path $env:APPDATA "Python") -Directory -ErrorAction SilentlyContinue |
            ForEach-Object { Join-Path $_.FullName "Scripts\az.cmd" } |
            Where-Object { Test-Path $_ }
    }
    if ($candidatos) {
        $az = @($candidatos)[0]
        $env:PATH = "$($env:PATH);$(Split-Path $az)"
    }
    else { throw "No encontré 'az'. Instalalo con: pip install --user azure-cli" }
}
Aviso "az: $az"

az account show 1>$null 2>$null
if ($LASTEXITCODE -ne 0) {
    # device code: no depende del navegador ni de la app de Microsoft de la máquina
    Paso "Iniciando sesión en Azure (device code)"
    Write-Host "Si no hay suscripción en la cuenta, esto falla: creá primero el free account en https://azure.microsoft.com/free" -ForegroundColor Yellow
    az login --use-device-code
    az account show 1>$null 2>$null
    if ($LASTEXITCODE -ne 0) {
        throw "La cuenta no tiene suscripción de Azure (o el login no se completó). Creá el free account y volvé a intentar."
    }
}

$sufijo = Get-Random -Minimum 1000 -Maximum 9999
$sqlServer = "$($Config.SqlServerPrefix)-$sufijo"
$webApp = "$($Config.BaseName)-$sufijo"
$rg = $Config.ResourceGroup
$loc = $Config.Location

# --- 2. Resource group ------------------------------------------------------
Paso "Resource group '$rg' en $loc"
az group create -n $rg -l $loc -o none

# --- 3. Azure SQL (free tier) ----------------------------------------------
Paso "Servidor SQL '$sqlServer'"
$password = Read-Host -AsSecureString "Password para '$($Config.SqlAdmin)' (anotala, la vas a necesitar)"
$plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))

az sql server create -n $sqlServer -g $rg -l $loc -u $Config.SqlAdmin -p $plain -o none
Aviso "servidor creado: $sqlServer.database.windows.net"

Paso "Base '$($Config.DbName)' con free offer (serverless, auto-pausa)"
az sql db create -n $Config.DbName -s $sqlServer -g $rg `
    --edition GeneralPurpose --compute-model Serverless `
    --use-free-limit --auto-pause-delay 60 --min-capacity 0.5 --max-size 32GB -o none
Aviso "100.000 vCore-segundos y 32 GB por mes, gratis"

Paso "Firewall: servicios de Azure + tu IP actual"
az sql server firewall-rule create -n AllowAzureServices -s $sqlServer -g $rg `
    --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0 -o none
$miIp = (Invoke-RestMethod -Uri "https://api.ipify.org?format=json").ip
az sql server firewall-rule create -n MiIp -s $sqlServer -g $rg `
    --start-ip-address $miIp --end-ip-address $miIp -o none
Aviso "tu IP ($miIp) habilitada (necesaria para correr migraciones)"

$cadena = "Server=tcp:$sqlServer.database.windows.net,1433;Initial Catalog=$($Config.DbName);" +
          "Persist Security Info=False;User ID=$($Config.SqlAdmin);Password=$plain;" +
          "MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;"

# --- 4. App Service (plan F1 free, Linux) -----------------------------------
Paso "Plan de App Service '$($Config.AppServicePlan)' (F1 free)"
az appservice plan create -n $Config.AppServicePlan -g $rg -l $loc --sku F1 --is-linux -o none

Paso "Runtime .NET 10 disponible en Linux"
$runtimes = @(az webapp list-runtimes --os linux --query "[?starts_with(@, 'DOTNETCORE')]" -o tsv 2>$null)
if ($runtimes.Count -eq 0) { throw "'az' no devolvió runtimes (¿sesión vencida? Probá: az login)" }
$runtime = ($runtimes | Where-Object { $_ -match "DOTNETCORE\|10\." } | Select-Object -First 1)
if (-not $runtime) {
    Write-Host "  Runtimes .NET disponibles en Linux: $($runtimes -join ', ')" -ForegroundColor Yellow
    throw "Azure no ofrece .NET 10 en Linux en esta suscripción. Opciones: (a) crear la Web App como WINDOWS con .NET 10, o (b) publicar self-contained: dotnet publish TapePora.API -c Release -r linux-x64 --self-contained -o deploy/publish y desplegar a mano."
}
Aviso "runtime: $runtime"

Paso "Web App '$webApp'"
az webapp create -n $webApp -g $rg -p $Config.AppServicePlan --runtime $runtime -o none
$apiUrl = "https://$webApp.azurewebsites.net"
Aviso "URL: $apiUrl"

# --- 5. Secretos -------------------------------------------------------------
Paso "Preparando claves"
if (-not $GroqApiKey) {
    $lista = & dotnet user-secrets list --project (Join-Path $repo "TapePora.API") 2>$null
    $linea = $lista | Where-Object { $_ -match "^Groq:ApiKey" }
    if ($linea) { $GroqApiKey = ($linea -replace "^Groq:ApiKey\s*=\s*", "").Trim() }
}
if (-not $GroqApiKey) { $GroqApiKey = Read-Host "Groq API key (IA primaria)" }

if (-not $OpenRouterApiKey) {
    $lista = & dotnet user-secrets list --project (Join-Path $repo "TapePora.API") 2>$null
    $linea = $lista | Where-Object { $_ -match "^OpenRouter:ApiKey" }
    if ($linea) { $OpenRouterApiKey = ($linea -replace "^OpenRouter:ApiKey\s*=\s*", "").Trim() }
}

$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$jwtKey = [Convert]::ToBase64String($bytes)
if (-not $SemillaClave) {
    $bytes2 = New-Object byte[] 12
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes2)
    $SemillaClave = [Convert]::ToBase64String($bytes2)
}

# --- 6. Variables de entorno de la API --------------------------------------
Paso "Application settings de la Web App"
$settings = @(
    "Database__Provider=SqlServer",
    "ConnectionStrings__DefaultConnection=$cadena",
    "Jwt__Key=$jwtKey",
    "Semilla__Clave=$SemillaClave",
    "Groq__ApiKey=$GroqApiKey",
    "TikyMemoria__ConnectionString=Data Source=/home/tiky-memory.db",
    "Ia__TiempoLimiteSegundos=8",
    "ASPNETCORE_ENVIRONMENT=Production"
)
if ($OpenRouterApiKey) { $settings += "OpenRouter__ApiKey=$OpenRouterApiKey" }
if ($CorsOrigin) { $settings += "Cors__OrigenPermitidoUI=$CorsOrigin" }
az webapp config appsettings set -g $rg -n $webApp --settings @settings -o none
Aviso "cargadas $($settings.Count) variables"

# --- 7. Resumen -------------------------------------------------------------
Paso "Listo"
Write-Host "  Web App:      $apiUrl"
Write-Host "  Base:         $sqlServer.database.windows.net / $($Config.DbName)"
Write-Host "  Usuario SQL:  $($Config.SqlAdmin)"
Write-Host "  SemillaClave: $SemillaClave    <- cuentas demo"
Write-Host "  (Jwt__Key y password SQL no se muestran: quedaron en Azure)"
Write-Host ""
Write-Host "Siguiente paso:" -ForegroundColor Yellow
Write-Host "  1) powershell -ExecutionPolicy Bypass -File deploy/aplicar-migraciones.ps1"
Write-Host "  2) powershell -ExecutionPolicy Bypass -File deploy/deploy-api.ps1"
Write-Host "  3) En Vercel: API_URL = $apiUrl  (y volvé a correr este script con -CorsOrigin https://tu-app.vercel.app)"
