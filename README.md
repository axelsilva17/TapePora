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
6. **Simulador de tormenta:** carga reportes de prueba para la demo.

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
clasificación manual. Con tiempo límite (~10 s), corte temporal tras 3 fallos,
validación del JSON y registro del proveedor que clasificó cada reporte.

## Tecnologías

- **Backend:** .NET 10, C#, EF Core
- **Base de datos:** SQL Server
- **Frontend:**Html, Css, JavaScript, React, Vite, Leaflet
- **IA:** APIs gratuitas de terceros (Gemini, Groq, Mistral/OpenRouter)


## Equipo

Axel Silva Riquelme· (completar integrantes)
Guadalupe  Barrios
Mariana Alfonso
Cristian Diaz
## Estado
En desarrollo
