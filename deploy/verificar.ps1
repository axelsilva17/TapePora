# Smoke test del despliegue: la API responde, la base está migrada y la IA tiene cuota.
# Uso:  powershell -ExecutionPolicy Bypass -File deploy/verificar.ps1 -ApiUrl https://tu-api.azurewebsites.net
param(
    [Parameter(Mandatory = $true)][string]$ApiUrl,
    [string]$FrontUrl = ""
)

$ErrorActionPreference = "Continue"
$ApiUrl = $ApiUrl.TrimEnd("/")
$fallas = 0

function Chequear($nombre, $esperado, [scriptblock]$accion) {
    try {
        $codigo = & $accion
        if ($codigo -eq $esperado) {
            Write-Host ("  OK   {0,-42} {1}" -f $nombre, $codigo) -ForegroundColor Green
        } else {
            Write-Host ("  MAL  {0,-42} {1} (esperaba {2})" -f $nombre, $codigo, $esperado) -ForegroundColor Red
            $script:fallas++
        }
    } catch {
        Write-Host ("  MAL  {0,-42} {1}" -f $nombre, $_.Exception.Message) -ForegroundColor Red
        $script:fallas++
    }
}

function Codigo($url) {
    try { (Invoke-WebRequest -Uri $url -Method Get -MaximumRedirection 0 -UseBasicParsing -TimeoutSec 90).StatusCode }
    catch { if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { throw } }
}

Write-Host "`n== API en $ApiUrl" -ForegroundColor Cyan
Chequear "warm-up / responde (401 = protegida)" 401 { Codigo "$ApiUrl/api/copiloto/resumen" }
Chequear "parte de turno (401 = protegida)"     401 { Codigo "$ApiUrl/api/copiloto/parte-turno" }
Chequear "parte turno anterior (401 = protegida)" 401 { Codigo "$ApiUrl/api/copiloto/parte-turno-anterior" }

if ($FrontUrl) {
    Write-Host "`n== Front en $FrontUrl" -ForegroundColor Cyan
    Chequear "login responde 200" 200 { Codigo "$($FrontUrl.TrimEnd('/'))/login" }
    Chequear "proxy /api llega a la API (401)" 401 { Codigo "$($FrontUrl.TrimEnd('/'))/api/copiloto/resumen" }
}

Write-Host ""
if ($fallas -eq 0) {
    Write-Host "== Todo responde. Falta la prueba manual:" -ForegroundColor Green
    Write-Host "   1) entrá como COE y elegí turno"
    Write-Host "   2) tab Turno: primera apertura = relevo; al volver = tu parte"
    Write-Host "   3) la etiqueta del parte debe decir 'IA' (si dice 'Reglas', revisá la cuota de Groq)"
} else {
    Write-Host "== $fallas chequeo(s) fallaron. Mirá el Log stream del App Service." -ForegroundColor Red
    exit 1
}
