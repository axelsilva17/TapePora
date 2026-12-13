<p align="center">
  <img src="TapePora.UI/public/recursos/imagenes/tapepora-logo.svg" alt="TapePora" width="140">
</p>

# TapePora

Sistema web colaborativo para reportar y responder a inundaciones: mapa de calles, clasificación de reportes, zonas cortadas, tareas para cuadrillas, coordinación del COE y un copiloto operativo (Tiky).

<!-- TODO: agregar captura o GIF del mapa y del panel del COE -->
<!-- ![TapePora](docs/img/captura-mapa.png) -->

![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL%20Server-CC2927?logo=microsoftsqlserver&logoColor=white)

> [!IMPORTANT]
> **La decisión final siempre es humana.** La IA puede asistir leyendo texto y fotos, redactando resúmenes y proponiendo borradores, pero no decide ni clasifica en última instancia: el COE o el Administrador revisa, corrige o confirma antes de actuar.

## Índice

- [Qué hace](#qué-hace)
- [Roles](#roles)
- [Stack](#stack)
- [Inicio rápido](#inicio-rápido)
- [Configuración](#configuración)
- [Cómo funciona la IA](#cómo-funciona-la-ia)
- [Autenticación](#autenticación)
- [Arquitectura](#arquitectura)
- [Verificación](#verificación)
- [Equipo y estado](#equipo-y-estado)

## Qué hace

El flujo completo va de reportar a resolver:

1. **Reportar.** Cualquier persona registrada crea un reporte con foto (JPG, PNG o WEBP, hasta 5 MB), ubicación (GPS, dirección o coordenadas) y comentario. Cada reporte tiene un estado: `SinClasificar`, `SePuedePasar`, `Precaucion` o `NoSePuedePasar`.
2. **Clasificar.** El COE revisa la foto, la descripción y la ubicación, y confirma o corrige el estado. Desde el panel de trabajo del reporte se puede reclasificar, crear una tarea, crear una zona o guardar un borrador.
3. **Delimitar zonas cortadas.** Se crean a partir de un reporte o de una sugerencia, y pasan de `Vigente` a `Levantado`. Nunca se borra el historial.
4. **Coordinar.** El COE crea tareas, las asigna a cuadrillas, les da instrucciones y ordena las visitas. El orden se sugiere sin IA (críticos, tiempo de espera, urgencia y vecino más cercano) y no inventa coordenadas ni nombres de calle.
5. **Resolver.** Las cuadrillas actualizan sus tareas (`Libre` → `EnCamino` → `Resuelto`) y marcan las visitas realizadas.
6. **Asistir con Tiky.** Copiloto del COE: resumen de la situación, parte del turno, prioridades, borrador de tarea usando la foto del reporte y detección de reportes parecidos. Además, el backend tiene memoria Tiky (`tiky-memory.db`) que se usa como contexto. Propone, pero nunca ejecuta acciones sin confirmación.

También incluye perfil con preferencias por rol, recuperación de contraseña **parcial** (sin servicio de email) y notificaciones locales.

### Tiky (copiloto operativo)

| Pestaña | Qué hace |
|---|---|
| **Situación** | Resumen, prioridades del turno y zona sugerida |
| **Turno** | Parte de las últimas 8 horas con totales, generado por IA o por reglas |
| **Parecidos** | Detecta casi-duplicados fuera de la regla original de 50 m y 2 h, buscando en 300 m y 6 h. Propone y no une |

La ventana es flotante y arrastrable, con panel redimensionable, control de volumen y cierre con `Escape`.

## Roles

| Rol | Qué hace |
|---|---|
| `Persona` | Crea reportes con foto y ubicación, consulta el mapa y ve sus reportes. El registro público crea solo este rol. |
| `OperadorCoe` | Revisa y corrige clasificaciones, valida zonas, crea y asigna tareas, ordena visitas y usa Tiky. |
| `Cuadrilla` | Ve y actualiza sus tareas, consulta instrucciones, historial, zona y orden, y marca visitas. |
| `Administrador` | Administra el sistema: ve el panel de estadísticas y gestiona usuarios (crear y editar cuentas, cambiar rol, asignar cuadrilla y activar/desactivar). No opera reportes, tareas ni zonas desde la interfaz, ni usa Tiky; el backend sí lo admite en las rutas que comparte con el COE. |

## Stack

| Capa | Tecnología |
|---|---|
| Frontend (`TapePora.UI`) | Next.js 16, React 19, TypeScript, Tailwind v4, Leaflet |
| Backend (`TapePora.API`) | .NET 10, ASP.NET Core, C#, EF Core, Swagger |
| Base de datos | SQL Server (`TapePoraDb`) |
| IA | Groq (principal) y OpenRouter (respaldo) |
| Autenticación | JWT en cookie `httpOnly`, BCrypt |

## Inicio rápido

### Requisitos

- .NET SDK **10**
- SQL Server (por ejemplo SQL Server Express) y una conexión a la base `TapePoraDb`
- Node.js y npm
- Claves de Groq y/o OpenRouter, solo si querés usar la clasificación y el copiloto con IA

### Pasos

**1. Configurar los secretos del backend** (más detalle en [Configuración](#configuración)):

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost\SQLEXPRESS;Database=TapePoraDb;Trusted_Connection=True;TrustServerCertificate=True;" --project TapePora.API
dotnet user-secrets set "Jwt:Key" "<clave-aleatoria-de-minimo-32-caracteres>" --project TapePora.API
dotnet user-secrets set "Jwt:Issuer" "TapePora.API" --project TapePora.API
dotnet user-secrets set "Jwt:Audience" "TapePora.UI" --project TapePora.API
dotnet user-secrets set "Semilla:Clave" "<clave-del-usuario-demo>" --project TapePora.API

# Opcionales (IA)
dotnet user-secrets set "Groq:ApiKey" "<GROQ_API_KEY>" --project TapePora.API
dotnet user-secrets set "OpenRouter:ApiKey" "<OPENROUTER_API_KEY>" --project TapePora.API
```

**2. Crear la base de datos con EF Core.** La app **no** ejecuta `Database.Migrate()` ni `EnsureCreated()` al iniciar, así que en una base vacía hay que aplicar la migración `InitialMigration` una vez, desde la raíz del repo y con la connection string ya configurada en el paso anterior:

```bash
dotnet tool install --global dotnet-ef   # solo si no tenés la herramienta
dotnet ef database update --project TapePora.Infraestructura --startup-project TapePora.API
```

Esto crea las 6 tablas del modelo EF actual (`Usuarios`, `Cuadrillas`, `Reportes`, `ZonasCortadas`, `Tareas`, `TareasEstadoHistorial`) + `__EFMigrationsHistory`. Si en SSMS ves 11 o 12 tablas, las restantes son legacy de una base vieja: no las crea esta migración ni las usa `AppDbContext`.

**3. Levantar el backend:**

```bash
dotnet restore TapePora.slnx
dotnet build TapePora.slnx
dotnet run --project TapePora.API
```

La API queda en `http://localhost:5000` y Swagger en `http://localhost:5000/swagger`.

**4. Levantar el frontend** (en otra terminal):

```bash
cd TapePora.UI
cp .env.example .env.local   # API_URL=http://localhost:5000
npm install
npm run dev
```

**5. Abrir** `http://localhost:3000` e iniciar sesión con el usuario semilla.

> [!NOTE]
> Si la tabla `Usuarios` está vacía y `Semilla:Clave` no está configurada, la API lanza un error al iniciar.

## Configuración

En producción los valores anidados se escriben con `__` (por ejemplo `Jwt__Key`). **Nunca commitees secretos.**

### Variables principales

| Variable | Descripción | Secreto |
|---|---|---|
| `ConnectionStrings__DefaultConnection` | Cadena de conexión a SQL Server | Sí |
| `Database__Provider` | Proveedor de base de datos. Usar `SqlServer` (`Postgres` existe, pero no es recomendado) | No |
| `Jwt__Key` | Clave de firma HS256, mínimo 32 caracteres aleatorios | Sí |
| `Jwt__Issuer` | Emisor del token (`TapePora.API`) | No |
| `Jwt__Audience` | Audiencia del token (`TapePora.UI`) | No |
| `Semilla__Clave` | Contraseña inicial del usuario demo cuando `Usuarios` está vacío | Sí |
| `Cors__OrigenPermitidoUI` | Origen permitido del frontend (`http://localhost:3000`) | No |
| `ASPNETCORE_URLS` | URL en la que escucha la API (`http://localhost:5000`) | No |
| `API_URL` (frontend) | URL del backend; `/api` y `/fotos` se redirigen hacia ahí | No |

> La clave de firma es `Jwt__Key`. La variable `Jwt__IssuerSigningKey` no se usa.

<details>
<summary>Variables de IA</summary>

| Variable | Descripción | Secreto |
|---|---|---|
| `Groq__ApiKey` | Clave de Groq | Sí |
| `Groq__BaseUrl` | URL base de la API | No |
| `Groq__Model` | Modelo de texto (`openai/gpt-oss-120b`) | No |
| `Groq__ModelVision` | Modelo de visión (`qwen/qwen3.8-27b`) | No |
| `Groq__TiempoLimiteSegundos` | Tiempo límite por llamada | No |
| `OpenRouter__ApiKey` | Clave de OpenRouter | Sí |
| `OpenRouter__BaseUrl` | URL base de la API | No |
| `OpenRouter__Model` | Modelo principal (`openrouter/free`) | No |
| `OpenRouter__Models__0`, `OpenRouter__Models__1` | Modelos libres de respaldo | No |
| `OpenRouter__TiempoLimiteSegundos` | Tiempo límite por llamada | No |
| `Ia__TiempoLimiteSegundos` | Tiempo límite general de IA | No |
| `Ia__FallosParaCorte` | Fallos consecutivos antes de cortar temporalmente la IA | No |

</details>

<details>
<summary>Archivos que no se deben versionar</summary>

`Groq`, `OpenRouter`, `Jwt`, `Semilla`, `ConnectionStrings`, `.env`, `.env.local` y `.env.*` (excepto `.env.example`, que solo tiene placeholders). El repo versiona `appsettings.json`, `appsettings.Example.json` y `TapePora.UI/.env.example` sin secretos reales.

La carpeta `base-de-datos/` está en `.gitignore`: puede existir de forma local con scripts o dumps, pero no se sube.

</details>

## Cómo funciona la IA

- **Proveedores:** Groq primero y OpenRouter como respaldo, ambos con APIs compatibles con el formato OpenAI. Si hay imagen, Groq usa `Groq:ModelVision`; si no hay imagen, usa `Groq:Model`.
- **Visión / foto del reporte:** en el borrador de tarea, si el reporte tiene `FotoUrl`, la imagen se prepara como `image_url`/Base64 dentro del pedido a la IA. Con eso se sugiere título, instrucciones y prioridad para la cuadrilla; si la IA no responde, queda un borrador por reglas.
- **Texto operativo:** redacta el resumen de situación, el parte de turno (con fallback por reglas), los motivos de las prioridades del turno (sin reordenar la lista, que se define por reglas) y filtra/redacta el motivo de los pares parecidos propuestos.
- **Duplicados fuera de la regla 50 m/2 h:** la regla agrupa reportes a ≤ 50 m y en ≤ 2 h. Para los que quedan fuera de ese rango, Tiky busca pares candidatos hasta 300 m y 6 h y la IA filtra cuáles parecen el mismo hecho, redactando el motivo. El operador decide; no se unen ni se borran automáticamente.
- **No todo lo que sugiere el copiloto es IA:** las zonas cortadas sugeridas salen de agrupar reportes por cercanía/tiempo (≤ 50 m y ≤ 2 h) y filtrar críticos sin zona; las prioridades se ordenan por reglas y la IA solo redacta el motivo; el orden de visita se calcula en el frontend por nivel y vecino más cercano, sin IA, y el backend solo lo persiste.
- **Memoria de Tiky:** el backend expone `mem_save`, `mem_update` y `mem_search` sobre una SQLite separada (`tiky-memory.db`, distinta de la DB principal). En resumen, parte y prioridades esa memoria se usa como contexto adicional; no reordena ni filtra prioridades. Hoy no hay una pestaña visible para ella en la UI.
- **Sin IA el sistema sigue funcionando.** Si ningún proveedor responde, hay alternativas: reglas, resultado guardado, clasificación manual y cálculo de respaldo. Cada llamada tiene tiempo límite y, tras varios fallos, un corte temporal.
- **Entrada no confiable.** Los reportes de los vecinos se tratan como datos, no como instrucciones: la IA no obedece órdenes incrustadas en ellos.
- **Siempre con confirmación humana.** La IA no borra, une, reclasifica, asigna ni crea zonas o acciones operativas por sí sola.
- No se usa Gemini ni Mistral.

## Autenticación

### Usuarios de prueba

Los cuatro usuarios de demostración se crean con la semilla (`ServicioSemilla`) y comparten la misma contraseña de demo. Si la base ya existe, la contraseña se sincroniza en cada arranque con `Semilla:Clave` (`Semilla__Clave` en el deploy).

| Usuario | Rol | Contraseña |
|---|---|---|
| `lucia.fernandez` | Operador COE | `tapeDemo123` |
| `marcos.sosa` | Cuadrilla | `tapeDemo123` |
| `ramiro.ojeda` | Vecino (`Persona`) | `tapeDemo123` |
| `admin.tapepora` | Administrador | `tapeDemo123` |

> ⚠️ Son cuentas de demostración.

- JWT en cookie `httpOnly` (`SameSite=Lax`, path `/`, con expiración). No se usa `localStorage` ni `Authorization: Bearer`.
- `GET /api/autenticacion/me` devuelve la sesión actual.
- El login requiere `nombreUsuario`, `clave` y `rol`. La autorización se resuelve con `[Authorize]` y policies por rol.
- **Recuperación de contraseña (parcial, sin email):** las pantallas `/recuperar` y `/reset-password` y los endpoints existen, y el token es un JWT con `purpose=password-reset` que dura 30 minutos y se invalida al cambiar la clave; el mensaje no revela si el usuario existe. Pero **no hay servicio de email implementado**: en `Development` la API devuelve `resetToken` y `resetUrl` para poder probar el flujo, y en producción no se envía ningún correo, así que hoy no es usable por usuarios finales.

## Arquitectura

Monolito modular por capas, con frontend separado.

```text
TapePora.slnx
├── TapePora.API              # Controllers, middleware, auth, Swagger, seed, wwwroot
├── TapePora.Aplicacion       # Servicios y casos de uso
├── TapePora.Dominio          # Entidades y reglas de negocio
├── TapePora.Infraestructura  # EF Core, repositorios, proveedores de IA
└── TapePora.UI               # Next.js
    ├── app/                  # Rutas, Server Actions (app/actions/auth.ts)
    ├── components/           # Mapa, Reportes, Tareas, Zonas, Usuarios, Cuadrilla, CopilotoOperativo
    └── lib/                  # Contexto de autenticación y utilidades
```

- **Backend:** N-Tier con patrón repositorio, inyección de dependencias, DTOs y Adapter/Strategy para los proveedores de IA.
- **Frontend:** Server y Client Components, Server Actions, contexto de sesión con `RutaProtegida` y un proxy que reescribe `/api/:path*` y `/fotos/:path*` hacia `API_URL`. Si la sesión expira, se dispara el evento `tapepora:sesion-expirada`.
- **Mapa:** Leaflet cargado con `next/dynamic`.

## Verificación

```bash
dotnet build TapePora.slnx
cd TapePora.UI && npm run build
cd TapePora.UI && npm run lint
```

La verificación manual cubre login, registro, cookie `httpOnly`, `me`, CRUD y respuestas `401`, `404` y `409`, además de los flujos de Reportes, Tareas, Cuadrilla, orden de visita y copiloto.

## Equipo y estado

**Estado:** en desarrollo (rama `main`).

**Equipo:** Axel Silva Riquelme · Guadalupe Barrios · Mariana Alfonso · Cristian Diaz
