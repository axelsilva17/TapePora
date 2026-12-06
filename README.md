# TapePorã

Sistema web colaborativo de reportes y respuesta ante inundaciones.
Permite conocer el estado de las calles durante un temporal y coordinar la asistencia.

> **Aviso:** la información es reportada por vecinos y clasificada por una IA que puede
> equivocarse. TapePorã no reemplaza a Defensa Civil ni a los servicios de emergencia.

## El problema

Durante un temporal no hay un lugar claro donde ver cómo está cada zona. Vecinos,
conductores y el COE no tienen la información ordenada.

## Usuarios

| Rol | Qué hace |
|---|---|
| Persona (vecino/conductor) | Reporta calles con foto y consulta el estado |
| Operador del COE | Ve el mapa, corrige clasificaciones, corta zonas y asigna tareas |
| Cuadrilla | Recibe tareas y actualiza su avance (libre, en camino, resuelto) |

## Funcionalidades

1. **Login y roles:** tres roles con permisos distintos.
2. **Reportes con foto:** la IA clasifica en *se puede pasar*, *precaución* o *no se puede pasar*.
3. **Mapa con semáforo:** puntos de colores; el operador puede corregir la clasificación.
4. **Zonas cortadas:** las marca el operador y las ven todos.
5. **Tareas y cuadrillas:** el operador asigna tareas de forma manual.
6. **Tareas y cuadrillas:** el COE crea tareas desde reportes, asigna cuadrillas y registra el avance operativo.

**Fuera de esta versión:** cálculo de rutas, asignación automática de cuadrillas,
estimación de riesgo por pronóstico, alertas automáticas y actualización instantánea.

## Arquitectura

Monolito modular en capas, con frontend React separado.

```
src/
├── Backend/
│   ├── TapePora.Dominio          # entidades y reglas
│   ├── TapePora.Aplicacion       # casos de uso e interfaces
│   ├── TapePora.Infraestructura  # EF Core, repositorios, proveedores de IA
│   └── TapePora.API              # controladores
└── TapePora.UI                   # frontend React
```


**Patrones:** Repositorio, Inyección de dependencias, DTO, State (estados de reportes y
tareas) y Strategy/Adapter (proveedores de IA).

**IA con respaldo:** Gemini → Groq → Mistral/OpenRouter → resultado guardado →
clasificación manual. Con tiempo límite (~10 s), corte temporal tras 3 fallos-

## Tecnologías

- **Backend:** .NET 10, C#, EF Core
- **Base de datos:** SQL Server
- **Frontend:**Html, Css, JavaScript, React, Vite, Leaflet
- **IA:** APIs gratuitas de terceros (Gemini, Groq, Mistral/OpenRouter)

## Configuración local (secretos)

El repositorio no incluye secretos. La cadena de conexión, la clave JWT y la clave de la semilla se configuran con User Secrets en local y con variables de entorno en el deploy.

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<cadena>" --project TapePora.API
dotnet user-secrets set "Jwt:Key" "<clave>" --project TapePora.API
dotnet user-secrets set "Semilla:Clave" "<clave-demo>" --project TapePora.API
```

En producción, usá las variables `ConnectionStrings__DefaultConnection`, `Jwt__Key` y `Semilla__Clave`.
Los nombres esperados están en `TapePora.API/appsettings.Example.json`.

## Equipo

. Axel Silva Riquelme 
. Guadalupe  Barrios
. Mariana Alfonso
. Cristian Diaz
## Estado
En desarrollo
