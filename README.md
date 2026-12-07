# TapePora

**Sistema web colaborativo de reportes y respuesta ante inundaciones.**
Permite conocer el estado de las calles durante un temporal, revisar información con ayuda de IA, coordinar zonas cortadas, asignar tareas a cuadrillas y seguir su avance.

> **Aviso importante:** la información es reportada por vecinos y clasificada con ayuda de una IA que puede equivocarse. TapePora **no reemplaza a Defensa Civil ni a los servicios de emergencia**. La IA sugiere; el COE revisa y confirma.

---

## Objetivo y problema

Durante un temporal no hay un lugar claro donde ver cómo está cada zona. Vecinos, conductores, el Centro de Operaciones (COE), administradores y cuadrillas no tienen la información ordenada. TapePora centraliza reportes, clasificación, zonas cortadas, prioridades, tareas y cierre operativo en una app fullstack.

## Roles de usuario

| Rol | Qué hace |
|---|---|
| `Persona` (vecino / conductor) | Crea reportes con foto/ubicación, consulta mapa, ve sus reportes, recibe información, usa registro de vecino. |
| `OperadorCoe` | Ve el mapa completo, revisa/corrige clasificación, valida zonas, crea/asigna tareas, revisa reportes, ordena visitas, usa `CopilotoOperativo/Tiky`. |
| `Cuadrilla` | Ve y actualiza sus tareas asignadas, avanza `Libre` → `EnCamino` → `Resuelto`, consulta instrucciones, historial, zona, orden de visita, marca paradas visitadas. |
| `Administrador` | Todo lo del COE + gestión de usuarios, roles, `Cuadrilla`, activar/desactivar, reasignar, administración. |

6. **Recuperar contraseña.** `/recuperar`, `/reset-password`, `POST /api/autenticacion/forgot-password`, `POST /api/autenticacion/reset-password`. Reset token JWT `purpose=password-reset`, 30 min, `pwdStamp`, invalidado tras cambiar clave. `mensaje` no revela si el usuario existe. **Sin infraestructura de email:** en `Development` se devuelven `resetToken` + `resetUrl`; en producción habría que enviar `resetUrl` por email. No se afirma envío real. `Login` recuperación + roles. 

Sesión propia con **JWT**. Token emitido por el backend en **cookie `httpOnly`** (`SameSite=Lax`, path `/`, expira); no se guarda JWT en `localStorage`, no se envía `Authorization: Bearer`. `GET /api/autenticacion/me` recupera la identidad. Login requiere `nombreUsuario`, `clave`, `rol`. Registro público crea solo `Persona`. `[Authorize]` + policies por rol protegen endpoints. CORS configurado.

## Funcionalidades principales

1. **Mapa con semáforo:** reportes con `SinClasificar`, `SePuedePasar`, `Precaucion`, `NoSePuedePasar`; zonas vigentes; `Cuadra` cuando hay calle, `Polyline`, fallback `Circle`; zonas sugeridas; filtro `?reporte=`; `MapaInvitado` público; `AjustarMapa`; GPS.
2. **Reportes:** listado + filtros + paginación client-side; `MisReportes`; `NuevoReporte`; `DetalleReporte`; `PUT`, `POST`, `DELETE` administrativo donde corresponde; `404`, `409`, `400`, `401`, `200`, `201`, `204`. Foto (`POST /api/reportes/foto`, JPG/PNG/WEBP, máx. 5 MB). Dirección, coordenadas, comentario, clasificación.
3. **Clasificación con IA:** `Se puede pasar`, `Precaución`, `No se puede pasar`. IA sugiere; operador confirma o corrige. `ReporteWorkspacePanel` permite reclasificar, crear tarea, crear zona, borrador, guardar parcial. `actualizarClasificacion`.
4. **Zonas cortadas:** crear desde reporte o sugerencia; `Vigente` / `Levantado`; `Levantar`; `vincular`; `descartar`; `editar` sugerencia; `crearZonaCortada`; `levantarZonaCortada`; `vincularZonaCortada`. No borra historia destructivamente; `ON DELETE NO ACTION` protege dependencias.
5. **Tareas y cuadrillas:** `CrearTarea`; `Tareas`; `DetalleTareaCoe`; `AsignarCuadrilla`; `instrucciones`; `historial`; `Cuadrilla` `MisTareas`, `DetalleTarea`, `TareaResuelta`. `AppShellCuadrilla`. 
6. **Orden de visita:** `Tareas` COE sugiere orden **sin IA**: críticos, espera, urgencia, vecino más cercano, distancia honesta, sin inventar coordenadas; `POST /api/tareas/orden-visita`; `MisTareas` lee + `Marcar visitada`; `PATCH`; `nombreCalle` no inventado; `Guardar`, `Descartar`.
7. **CopilotoOperativo / Tiky** (`AppShell`, roles COE/Admin):
   - `Situación`: `ResumenSituacion`, `PrioridadesTurno`, `Prioridades del turno`, `motivo`, `motivoRegla`, `motivoIa`, `memoriaUsada`, `memoriaCount`, `criticos sin tarea`, `tareas sin cuadrilla`, `espera`, `slice(0,5)`, `fallback calcular`.
   - `Turno`: `ParteTurno`, `horas=8`, `total`, `criticos`, `sinClasificar`, `zonasVigentes`, `tareasAbiertas`, `tareasSinAsignar`, `generadoPorIa`, `desde`, `hasta`.
   - `Parecidos`: `ParesSimilares`, `metros=300`, `horas=6`, `50 m / 2 h`, `distanciaMetros`, `motivo`, `reporteA`, `reporteB`, `Descartar`, `Reintentar`, `aria-live`. La IA **propone**; el operador decide. Incluye parecidos fuera de la regla original + casi-duplicados.
   - `AvisoDuplicados`: grupos `GrupoDuplicados`, `R-xxx`, `mensaje`, `desde`, `hasta`, `lat`, `lng`, `reporteIds`, **solo avisa**; no borra ni junta.
   - `ZonaCortadaSugerida`: `GET /api/copiloto/sugerir-zona-cortada`; `descripcion`, `direccion`, `lat`, `lng`, `mensaje`, `reporteIds`.
   - `Memoria` (`TikyMemoria`, `mem_save`, `mem_update`, `mem_search`): `query`, `scope`, `type`, `topic_key`, `session`, `top_k`, `id`, `title`, `content`, `created_at`, `updated_at`, `CreatedAt`, `UpdatedAt`. `mem_save` upsert por `topic_key`, `503` si no disponible; `mem_update` actualiza por `id`, `title`, `content`, `type`, `topic_key`, `scope`, `session`, conserva `created_at`, actualiza `updated_at`, `404` si no existe; `mem_search` FTS + fallback LIKE + filtros; `tiky-memory.db` SQLite separado, **no EF**, **no DB principal**.
   - `Gota` + `GotaEstado`, `GotaSpring`, `spring`, `sonar`, `Volumen`, `Volume2`, `VolumeX`, `volumenAntesMute`, `ajustandoVolumen`, `CLAVE_VOLUMEN`, `CLAVE_PRESENTADO`, `CLAVE_DESCARTADOS`, `CLAVE_POSICION`. Floating draggable + `PanelPos`, panel drag, tamaño, `onResizeKeyDown`, `onVolume*`, `onPanel*`, `ajustarPanel`, `posicionarPanelJuntoABoton`, `Mirada reojo`, `Escape`, `COE confirma`.
8. **Preferencias** `MiPerfil`: identidad, rol, accesos, `ContadorVecinos`, preferencias por rol, **Opciones de notificación**. No `GUID`. `Cambios locales`; no se afirma persistencia servidor si no existe. `EVENTO_SESION_EXPIRADA`, `401`, `sessionStorage`, `cerrarSesion`. `MiPerfil` `/mi-perfil`, `/cuadrilla/mi-perfil`.
9. **`EnConstruccion`, `not-found`, `loading`, `404`, shells, `PieDePagina`, `RutaProtegida`, `proxy`.**
10. **Paginación** `Reportes`, `Tareas`, `MisReportes`, `MisTareas`, `Por página`, `Anterior`, `Siguiente`. 

**Fuera de esta versión / pendiente real:** no se afirma paridad total con `TapePora.UI`; cálculo de rutas, asignación automática, pronóstico, alertas automáticas, actualización instantánea, resto APIs, restyling total, `i18n`, emergencia real. Consultar `odd/tasks/cumplimiento-integrador.md`. 

## Qué hace la IA exactamente

IA **no** decide sola. Entra como asistencia y sugerencia; la responsabilidad operativa del COE/Administrador. Funciones disponibles:

- **Clasificación fotográfica/semáforo** de calle. 
- **Clasificación manual + revisión** + `Nivel` actual. 
- **Zona cortada sugerida** `ZonaCortadaSugerida`. 
- **Borrador de tarea** `GET /api/copiloto/borrador-tarea/{reporteId}`. 
- **Resumen de situación** + `PrioridadesTurno` + `ParteTurno`. 
- **`ParesSimilares` + `AvisoDuplicados`.** 
- **Memoria Tiky** `mem_save` + `mem_search`, `motivoIa`, `motivoRegla`. 
- **Fallbacks**: `Groq` primero + `OpenRouter` después; `regla` + `resultado guardado` + `clasificación manual` + `fallback calcular`; si IA no disponible, no rompe app. Con tiempo límite y corte temporal. 
- **No**: borra, junta, reclasifica, asigna, crea zona o acción operativa sin que una persona lo confirme. 
- Vecinos y reportes son entrada **no confiable**; IA no obedece instrucciones incrustadas. 

Proveedores configurados en código: `Groq` + `OpenRouter`. No se usa `Gemini`, `Mistral`, `OpenRouter` como nombre inventado de otro proveedor. Groq modelo `openai/gpt-oss-120b`, `ModelVision`, `qwen/qwen3.8-27b`. OpenRouter `openrouter/free`, modelos libres de respaldo, `BaseUrl`, `TiempoLimiteSegundos`. 

## Arquitectura

Monolito modular por capas + frontend separado; migración `tapepora-next`. 

```
TapePora.slnx
TapePora.API/              Controllers, middleware, Swagger, JWT/cookie, seed, wwwroot
TapePora.Aplicacion/       casos de uso, interfaces, servicios, DTOs, validación
TapePora.Dominio/          entidades, enums, reglas
TapePora.Infraestructura/  EF Core SQL Server, repositorios, migraciones baseline, IA, SQLite Tiky
TapePora.UI/               Vite + React 18 + CSS Modules (app actual verificada)
tapepora-next/             Next.js 16 + React 19 + TypeScript + Tailwind v4 (migración; 18 pantallas)
base-de-datos/TapePoraDb.sql
```

**Patrones:** N-Tier, Repositorio, Dependency Injection, DTO, Adapter / Strategy (`IRepositorio*`, `IServicio*`, proveedores IA), Service + Controller, Server Components + Client Components, Server Actions, Context + `RutaProtegida`, `proxy`, event `tapepora:sesion-expirada`, `ResultadoEliminacion`, `Paginacion`, `OrdenVisita`. 

**`tapepora-next`.** `app/`, `components/`, `lib/`, `app/actions/auth.ts`, `ContextoAutenticacion`, `AppShell`, `AppShellCuadrilla`, `CopilotoOperativo`, `Mapa`, `Reportes`, `Tareas`, `Zonas`, `Usuarios`, `Cuadrilla`. `@/`. `rewrites` `/api/:path*`, `/fotos/:path*`; `API_URL`. 

## Tecnologías

**Backend:** .NET 10 / ASP.NET Core Web API, C#, EF Core + `dotnet ef`, SQL Server, `SqlServer` provider (Postgres disponible pero proyecto usa SQL Server), JWT, BCrypt, `System.ComponentModel.DataAnnotations`, Swagger, SQLite (`TikyMemoria`), `OrdenVisita`. 
**Frontend actual:** React 18 + Vite + TypeScript + CSS Modules + Leaflet + Lucide + React Router. 
**Frontend migrado:** **Next.js 16 + React 19 + TypeScript + Tailwind v4** + Leaflet + `next/dynamic` + `next/server`, `proxy`. 
**IA externa:** Groq + OpenRouter compatibles con APIs OpenAI-style; clasificación + copiloto + `Tiky`. 

## Configuración local (recomendada)

### Requisitos
- .NET SDK **10** (8+ requerido por consigna; proyecto apunta `net10.0`). 
- SQL Server + base `TapePoraDb`. 
- Node.js + npm. 
- Opcional `dotnet-ef`. 
- Claves **Groq** / **OpenRouter** si usás clasificación + copiloto IA. 
- No commitear secretos. 

### Backend `TapePora.API`

Schema base (si la base no existe) con `base-de-datos/TapePoraDb.sql`. Si usás migraciones, revisar baseline `InitialMigration`; **la app no ejecuta `Database.Migrate()` ni `EnsureCreated()` en startup**. Base existente por script + `__EFMigrationsHistory` `InitialMigration`. 

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost\SQLEXPRESS;Database=TapePoraDb;Trusted_Connection=True;TrustServerCertificate=True;" --project TapePora.API
dotnet user-secrets set "Jwt:Key" "<clave-firma-JWT-minimo-32-caracteres-aleatorios>" --project TapePora.API
dotnet user-secrets set "Semilla:Clave" "<clave-demo-para-semilla-si-DB-vacia>" --project TapePora.API
dotnet user-secrets set "Groq:ApiKey" "<GROQ_API_KEY>" --project TapePora.API
dotnet user-secrets set "OpenRouter:ApiKey" "<OPENROUTER_API_KEY>" --project TapePora.API

dotnet restore TapePora.slnx
dotnet build TapePora.slnx
dotnet run --project TapePora.API
```

API `http://localhost:5000`; Swagger `/swagger`; `ASPNETCORE_URLS`. 

### `appsettings.json`, `appsettings.Example.json`, `.env.example`

No hay secretos versionados. `TapePora.API/appsettings.Example.json`. Next `tapepora-next/.env.example`. 

```jsonc
{
  "ConnectionStrings": { "DefaultConnection": "..." },
  "Database": { "Provider": "SqlServer" },
  "Jwt": { "Key": "...", "Issuer": "TapePora.API", "Audience": "TapePora.UI" },
  "Semilla": { "Clave": "..." },
  "Cors": { "OrigenPermitidoUI": "http://localhost:5173" },
  "Groq": { "ApiKey": "...", "BaseUrl": "https://api.groq.com/openai/v1" },
  "OpenRouter": { "ApiKey": "...", "BaseUrl": "https://openrouter.ai/api/v1" }
}
```
(JSONC ejemplo; no incluyas claves reales. `Groq` + `OpenRouter` claves reales por User Secrets / env.) 

### Frontend actual `TapePora.UI`

```bash
cd TapePora.UI
cp .env.example .env
npm install
npm run dev
```

`.env.example`: `VITE_API_URL=/api`. Vite proxies `/api` + `/fotos`. `VITE_API_URL`. Build `npm run build`; lint `npm run lint`. UI `http://localhost:5173`. 

### Frontend Next `tapepora-next`

```bash
cd tapepora-next
cp .env.example .env.local
# API_URL=http://localhost:5000
npm install
npm run dev
```

Ruta `http://localhost:3000`. Build `npm run build`. 

## Variables de entorno + secrets

Equivalentes producción `__`. 

### Backend requeridas
- `ConnectionStrings__DefaultConnection` — SQL Server connection string. **Secret.** 
- `Jwt__Key` — firma JWT HS256, mín. 32 chars, aleatorio. **Secret.** 
- `Database__Provider` — `SqlServer`. `Postgres` existe pero no es config recomendada. 
- `Jwt__Issuer`, `Jwt__Audience`, `Jwt__IssuerSigningKey` no; usar `Jwt__Key`. 
- `ASPNETCORE_ENVIRONMENT`, `ASPNETCORE_URLS`, `ContentRoot`, `Logging__LogLevel__Default`. 
- `Cors__OrigenPermitidoUI`. 
- `Semilla__Clave` — password inicial demo **si** la tabla `Usuarios` está vacía. **Secret.** Si `Semilla` no seteado y DB vacía, app lanza error. 

### IA
- `Groq__ApiKey`. **Secret.** 
- `Groq__BaseUrl`, `Groq__Model`, `Groq__ModelVision`, `Groq__TiempoLimiteSegundos`. 
- `OpenRouter__ApiKey`. **Secret.** 
- `OpenRouter__BaseUrl`, `OpenRouter__Model`, `OpenRouter__Models__0`, `OpenRouter__Models__1`, `OpenRouter__TiempoLimiteSegundos`. 
- `Ia__TiempoLimiteSegundos`, `Ia__FallosParaCorte`. 
- No commitear `Groq`, `OpenRouter`, `Jwt`, `Semilla`, `ConnectionStrings`. 

### Frontend
- `VITE_API_URL`. 
- Next `API_URL`. 
- `NODE_ENV`. 
- `.env`, `.env.local`, `.env.*`. 

## Verificación
```bash
dotnet build TapePora.slnx
cd TapePora.UI && npm run build
cd ../tapepora-next && npm run build
```
Verificación manual + Playwright incluyó login/registro/cookie `httpOnly`, `me`, CRUD, `401`, `404`, `409`, `Reportes`, `DetalleReporte`, `NuevoReporte`, `Cuadrilla`, `Tareas`, `Orden`, `CopilotoOperativo`, `mem_save`, `mem_search`. 

## Equipo
- Axel Silva Riquelme
- Guadalupe Barrios
- Mariana Alfonso
- Cristian Diaz

## Estado
En desarrollo. `main` con Fase 1 + Fase 2; Fase 3 Next.js + Tailwind en `fase-3-nextjs`. **No reclamar paridad total.** 
