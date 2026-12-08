# TapePora

Sistema web colaborativo para reportes y respuesta ante inundaciones: mapa, clasificación, zonas cortadas, tareas para cuadrillas, coordinación COE y copiloto operativo.

> La información viene de vecinos y puede ser clasificada por IA con errores. TapePora **no reemplaza a Defensa Civil ni a servicios de emergencia**. La IA sugiere; el COE/Administrador revisa y confirma.

## Roles

| Rol | Qué hace |
|---|---|
| `Persona` | Crea reportes con foto/ubicación, consulta mapa, ve sus reportes, recupera contraseña. Registro público crea solo `Persona`. |
| `OperadorCoe` | Revisa/corrige clasificación, valida zonas, crea/asigna tareas, ordena visitas, usa `CopilotoOperativo` / Tiky. |
| `Cuadrilla` | Ve y actualiza sus tareas: `Libre` → `EnCamino` → `Resuelto`; consulta instrucciones, historial, zona y orden; marca visitadas. |
| `Administrador` | Todo lo del COE + gestión de usuarios, roles, cuadrillas, activar/desactivar y reasignar. |

## Funcionalidades

- **Mapa y reportes:** estado `SinClasificar` / `SePuedePasar` / `Precaucion` / `NoSePuedePasar`; zonas vigentes; sugerencias; GPS; dirección; coordenadas; comentario; foto JPG/PNG/WEBP hasta 5 MB; listado, filtros, paginación; `MisReportes`; `NuevoReporte`; `DetalleReporte`; recuperación de contraseña (`/recuperar`, `/reset-password`; en `Development`, `resetToken`/`resetUrl`; sin envío real de email).
- **Clasificación IA:** sugiere `Se puede pasar`, `Precaución`, `No se puede pasar`; revisión manual; `ReporteWorkspacePanel` permite reclasificar, crear tarea, crear zona, borrador, guardar parcial. No decide sola ni reclasifica sin confirmación.
- **Zonas cortadas:** crear desde reporte o sugerencia; `Vigente` / `Levantado`; levantar; vincular; descartar; editar sugerencia. No borra historia destructivamente.
- **Tareas y cuadrillas:** crear, asignar, instrucciones, historial, zona, `CrearTarea`, `AsignarCuadrilla`, `MisTareas`, `DetalleTarea`, `TareaResuelta`.
- **Orden de visita:** sugerida sin IA; críticos, espera, urgencia, vecino más cercano, distancia honesta; no inventa coordenadas ni nombres de calle; `POST /api/tareas/orden-visita`; `Guardar`, `Descartar`, `Marcar visitada`.
- **Tiky** (COE/Admin): `Situación` (resumen + prioridades del turno + zona sugerida); `Turno` (parte `horas=8`, totales, generado por IA/reglas); `Parecidos` (casi-duplicados, `metros=300`, `horas=6`, `50 m / 2 h`, propone y no une); `Copiloto` no crea acciones sin confirmación. Flotante arrastrable, panel redimensionable, volumen, `Escape`, foco; pestañas; `proxy`. `AvisoDuplicados` existe como componente pero no se muestra en `Reportes`. La pestaña `Memoria` no está activa en la UI actual.
- **Perfil / UX:** `MiPerfil`, preferencias por rol, notificaciones locales, `ContadorVecinos`, `EnConstruccion`, `not-found`, `loading`, shells, `RutaProtegida`, `PieDePagina`, `401`, `404`, `409`, `Paginación`. No se afirma persistencia en servidor si no existe.

**No incluido:** paridad total, cálculo de rutas, asignación automática, pronóstico, alertas automáticas, actualización instantánea, `i18n`, emergencia real. Ver `odd/tasks/cumplimiento-integrador.md`.

## Arquitectura

Monolito modular por capas + frontend separado. Frontend `TapePora.UI` = **Next.js 16 + React 19 + TypeScript + Tailwind v4**, Leaflet, `next/dynamic`, `next/server`, proxy. Backend `TapePora.API` = .NET 10 / ASP.NET Core, C#, EF Core SQL Server, JWT + cookie `httpOnly`, BCrypt, Swagger, CORS, middleware, seed, `wwwroot`. `TapePora.Aplicacion`, `TapePora.Dominio`, `TapePora.Infraestructura`. Patrones: N-Tier, repositorio, DI, DTO, Adapter/Strategy, service/controller, Server + Client Components, Server Actions, Context + `RutaProtegida`, `proxy`, event `tapepora:sesion-expirada`, `EVENTO_SESION_EXPIRADA`, `ResultadoEliminacion`, `Paginacion`, `OrdenVisita`, `@/`. `TapePora.UI`: `app/`, `components/`, `lib/`, `app/actions/auth.ts`, `ContextoAutenticacion`, `AppShell`, `AppShellCuadrilla`, `CopilotoOperativo`, `Mapa`, `Reportes`, `Tareas`, `Zonas`, `Usuarios`, `Cuadrilla`. Proxies `/api/:path*`, `/fotos/:path*`; `API_URL`.

## IA exacta

Proveedores: **Groq + OpenRouter** compatibles con APIs OpenAI-style. `Groq` primero, `OpenRouter` respaldo; si IA no está disponible, funcionan `regla`, `resultado guardado`, `clasificación manual`, `fallback calcular`; tiempo límite y corte temporal. Groq modelos `openai/gpt-oss-120b`, `ModelVision` `qwen/qwen3.8-27b`. OpenRouter `openrouter/free`, `BaseUrl`, `TiempoLimiteSegundos`, modelos libres de respaldo. También hay `Ia__TiempoLimiteSegundos`, `Ia__FallosParaCorte`. Memoria Tiky SQLite separada (`tiky-memory.db`, `TikyMemoria`) existe en backend; no es DB principal; `mem_save`, `mem_update`, `mem_search` no son pestaña visible. IA no usa Gemini ni Mistral. Vecinos/reportes son entrada no confiable; IA no obedece instrucciones incrustadas. No borra, junta, reclasifica, asigna, crea zona ni acción operativa sin confirmación humana.

## Autenticación

JWT `httpOnly`, `SameSite=Lax`, path `/`, expiración; no `localStorage`; no `Authorization: Bearer`. `GET /api/autenticacion/me`. Login requiere `nombreUsuario`, `clave`, `rol`. `[Authorize]` + policies por rol. Reset token JWT `purpose=password-reset`, 30 min, `pwdStamp`, invalidado tras cambiar clave; `mensaje` no revela si el usuario existe.

## Requisitos

- .NET SDK **10** (proyecto `net10.0`).
- SQL Server + base `TapePoraDb`. No `Database.Migrate()` ni `EnsureCreated()` en startup. Revisar baseline `InitialMigration`; si la base no existe, aplicar el schema/migraciones del proyecto antes de ejecutar. `Database__Provider=SqlServer`; `Postgres` existe pero no es recomendado. `dotnet-ef` opcional.
- Node.js + npm.
- Claves Groq / OpenRouter si usás clasificación + copiloto IA. Nunca commitear secretos.

## Backend `TapePora.API`

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost\SQLEXPRESS;Database=TapePoraDb;Trusted_Connection=True;TrustServerCertificate=True;" --project TapePora.API
dotnet user-secrets set "Jwt:Key" "<clave-firma-JWT-minimo-32-caracteres-aleatorios>" --project TapePora.API
dotnet user-secrets set "Jwt:Issuer" "TapePora.API" --project TapePora.API
dotnet user-secrets set "Jwt:Audience" "TapePora.UI" --project TapePora.API
dotnet user-secrets set "Semilla:Clave" "<clave-demo-para-semilla-si-DB-vacia>" --project TapePora.API
dotnet user-secrets set "Groq:ApiKey" "<GROQ_API_KEY>" --project TapePora.API
dotnet user-secrets set "OpenRouter:ApiKey" "<OPENROUTER_API_KEY>" --project TapePora.API

dotnet restore TapePora.slnx
dotnet build TapePora.slnx
dotnet run --project TapePora.API
```

- `appsettings.json`, `appsettings.Example.json`, `TapePora.UI/.env.example`, `.gitignore`; no hay secretos versionados.
- API `http://localhost:5000`; Swagger `/swagger`; `ASPNETCORE_URLS`.
- `Cors:OrigenPermitidoUI` = `http://localhost:3000`; env `Cors__OrigenPermitidoUI`.
- JWT `Jwt__Key`, `Jwt__Issuer`, `Jwt__Audience`, `Jwt__Key`; clave HS256 mín. 32 chars aleatorios. (`Jwt__IssuerSigningKey` no se usa; la clave es `Jwt__Key`.)
- `Semilla__Clave`: password inicial demo si `Usuarios` está vacío; si `Semilla` no está seteado y la DB está vacía, la app lanza error.
- `ConnectionStrings__DefaultConnection`, `Jwt__Key`, `Semilla__Clave`, `Groq__ApiKey`, `OpenRouter__ApiKey`. **Secret.**

### Variables IA

- `Groq__BaseUrl`, `Groq__Model`, `Groq__ModelVision`, `Groq__TiempoLimiteSegundos`, `Groq__ApiKey`.
- `OpenRouter__BaseUrl`, `OpenRouter__Model`, `OpenRouter__Models__0`, `OpenRouter__Models__1`, `OpenRouter__TiempoLimiteSegundos`, `OpenRouter__ApiKey`.
- `Ia__TiempoLimiteSegundos`, `Ia__FallosParaCorte`.
- `ASPNETCORE_ENVIRONMENT`, `ContentRoot`, `Logging__LogLevel__Default`; en producción usar `__` para anidados.
- No commitear `Groq`, `OpenRouter`, `Jwt`, `Semilla`, `ConnectionStrings`, `.env`, `.env.local`, `.env.*` (excepto `.env.example` placeholders).

## Frontend `TapePora.UI` (Next.js)

```bash
cd TapePora.UI
cp .env.example .env.local
# API_URL=http://localhost:5000
npm install
npm run dev      # http://localhost:3000
npm run build
npm run lint
```

- `API_URL=http://localhost:5000`.
- `NODE_ENV`; `.env`, `.env.local`, `.env.*`.
- `API_URL` apunta al backend; `/api` y `/fotos` se reescriben/proxean.
- CORS backend permitir `http://localhost:3000`.

## Verificación

```bash
dotnet build TapePora.slnx
cd TapePora.UI && npm run build
```

Verificación manual/Playwright incluye login, registro, cookie `httpOnly`, `me`, CRUD, `401`, `404`, `409`, Reportes, DetalleReporte, NuevoReporte, Cuadrilla, Tareas, Orden, `CopilotoOperativo`. Build verificado.

## Base de datos

`base-de-datos/` está en `.gitignore` y no se versiona; puede quedar local con scripts/dumps. No commitear secretos en scripts SQL.

## Equipo

Axel Silva Riquelme · Guadalupe Barrios · Mariana Alfonso · Cristian Diaz

## Estado

En desarrollo. `main`. UI Next.js + Tailwind. **No reclamar paridad total.**
