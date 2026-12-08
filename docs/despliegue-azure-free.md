# Despliegue free de TapePora (Azure App Service + Azure SQL + Vercel)

Guía para una **demo publicada en internet** con costo ~USD 0, sin cambiar una línea de código.
Stack: API .NET 10 en **Azure App Service (plan F1 free)**, base **Azure SQL Database (free tier)**,
front Next.js en **Vercel (Hobby)**.

> Requisito de cuenta: **Azure free account** (no hace falta ser estudiante). Pide **tarjeta de
> crédito** con compras internacionales para verificar identidad; hace un cargo temporal de ~USD 1
> que se devuelve. `Azure for Students` (sin tarjeta) también sirve si podés verificarte con el
> email de la facultad. **`Azure for Students Starter` NO sirve**: no incluye SQL Database.

---

## Camino rápido: scripts listos

**Entorno ya preparado en esta máquina:** Azure CLI 2.94.1 (vía `pip install --user`, en
`%APPDATA%\Python\Python312\Scripts\az.bat`, agregado al PATH del usuario), `dotnet-ef` 10.0.9,
Node 24. Lo único que falta es tu `az login` con la cuenta de Azure.

Todo lo de abajo está automatizado en `deploy/`. Si preferís el portal, seguí los pasos 1–7 a mano.

```powershell
# 1. Provisiona: resource group, Azure SQL (free), App Service F1, firewall y TODAS las claves
powershell -ExecutionPolicy Bypass -File deploy/setup-azure.ps1

# 2. Migraciones contra la base de Azure (pega la cadena ADO.NET que te da el paso 1)
powershell -ExecutionPolicy Bypass -File deploy/aplicar-migraciones.ps1

# 3. Publica la API (publish + zip deploy)
powershell -ExecutionPolicy Bypass -File deploy/deploy-api.ps1

# 4. Verifica que todo responda
powershell -ExecutionPolicy Bypass -File deploy/verificar.ps1 -ApiUrl https://tu-api.azurewebsites.net
```

| Archivo | Para qué |
|---|---|
| `deploy/deploy.config.ps1` | Región, nombres y plan (sin secretos) |
| `deploy/setup-azure.ps1` | Crea SQL + App Service + application settings; genera `Jwt__Key` y `Semilla__Clave` |
| `deploy/aplicar-migraciones.ps1` | `dotnet ef database update` contra Azure (no toca tus secretos locales) |
| `deploy/deploy-api.ps1` | `dotnet publish` + zip deploy + restart |
| `deploy/deploy-api-sin-az.ps1` | Igual que el anterior pero **sin `az`**: settings por API de Kudu + `zipdeploy` con el publish profile |
| `deploy/verificar.ps1` | Smoke test: rutas protegidas, proxy del front |
| `deploy/migraciones-azure.sql` | Script idempotente, por si preferís el Query editor |

El script de setup lee la key de Groq desde user-secrets (o te la pide) y **no** imprime el
password SQL ni el `Jwt__Key`: quedan sólo en Azure.

---

## Si `az login` no funciona (sin Azure CLI)

`az login` abre el navegador y puede trabarse. Dos salidas, en orden de facilidad:

**1. Device code (sigue usando la CLI, sin el programa de Microsoft):**

```powershell
az login --use-device-code
```

Te imprime un código y una URL (`https://microsoft.com/devicelogin`). Abrís esa página **en
cualquier** navegador o en el celular, pegas el código y listo. No usa la app de Microsoft de tu PC.

**2. Camino sin CLI (portal + publish profile):**

1. Creá a mano en el portal los pasos **1 (Azure SQL)** y **3 (App Service)** de esta guía.
2. Aplicá migraciones: `deploy/aplicar-migraciones.ps1` (no necesita `az`).
3. Descargá el perfil: Web App → **Get publish profile** → guardalo **fuera del repo**.
4. Desplegá:

```powershell
powershell -ExecutionPolicy Bypass -File deploy/deploy-api-sin-az.ps1 `
  -WebApp tapepora-api-1234 -PublishProfile "C:\ruta\tapepora-api-1234.PublishSettings"
```

Ese script hace **todo** sin `az`: carga las application settings por la API de Kudu del App
Service (mismas variables de la tabla del paso 5), publica, empaqueta y sube por `zipdeploy`.
El publish profile contiene credenciales de despliegue: el `.gitignore` ya las excluye.

---

## 0. Antes de empezar

### Crear la suscripción (esto lo hacés una sola vez, en el navegador)

Entrá a **https://azure.microsoft.com/free** → *Start free*. **No** uses el formulario de
"Azure for Students" si no te verifica.

- [ ] Tarjeta **de crédito** (no débito ni prepaga), con **compras internacionales habilitadas**.
- [ ] Nombre, dirección, código postal y teléfono **exactamente** como figuran en el banco
      (una diferencia mínima la rechaza).
- [ ] País de la cuenta = país de la tarjeta.
- [ ] Hace un cargo de verificación de ~USD 1 y lo devuelve.

Si la rechaza: llamá al banco para autorizar el intento internacional y probá de nuevo en
incógnito, sin bloqueadores. Si dice que la cuenta ya usó el free tier, usá otra cuenta Microsoft.

Comprobá que quedó: en una terminal nueva,

```powershell
az login --use-device-code     # abre https://login.microsoft.com/device con un código
az account list -o table       # debe listar tu suscripción
```

> Si `az account list` dice *"No subscriptions found"*, el free account **no** se creó: la CLI no
> puede provisionar nada sin suscripción.

- [ ] Cuenta de GitHub con el repo (Vercel la necesita).
- [ ] `dotnet ef` instalado local (`dotnet tool install --global dotnet-ef`).
- [ ] Una clave de **Groq** (la IA primaria). La de este proyecto está en user-secrets.
- [ ] Elegí una **región** cercana: `Brazil South` (menor latencia desde Argentina) o `East US`.

---

## 1. Crear la base: Azure SQL Database (free tier)

Portal → **Create a resource → SQL Database**.

| Campo | Valor |
|---|---|
| Resource group | `rg-tapepora` (nuevo) |
| Database name | `TapePoraDb` |
| Server | **Create new**: `tapepora-sql` / región / login `tapeporaadmin` / password fuerte |
| Workload environment | **Development** |
| Compute + storage | **Configure database → Free offer** (serverless, 32 GB, auto-pausa) |

- [ ] En **Networking** → *Connectivity method* `Public endpoint`.
- [ ] En **Firewall rules**: activar **Allow Azure services and resources to access this server**
      (lo necesita el App Service) y **Add current client IP address** (lo necesitás vos para
      correr las migraciones).
- [ ] Create.

Anotá la cadena de conexión (portal → la base → *Connection strings* → **ADO.NET**):

```
Server=tcp:tapepora-sql.database.windows.net,1433;Initial Catalog=TapePoraDb;Persist Security Info=False;User ID=tapeporaadmin;Password=<TU_PASSWORD>;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;
```

> `Encrypt=True;TrustServerCertificate=False` es lo correcto para Azure. No lo cambies.

---

## 2. Aplicar las migraciones EF (una sola vez)

La API **no** aplica migraciones al arrancar: hay que hacerlo antes del primer request.

**Opción A — recomendada (script idempotente, sin tocar secretos):**

```bash
dotnet ef migrations script --idempotent \
  --project TapePora.Infraestructura --startup-project TapePora.API \
  -o migraciones-azure.sql
```

Portal → tu base → **Query editor (preview)** → login con las credenciales de arriba → *New query*
→ pegar el contenido de `migraciones-azure.sql` → **Run**.

**Opción B — desde tu máquina:**

```bash
export ConnectionStrings__DefaultConnection="<la cadena ADO.NET de arriba>"
dotnet ef database update --project TapePora.Infraestructura --startup-project TapePora.API
```

- [ ] Verificá en el Query editor: `SELECT * FROM Turnos;` debe devolver 3 filas (Mañana/Tarde/Noche)
      después del primer arranque de la API (el seed corre al iniciar).

---

## 3. Crear el App Service (plan F1 free)

Portal → **Create a resource → Web App**.

| Campo | Valor |
|---|---|
| Resource group | `rg-tapepora` (el mismo) |
| Name | `tapepora-api` → queda `https://tapepora-api.azurewebsites.net` |
| Publish | **Code** |
| Runtime stack | **.NET 10 (LTS)** |
| Operating System | **Linux** |
| Region | la misma de la base |
| Pricing plan | **Free F1** (crear nuevo plan) |

> Si el portal no ofrece `.NET 10` todavía, elegí **Windows** con `.NET 10`, o publicá
> *self-contained* (ver paso 4). Los contenedores Docker personalizados **no** entran en F1.

Límites de F1 a tener en cuenta para la demo: **1 GB de RAM**, **60 minutos de CPU por día**, sin
*Always On* → la app se descarga por inactividad y el primer request tarda **20–40 s**. Antes de la
demo, hacé un "warm-up": abrí `https://tapepora-api.azurewebsites.net/api/copiloto/resumen` una vez.

---

## 4. Publicar la API

**Con VS Code (más simple):** extensión **Azure App Service** → clic derecho en `TapePora.API` →
*Deploy to Web App* → elegí `tapepora-api`.

**Con CLI:**

```bash
dotnet publish TapePora.API -c Release -o publish
cd publish && zip -r ../api.zip . && cd ..
az webapp deploy --resource-group rg-tapepora --name tapepora-api --src-path api.zip --type zip
```

---

## 5. Application settings (las claves)

App Service → **Settings → Environment variables** → *App settings*. Cargá exactamente:

| Nombre | Valor |
|---|---|
| `Database__Provider` | `SqlServer` |
| `ConnectionStrings__DefaultConnection` | la cadena ADO.NET del paso 1 |
| `Jwt__Key` | cadena aleatoria larga (32+ chars) — **nueva**, no la de desarrollo |
| `Semilla__Clave` | clave inicial de las cuentas demo |
| `Groq__ApiKey` | tu clave de Groq (IA primaria) |
| `OpenRouter__ApiKey` | opcional (fallback; el free da 50 pedidos/día) |
| `Cors__OrigenPermitidoUI` | `https://<tu-app>.vercel.app` |
| `TikyMemoria__ConnectionString` | `Data Source=/home/tiky-memory.db` |
| `Ia__TiempoLimiteSegundos` | `8` (menos que el timeout del proxy de Vercel) |
| `ASPNETCORE_ENVIRONMENT` | `Production` |

Notas:
- `__` (doble guion bajo) es cómo .NET anida configuración en variables de entorno.
- **`Semilla__Clave` es obligatoria**: con la base vacía, el seed la exige y la API **no arranca** si falta.
- `TikyMemoria__ConnectionString` apunta a `/home/tiky-memory.db`, que en App Service Linux **es
  persistente** entre reinicios y deploys. Usá una ruta **directamente bajo `/home`**: el store de
  SQLite **no crea carpetas**, así que un subdirectorio inexistente (ej. `/home/data/`) hace que la
  memoria se desactive en silencio. Sin esta variable, la memoria vive en un directorio efímero.
- Después de guardar, la app se reinicia sola.

---

## 6. Front en Vercel

- [ ] Vercel → *Add New → Project* → importá el repo.
- [ ] **Root Directory**: `TapePora.UI`.
- [ ] Framework: Next.js (autodetectado). Build: `next build`.
- [ ] **Environment Variables** → `API_URL` = `https://tapepora-api.azurewebsites.net`
      (en *Production*; si querés, también *Preview*).
- [ ] Deploy.

El `next.config.ts` ya reenvía `/api/*` y `/fotos/*` a `API_URL`, así que el navegador habla siempre
con el dominio de Vercel: la cookie de sesión queda *first-party* y CORS no interviene.

---

## 7. Verificación de la demo

- [ ] `https://tapepora-api.azurewebsites.net/api/copiloto/resumen` → **401** (existe y pide sesión).
- [ ] Abrí el front, entrá como **COE** → aparece el paso **"¿En qué turno entras?"**.
- [ ] Tab **Turno** → primera apertura muestra el **parte del turno anterior**; al volver, el parte propio.
- [ ] La etiqueta del parte dice **"IA"**. Si dice **"Reglas"**, la IA falló (ver troubleshooting).
- [ ] Reiniciá la app (App Service → Restart) y volvé a entrar: la memoria de Tiky **sigue** ahí.

---

## 8. Costos y qué pasa después

- Dentro de los tiers free: **USD 0**. El crédito de USD 200 dura **30 días**; al vencer, quedan los
  siempre-gratis (App Service F1 + Azure SQL free tier con auto-pausa).
- Azure SQL free: 100.000 vCore-segundos y 32 GB al mes. Con auto-pausa, una demo casi no consume.
- **Riesgo si te pasás de F1**: 60 min CPU/día. Si se agota, la app devuelve 503 hasta el día siguiente.
  Para una demo alcanza; si la vas a mostrar todo el día, sumá un plan B1 (~USD 13/mes) sólo ese día.

---

## 9. Troubleshooting

| Síntoma | Causa y arreglo |
|---|---|
| La API no arranca / 500 al primer request | Falta una variable obligatoria: `ConnectionStrings__DefaultConnection`, `Semilla__Clave` o `Jwt__Key`. Mirá *Log stream* del App Service. |
| Error de conexión a la base | Falta la regla de firewall "Allow Azure services" en el servidor SQL. |
| Tablas no existen | No corriste el paso 2 (migraciones). |
| El parte dice "Reglas" y no "IA" | IA sin cuota: Groq agotado o `Groq__ApiKey` mal. Revisá *Log stream*, buscá `429`. |
| Timeout/504 en el front | Vercel Hobby corta ~10 s. Bajá `Ia__TiempoLimiteSegundos` a 8 o pasá a Pro. |
| La cookie no viaja | `API_URL` debe ser **https**. Con `http` el navegador bloquea y la cookie `Secure` no se envía. |
| Primer request lentísimo | F1 sin *Always On*: cold start. Hacé warm-up antes de la demo. |
| Fotos subidas desaparecen | Viven en `wwwroot`: sobreviven reinicios, no redeploys. Para la demo alcanza. |
| Los chips de Recuerdos no aparecen nunca | Ruta de SQLite inexistente: el store **no crea carpetas**. Usá `Data Source=/home/tiky-memory.db` (directo bajo `/home`). |

---

---

## Alternativa sin Azure: MonsterASP.NET (free, sin tarjeta)

Si el free account de Azure no sale, **MonsterASP.NET tiene un plan free permanente y sin tarjeta**
que cubre exactamente lo que este proyecto necesita (verificado en su sitio):

| Free plan | |
|---|---|
| Tarjeta | **No requiere** |
| Runtime | **.NET 10 (LTS)** |
| Base | **1 MSSQL · 1 GB**, con acceso remoto (SSMS) |
| Web | 1 sitio · 5 GB · **256 MB RAM** · IIS / Windows Server 2025 |
| Dominio | subdominio gratis (`*.runasp.net`), **sin dominio propio** |
| Datacenter | **solo EU** (~200 ms desde Argentina) |

Límite a tener en cuenta: **256 MB de RAM**. Con `hostingModel="inprocess"` (lo que genera el
publish) alcanza para la demo; si el pool queda en 32 bits, cambialo a **64 bits** en el panel.

### Pasos

1. Registrate en **https://www.monsterasp.net** (free, sin tarjeta).
2. **Websites → Add website**: modern .NET (.NET 10) y anotá tu subdominio (`tusitio.runasp.net`).
3. **Databases → Add database → MSSQL**, 1 GB. Anotá la **cadena de conexión** del panel
   (agregale `TrustServerCertificate=True;` si no la trae).
4. Anotá las credenciales **FTP** del sitio (panel → Websites → tu sitio → FTP/Deployment).
5. Aplicá migraciones desde tu máquina (el MSSQL acepta conexiones remotas):

```powershell
powershell -ExecutionPolicy Bypass -File deploy/aplicar-migraciones.ps1
```

6. Desplegá la API:

```powershell
powershell -ExecutionPolicy Bypass -File deploy/deploy-monsterasp.ps1 `
  -Modo Ftp -FtpHost "ftp://tusitio.runasp.net" -FtpUser "..." -FtpPassword "..." `
  -ConnectionString "<cadena MSSQL del panel>"
```

7. Verificá: `powershell -File deploy/verificar.ps1 -ApiUrl https://tusitio.runasp.net`
8. Front: Vercel con `API_URL=https://tusitio.runasp.net`, y volvé a correr el paso 6 agregando
   `-CorsOrigin https://tu-app.vercel.app`.

### Qué hace `deploy-monsterasp.ps1`

- `dotnet publish` en Release.
- **Poda** los binarios nativos de otras plataformas: `runtimes/` baja de **89 MB a 4 MB**
  (el publish completo queda ~34 MB en vez de 122 MB).
- Inyecta las 9 variables de entorno en el **`web.config`** publicado (IIS no tiene *Application
  settings*) y verifica que quedaron escritas. Ese archivo vive en `deploy/publish` (gitignoreado).
- Sube por **FTP** archivo por archivo, creando carpetas, e informa los fallos uno por uno.
- Alternativa: `-Modo WebDeploy -SiteUrl ...` si el panel te da Web Deploy.

### Pendiente de verificar con una cuenta real

- Que el publish de **.NET 10** corra en el pool del plan free (el runtime lo declaran).
- Que el sitio permita **escritura** en su raíz para `tiky-memory.db` (la memoria de Tiky). Si no,
  los chips de Recuerdos no aparecen y nada más se rompe.

---

## 10. Seguridad (antes de publicar)

- [ ] **Rotá la clave de OpenRouter**: la actual quedó expuesta en la sesión de desarrollo.
- [ ] `Jwt__Key` y `Semilla__Clave` **distintas** de las de desarrollo.
- [ ] No subir `appsettings.*.json` con secretos (el repo ya está limpio: no hay claves en esos archivos).
- [ ] Al terminar la demo, eliminá el resource group `rg-tapepora` para no dejar recursos corriendo.
