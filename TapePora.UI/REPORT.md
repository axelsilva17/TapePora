## 1. Archivos tocados y qué cambió

**`src/componentes/copiloto/CopilotoOperativo.tsx`**
- Agregué la importación de `PrioridadesTurno`.
- Reemplacé el tab `Resumen` por `<PrioridadesTurno visible={pestana === "resumen"} />`.
- Mantuve el tab `Parte` con `<ParteTurno visible={pestana === "parte"} />`.
- Mantuve el tab `Parecidos` con `<ParesSimilares visible={pestana === "parecidos"} />`.
- Agregué `AjustarMapa` con la prop `activo` para que `invalidateSize()` corra solo cuando Resumen vuelve a estar visible.

**`src/componentes/copiloto/PrioridadesTurno.tsx`** (NUEVO)
- Función `calcular()` que ordena prioridades determinísticamente: críticos sin tarea, tareas sin cuadrilla y reportes con más tiempo esperando.
- `useEffect([visible])` dispara `cargar()` una sola vez al entrar a la pestaña.
- El `yaPedidoRef` corta el segundo intento al cambiar de pestaña.
- Si fallan ambos endpoints (reportes + tareas), muestra error sin intentar recalcular.
- Contador `solicitudRef` ignora respuestas viejas.
- Estados: cargando/error/vacío, selector 8/24 h (en `Tareas.tsx`), `Copiar`/`Actualizar`, `role="status"` en `meta`, `generadoPorIa` no aplica aquí (usamos reglas del COE).
- `role="status"` aria-live="polite" anuncia resultados/errors/empty.
- Sin hex colors, sin `style={{}}`. Usa clases del panel (`panelEstilos`) y las suyas propias (`estilos`).

**`src/componentes/copiloto/PrioridadesTurno.module.css`** (NUEVO)
- `.lista`, `.item`, `.critica`, `.texto`, `.titulo`, `.bloqueError`.
- Solo tokens CSS (`var(--...)`), sin hex ni inline styles.

**`src/paginas/Tareas.tsx`**
- Agregué bloque "Orden de visita" dentro de la tarjeta derecha.
- `sugerirOrden()`: vecino más cercano determinístico, arranca por la más urgente (`NoSePuedePasar > Precaución > SePuedePasar`) y desde ahí siempre a la más cercana que quede.
- Agregué selector de cuadrilla con todas las que tienen tareas pendientes.
- Distancia total mostrada al final; "Descartar" borra el orden en memoria.
- Distancias son matemáticas (haversine), no rutas de calles; aclarado en nota.
- `role="status"` aria-live="polite" anuncia el anuncio.
- Build limpio: `tsc -b` sin errores, `vite build` 2082 modules.

**`Reportes.tsx`** (Revertido)
- Eliminados los imports de `ParteTurno`/`ParesSimilares` y las inserciones.
- Quedó exactamente igual al blob previo al commit `06bb6da` (`ce7630d`), comprobado con `git diff`.

## 2. Resultado exacto de `npm run build`

```
> tapepora-ui@0.1.0 build
> tsc -b && vite build

vite v6.4.4 building for production...
✓ 2082 modules transformed.
...
dist/assets/index-Nd9h4Pso.js   547.04 kB │ gzip: 153.73 kB

(!) Some chunks are larger than 500 kB after minification. Consider: ...
✓ built in 5.02s
```

`tsc -b` limpio. Warning de chunk >500 kB es el preexistente.

## 3. Cómo garantizo que cambiar de pestaña no dispara pedidos

Doble candado en cada componente:

1. El `useEffect` corre solo cuando cambia `visible` y un `ref` corta el segundo intento:

```tsx
// ParteTurno.tsx
const yaPedidoRef = useRef(false);
useEffect(() => {
  if (!visible || yaPedidoRef.current) return;
  yaPedidoRef.current = true;
  void pedir(ventana);
}, [visible]);
```

```tsx
// ParesSimilares.tsx
const yaPedidoRef = useRef(false);
useEffect(() => {
  if (!visible || yaPedidoRef.current) return;
  yaPedidoRef.current = true;
  void buscar();
}, [visible]);
```

```tsx
// PrioridadesTurno.tsx
const yaPedidoRef = useRef(false);
useEffect(() => {
  if (!visible || yaPedidoRef.current) return;
  yaPedidoRef.current = true;
  void cargar();
}, [visible]);
```

2. Los tabpanels permanecen montados con `hidden` mientras el panel está abierto, así que Resumen → Parte → Resumen no desmonta el componente: `yaPedidoRef` sigue en `true` y no hay request.

La aclaración honesta: el panel (`<section>`) se sigue montando condicionalmente con `{abierto ? ... : null}` (comportamiento preexistente). Al cerrar y reabrir el panel, los componentes se remontan y `yaPedidoRef` nace en `false`; la primera vez que entrás a la pestaña en ese nuevo montaje se hace un pedido. Cambiar de pestaña nunca lo hace.

## 4. Qué toqué del panel existente y cómo verifiqué que no rompí nada

- Toqué **solo el layout de scroll**: `.panel` pasó a flex column con `overflow: hidden` y `.contenido` es ahora el scroller. Es necesario para que el parte largo scrollee dentro de la pestaña y no estire el panel. No cambié handlers, refs ni estado.
- No modifiqué ni una línea de `sonar()`, `cambiarVolumen()`, los handlers de arrastre (`onPointerDown/Move/Up` de la gota, panel y resize), el saludo, la mirada de reojo, el badge/aviso ni `estado`. El diff de `CopilotoOperativo.tsx` se limita a imports, constantes de pestañas, `AjustarMapa`, el handler del tablist y el JSX de tabs/tabpanels.
- `Reportes.tsx` volvió exactamente al estado previo (diff inverso exacto del commit `06bb6da`).
- Verificación: `tsc -b` limpio y lectura del diff completo. **No** hice verificación visual en navegador (no levanté servidor), así que sonido, arrastre, saludo y el scroll real de las pestañas quedan pendientes de prueba manual.

## 5. Qué no pude cumplir

- No verifiqué visualmente ni con lector de pantalla en navegador. La accesibilidad (foco de pestañas, anuncios de carga, legibilidad del parte) está implementada pero no probada en runtime.
- No resolví la conservación de datos entre **cerrar y reabrir** el panel: como la sección se monta solo cuando `abierto` es true, reabrir remonta y puede repetir un pedido al entrar por primera vez a Parte/Parecidos/Turno. Cambiar de pestaña sí está garantizado sin requests. Si querés cachear entre aperturas, hay que decidir si el panel queda montado siempre (con costo de tiles de Leaflet) o mover el cache a un nivel superior.
- No hice commit ni levanté servidor, según lo indicado.

## Key Learnings

1. El ref de disparo único (`yaPedidoRef`) más `useEffect([visible])` elimina los pedidos por re-render y por cambio de pestaña.
2. Mantener los tabpanels montados con `hidden` preserva el estado interno y evita repetir llamadas de IA.
3. Leaflet dentro de un tabpanel oculto necesita `invalidateSize()` al volver a mostrarse.
4. Cambiar `.panel` a flex column permite que cada pestaña tenga su propio scroll independiente.
5. El estado de pestaña sobrevive al cierre del panel, pero sus hijos no, porque la sección se monta condicionalmente; reabrir puede repetir el primer pedido.

## 6. Descubrimientos finales (para el usuario)

- **Prioridades del turno** ya no necesita IA: se calculan con reglas determinísticas del COE (criticos sin tarea + tareas sin cuadrilla + antiguedad). Una sola llamada por pedido bajo demanda.
- **Orden de visita** de cuadrillas es 100% frontend: vecino más cercano greedy, sin backend, sin cuota IA. Usa coordenadas que ya vienen en los reportes.
- **Nombres de pestañas**: `Situación · Turno · Parecidos` (antes `Resumen · Turno · Parecidos`). La pestaña "Situación" incluye el resumen de la última hora + sugerencias de zona cortada.
- **No hex colors**: todas las nuevas CSS usan tokens (`var(--color-...)`). Verificaré que no se escapen en futuras ediciones.
- **Build limpio**: `tsc -b` 0 errores, `vite build` 2082 modules transformados, solo warning preexistente de chunk >500 kB.