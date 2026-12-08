# Despliega la API en MonsterASP.NET (plan Free: IIS + MSSQL, sin tarjeta).
#
# Dos modos de subida:
#   FTP       (recomendado: siempre existe, no depende de msdeploy)  -> -Modo Ftp -FtpHost -FtpUser -FtpPassword
#   WebDeploy (si el panel te da el sitio con Web Deploy)            -> -Modo WebDeploy -SiteUrl
#
# Ejemplo:
#   powershell -ExecutionPolicy Bypass -File deploy/deploy-monsterasp.ps1 `
#       -Modo Ftp -FtpHost "ftp://tusitio.runasp.net" -FtpUser "..." -FtpPassword "..." `
#       -ConnectionString "<cadena MSSQL del panel>"
#
# Las variables de entorno van inyectadas en el web.config publicado (IIS no tiene
# "Application settings"), así que no hay que cargarlas a mano en el panel.
param(
    [ValidateSet("Ftp", "WebDeploy")][string]$Modo = "Ftp",
    [string]$FtpHost = "",
    [string]$FtpUser = "",
    [string]$FtpPassword = "",
    [string]$FtpBasePath = "",
    [string]$SiteUrl = "",
    [string]$DestPath = "",
    [string]$PublishSettings = "",
    [string]$ConnectionString = "",
    [string]$CorsOrigin = "",
    [string]$JwtKey = "",
    [string]$SemillaClave = "",
    [string]$GroqApiKey = "",
    [string]$OpenRouterApiKey = "",
    [switch]$SoloDesplegar,
    [string]$PublishDir = ""
)

$ErrorActionPreference = "Stop"
$repo = Split-Path $PSScriptRoot -Parent

function Paso($t) { Write-Host "`n== $t" -ForegroundColor Cyan }
function Aviso($t) { Write-Host "   $t" -ForegroundColor DarkGray }

# --- perfil de publicación (opcional, para Web Deploy) -----------------------
if ($PublishSettings) {
    if (-not (Test-Path $PublishSettings)) { throw "No encontré el perfil: $PublishSettings" }
    [xml]$perfil = Get-Content $PublishSettings
    $nodo = $perfil.publishData.publishProfile | Where-Object { $_.publishMethod -eq "MSDeploy" } | Select-Object -First 1
    if (-not $nodo) { throw "El perfil no tiene un destino Web Deploy (MSDeploy)." }
    # publishUrl viene SIN puerto (ej. site115730.siteasp.net) y Web Deploy usa el 8172
    $purl = $nodo.publishUrl
    if ($purl -notmatch ":\d+$") { $purl = "${purl}:8172" }
    $SiteUrl = "https://$purl/msdeploy.axd?site=$($nodo.msdeploySite)"
    if ($nodo.userName) { $FtpUser = $nodo.userName }
    if ($nodo.userPWD) { $FtpPassword = $nodo.userPWD }
    Aviso "destino: $($nodo.msdeploySite)"
}

# --- variables de entorno ----------------------------------------------------
$elegir = @{}
if (-not $SoloDesplegar) {
    Paso "Preparando variables de entorno (van al web.config)"

    if (-not $ConnectionString) {
        Write-Host "Pegá la cadena de conexión MSSQL del panel de MonsterASP" -ForegroundColor Yellow
        $ConnectionString = Read-Host "Cadena"
    }
    if (-not $ConnectionString) { throw "La cadena de conexión es obligatoria." }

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

    if (-not $JwtKey) {
        $b = New-Object byte[] 48
        [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
        $JwtKey = [Convert]::ToBase64String($b)
        Write-Host "   Jwt__Key generada (guardala para próximos deploys): $JwtKey" -ForegroundColor Yellow
    }
    if (-not $SemillaClave) {
        $b2 = New-Object byte[] 12
        [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b2)
        $SemillaClave = [Convert]::ToBase64String($b2)
        Write-Host "   Semilla__Clave (cuentas demo): $SemillaClave" -ForegroundColor Yellow
    }

    $elegir = [ordered]@{
        "Database__Provider"                   = "SqlServer"
        "ConnectionStrings__DefaultConnection" = $ConnectionString
        "Jwt__Key"                             = $JwtKey
        "Semilla__Clave"                       = $SemillaClave
        "Groq__ApiKey"                         = $GroqApiKey
        # ruta relativa: en IIS el directorio de trabajo es la raíz del sitio
        "TikyMemoria__ConnectionString"        = "Data Source=tiky-memory.db"
        # MonsterASP: el SQL no es alcanzable desde fuera, así que la API migra al arrancar.
        "Database__AplicarMigracionesAlIniciar" = "true"
        "Ia__TiempoLimiteSegundos"             = "8"
        "ASPNETCORE_ENVIRONMENT"               = "Production"
    }
    if ($OpenRouterApiKey) { $elegir["OpenRouter__ApiKey"] = $OpenRouterApiKey }
    if ($CorsOrigin) { $elegir["Cors__OrigenPermitidoUI"] = $CorsOrigin }
}

# --- publish -----------------------------------------------------------------
Paso "Publicando (Release)"
Push-Location $repo
try {
    if (-not $PublishDir) { $PublishDir = Join-Path $PSScriptRoot "publish" }
    if (Test-Path $PublishDir) { Remove-Item $PublishDir -Recurse -Force }
    & dotnet publish TapePora.API -c Release -o $PublishDir
    if ($LASTEXITCODE -ne 0) { throw "Falló 'dotnet publish' (exit $LASTEXITCODE)" }
}
finally { Pop-Location }

# --- poda: el servidor es Windows -------------------------------------------
# OJO: conservar win-x86 además de win-x64. Si el application pool corre en 32 bits,
# SqlClient busca SNI nativo x86 y sin él la API no arranca (DllNotFoundException).
Paso "Podando binarios de otras plataformas"
$run = Join-Path $PublishDir "runtimes"
if (Test-Path $run) {
    $antes = (Get-ChildItem $run -Recurse -File | Measure-Object Length -Sum).Sum
    Get-ChildItem $run -Directory | Where-Object { $_.Name -notin @("win-x64", "win-x86", "win") } | Remove-Item -Recurse -Force
    Get-ChildItem $PublishDir -Directory | Where-Object { $_.Name -like "BuildHost-*" } | Remove-Item -Recurse -Force
    # El publish framework-dependent trae SNI solo para la arquitectura del host de build;
    # completar ambas arquitecturas desde el paquete NuGet si falta alguna.
    foreach ($arch in @("win-x64", "win-x86")) {
        $destino = Join-Path $run "$arch\native\Microsoft.Data.SqlClient.SNI.dll"
        if (-not (Test-Path $destino)) {
            $origen = Get-ChildItem (Join-Path $env:USERPROFILE ".nuget\packages\microsoft.data.sqlclient.sni.runtime\*\runtimes\$arch\native\Microsoft.Data.SqlClient.SNI.dll") -ErrorAction SilentlyContinue |
                Sort-Object FullName -Descending | Select-Object -First 1
            if ($origen) {
                New-Item -ItemType Directory -Force -Path (Split-Path $destino) | Out-Null
                Copy-Item $origen.FullName $destino -Force
                Aviso "SNI $arch completado desde NuGet: $($origen.Directory.Parent.Parent.Parent.Name)"
            } else {
                Write-Warning "Falta SNI para $arch y no está en el cache NuGet."
            }
        }
    }
    $despues = (Get-ChildItem $run -Recurse -File | Measure-Object Length -Sum).Sum
    Aviso ("runtimes: {0:N0} MB -> {1:N0} MB" -f ($antes / 1MB), ($despues / 1MB))
}

# --- web.config con las variables -------------------------------------------
if ($elegir.Count -gt 0) {
    Paso "Inyectando $($elegir.Count) variables en web.config"
    $wc = Join-Path $PublishDir "web.config"
    if (-not (Test-Path $wc)) { throw "El publish no generó web.config." }
    [xml]$xml = Get-Content $wc
    $nodoAsp = $xml.SelectSingleNode('/configuration/location/system.webServer/aspNetCore')
    if (-not $nodoAsp) { $nodoAsp = $xml.SelectSingleNode('/configuration/system.webServer/aspNetCore') }
    if (-not $nodoAsp) { throw "web.config sin nodo <aspNetCore>: no se pueden inyectar las variables." }

    if ($nodoAsp.environmentVariables) { $nodoAsp.environmentVariables.RemoveAll() }
    $nodoVars = $xml.CreateElement("environmentVariables")
    [void]$nodoAsp.AppendChild($nodoVars)
    foreach ($clave in $elegir.Keys) {
        $ev = $xml.CreateElement("environmentVariable")
        $ev.SetAttribute("name", $clave)
        $ev.SetAttribute("value", [string]$elegir[$clave])
        [void]$nodoVars.AppendChild($ev)
    }
    $xml.Save($wc)

    [xml]$chk = Get-Content $wc
    $guardo = $chk.SelectSingleNode('/configuration/location/system.webServer/aspNetCore/environmentVariables')
    if (-not $guardo -or @($guardo.environmentVariable).Count -ne $elegir.Count) {
        throw "No se pudieron escribir todas las variables en web.config."
    }
    Aviso "ok: $($elegir.Count) variables (deploy/publish está gitignoreado)"
}

# --- subida -----------------------------------------------------------------
if ($Modo -eq "Ftp") {
    if (-not $FtpHost -or -not $FtpUser -or -not $FtpPassword) {
        throw "Para FTP hacen falta -FtpHost -FtpUser -FtpPassword (los da el panel de MonsterASP)."
    }
    $base = $FtpHost.TrimEnd("/")
    if ($base -notmatch "^ftp") { $base = "ftp://$base" }
    # en MonsterASP el sitio vive en /wwwroot
    if ($FtpBasePath) {
        $sub = "/" + $FtpBasePath.Trim("/")
        $base = $base + $sub
    }

    Paso "Subiendo por FTP a $base"
    $archivos = Get-ChildItem $PublishDir -Recurse -File
    Aviso "$($archivos.Count) archivos"

    $script:subidos = 0
    $script:fallidos = @()
    $carpetas = @{}
    foreach ($archivo in $archivos) {
        $rel = $archivo.FullName.Substring($PublishDir.Length).TrimStart("\", "/").Replace("\", "/")
        $partes = $rel -split "/"
        # crea las carpetas intermedias una sola vez
        for ($i = 1; $i -lt $partes.Count; $i++) {
            $sub = ($partes[0..($i - 1)] -join "/")
            if (-not $carpetas.ContainsKey($sub)) {
                try {
                    $req = [System.Net.FtpWebRequest]::Create("$base/$sub")
                    $req.Method = [System.Net.WebRequestMethods+Ftp]::MakeDirectory
                    $req.Credentials = New-Object System.Net.NetworkCredential($FtpUser, $FtpPassword)
                    $req.UsePassive = $true
                    $req.UseBinary = $true
                    $req.KeepAlive = $false
                    $req.GetResponse().Close()
                } catch { }
                $carpetas[$sub] = $true
            }
        }
        try {
            $req = [System.Net.FtpWebRequest]::Create("$base/$rel")
            $req.Method = [System.Net.WebRequestMethods+Ftp]::UploadFile
            $req.Credentials = New-Object System.Net.NetworkCredential($FtpUser, $FtpPassword)
            $req.UsePassive = $true
            $req.UseBinary = $true
            $req.KeepAlive = $false
            $contenido = [IO.File]::ReadAllBytes($archivo.FullName)
            $req.ContentLength = $contenido.Length
            $stream = $req.GetRequestStream()
            $stream.Write($contenido, 0, $contenido.Length)
            $stream.Close()
            $req.GetResponse().Close()
            $script:subidos++
        } catch {
            $script:fallidos += "$rel ($($_.Exception.Message))"
        }
    }

    Write-Host "`n   subidos: $($script:subidos) / $($archivos.Count)"
    if ($script:fallidos.Count -gt 0) {
        Write-Host "   fallaron $($script:fallidos.Count):" -ForegroundColor Red
        $script:fallidos | Select-Object -First 8 | ForEach-Object { Write-Host "   - $_" -ForegroundColor Red }
        throw "La subida por FTP quedó incompleta."
    }
    $baseApp = $base -replace "^ftp://", "https://"
    Write-Host "`n== Desplegado: $baseApp" -ForegroundColor Green
}
else {
    $msdeploy = @(
        "C:\Program Files\IIS\Microsoft Web Deploy V3\msdeploy.exe",
        "C:\Program Files (x86)\IIS\Microsoft Web Deploy V3\msdeploy.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $msdeploy) { throw "No encontré msdeploy.exe. Instalá Web Deploy: https://aka.ms/webdeploydownload" }
    if (-not $SiteUrl) { throw "Para Web Deploy hace falta -SiteUrl (https://SITIO:8172/msdeploy.axd?site=SITIO)." }
    if (-not $FtpUser -or -not $FtpPassword) { throw "Para Web Deploy hacen falta -FtpUser y -FtpPassword." }

    # MonsterASP documenta el destino como el ID del sitio (siteXXXXXX), que viaja en ?site=
    if (-not $DestPath) {
        $m = [regex]::Match($SiteUrl, "[?&]site=([^&]+)")
        if ($m.Success) { $DestPath = $m.Groups[1].Value }
        else { throw "No pude deducir el ID del sitio: pasá -DestPath siteXXXXXX." }
    }

    Paso "Subiendo por Web Deploy a '$DestPath'"
    & $msdeploy -verb:sync `
        -source:contentPath="$PublishDir" `
        -dest:"contentPath=$DestPath,computerName=$SiteUrl,userName=$FtpUser,password=$FtpPassword,authtype=Basic,includeAcls=False" `
        -allowUntrusted `
        -disableLink:AppPoolExtension `
        -disableLink:ContentExtension `
        -disableLink:CertificateExtension `
        -verbose 2>&1 |
        Select-String -Pattern "Total changes|error|Error|ERROR" | Select-Object -Last 6
    if ($LASTEXITCODE -ne 0) {
        throw "Falló msdeploy (exit $LASTEXITCODE). Revisá que WebDeploy esté ENABLED en el panel y que el password sea el de la tarjeta."
    }

    $baseApp = ($SiteUrl -split "/msdeploy")[0]
    Write-Host "`n== Desplegado: $baseApp" -ForegroundColor Green
}

Write-Host "   Verificá con: powershell -File deploy/verificar.ps1 -ApiUrl <url de tu sitio>"
Write-Host "   Si da 500, mirá logs\stdout*.log por FTP (o stdoutLogEnabled=true en web.config)."
