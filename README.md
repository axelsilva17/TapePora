# TapePora

Sistema web colaborativo para reportes y respuesta ante inundaciones en Corrientes. Facilita conocer en tiempo real el estado de las calles y coordinar la asistencia.

## QuÃ© problema resuelve

Durante temporales nadie tiene un lugar claro para ver el estado de cada zona. Vecinos, conductores y el COE no tienen la informaciÃ³n ordenada.

## QuiÃ©nes lo usan

- Persona (vecino/conductor): reporta calles y consulta estado.
- COE (operador): coordina, ve todo en mapa, corta zonas, asigna tareas.
- Cuadrilla: recibe tareas y actualiza su avance.

## MÃ³dulos

1. Reportes con foto (IA clasifica: se puede pasar / precauciÃ³n / no se puede pasar)
2. Mapa con semÃ¡foro (correcciÃ³n manual por operador)
3. Zonas cortadas (marcadas por operador, todos ven)
4. Tareas y cuadrillas (libre / en camino / resuelto)
5. Simulador de tormenta (datos de prueba)
6. Login con tres roles + gestiÃ³n de roles

## Arquitectura elegida

Monolito modular en capas con frontend React separado:

- `src/Backend/TapePora.Dominio`
- `src/Backend/TapePora.Aplicacion`
- `src/Backend/TapePora.Infraestructura`
- `src/Backend/TapePora.API`
- `src/TapePora.UI` (frontend React)

Backend .NET 10 con EF Core; frontend consume la API vÃ­a REST con actualizaciÃ³n por polling cada 10 segundos.

## Patrones de diseÃ±o

- Repositorio (acceso a datos desacoplado)
- InyecciÃ³n de dependencias (.NET)
- DTO (separaciÃ³n datos internos/API)
- Strategy/Adapter (cadena de proveedores de IA)
- State (transiciones de reportes y tareas)
- Observer opcional en backend para disparar clasificaciÃ³n

## IA disponible (cadena priorizada)

Gemini â†’ Groq â†’ Mistral/OpenRouter â†’ cachÃ© â†’ clasificaciÃ³n manual. Incluye lÃ­mite de tiempo (~10s), corte temporal tras 3 fallos, marca de cuota agotada, validaciÃ³n JSON y trazabilidad del proveedor.

## TecnologÃ­as

- HTML, CSS, JavaScript
- React, Vite
- .NET 10, C#
- SQL Server o PostgreSQL (motor configurable) con EF Core

## Crear el repo (si aplica)

Subir la estructura a GitHub con visibilidad privada.