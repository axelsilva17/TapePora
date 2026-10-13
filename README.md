# TapePora

Sistema web colaborativo para reportes y respuesta ante inundaciones en Corrientes. Facilita conocer en tiempo real el estado de las calles y coordinar la asistencia.

## Qué problema resuelve

Durante temporales nadie tiene un lugar claro para ver el estado de cada zona. Vecinos, conductores y el COE no tienen la información ordenada.

## Quiénes lo usan

- Persona (vecino/conductor): reporta calles y consulta estado.
- COE (operador): coordina, ve todo en mapa, corta zonas, asigna tareas.
- Cuadrilla: recibe tareas y actualiza su avance.

## Módulos

1. Reportes con foto (IA clasifica: se puede pasar / precaución / no se puede pasar)
2. Mapa con semáforo (corrección manual por operador)
3. Zonas cortadas (marcadas por operador, todos ven)
4. Tareas y cuadrillas (libre / en camino / resuelto)
5. Simulador de tormenta (datos de prueba)
6. Login con tres roles + gestión de roles

## Arquitectura elegida

Monolito modular en capas con frontend React separado:

- `src/Backend/TapePoraApp.Dominio`
- `src/Backend/TapePoraApp.Aplicacion`
- `src/Backend/TapePoraApp.Infraestructura`
- `src/Backend/TapePoraApp.Api`
- `src/TapePoraWeb` (frontend React)

Backend .NET 10 con EF Core; frontend consume la API vía REST con actualización por polling cada 10 segundos.

## Patrones de diseño

- Repositorio (acceso a datos desacoplado)
- Inyección de dependencias (.NET)
- DTO (separación datos internos/API)
- Strategy/Adapter (cadena de proveedores de IA)
- State (transiciones de reportes y tareas)
- Observer opcional en backend para disparar clasificación

## IA disponible (cadena priorizada)

Gemini → Groq → Mistral/OpenRouter → caché → clasificación manual. Incluye límite de tiempo (~10s), corte temporal tras 3 fallos, marca de cuota agotada, validación JSON y trazabilidad del proveedor.

## Tecnologías

- HTML, CSS, JavaScript
- React, Vite
- .NET 10, C#
- SQL Server o PostgreSQL (motor configurable) con EF Core

## Crear el repo (si aplica)

Subir la estructura a GitHub con visibilidad privada.