# TapePorãApp

Sistema web colaborativo de reportes y respuesta ante inundaciones en Corrientes. Equipo de 4, plazo 2 meses.

## Stack

- Backend: .NET 10, monolito modular en capas (Domain, Application, Infrastructure, API), por módulo.
- Datos: PostgreSQL con EF Core.
- Frontend: TapePoraWeb/ (React + Vite), consulta la API REST.
- IA: cadena priorizada Gemini -> Groq -> Mistral/OpenRouter + caché + clasificación manual.

## Estructura

```text
src/
├── Backend/
│   ├── TapePoraApp.Domain/
│   ├── TapePoraApp.Application/
│   ├── TapePoraApp.Infrastructure/
│   └── TapePoraApp.Api/
└── TapePoraWeb/
docs/
tests/
```

## Módulos (orden de implementación)

0. Armado repositorio/configs (Axel)
1. Login con tres roles (Guada)
2. Gestión de roles (Maruchan)
3. Reportes con foto / Zonas cortadas / IA / Tareas (Cris, Maruchan-Guada, Axel, Axel+)
4. Mapa (Cris)
5. Simulador de tormenta (Guada)
6. Pruebas E2E y demo (Todos)