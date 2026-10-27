# TapePoraApp — Sistema de diseño

> Valores extraídos de `TapePora.UI/src/estilos/tokens.css` (frame COE Figma, 1440 px).

## Colores primitivas

| Token | Valor | Uso |
| --- | --- | --- |
| `--primitiva-petroleo-900` | `#103d46` | |
| `--primitiva-petroleo-600` | `#086575` | |
| `--primitiva-petroleo-100` | `#e5f1f3` | |
| `--primitiva-petroleo-200` | `#b9d6db` | |
| `--primitiva-gris-950` | `#183439` | |
| `--primitiva-gris-600` | `#5d7176` | |
| `--primitiva-gris-50` | `#f3f6f6` | |
| `--primitiva-blanco` | `#ffffff` | |
| `--primitiva-rojo-600` | `#af3d3d` | |

## Colores semánticas

| Token | Valor (from primitive) | Uso |
| --- | --- | --- |
| `--color-fondo-pagina` | `var(--primitiva-gris-50)` | Fondo de página |
| `--color-superficie` | `var(--primitiva-blanco)` | Superficie de componentes |
| `--color-superficie-informativa` | `var(--primitiva-petroleo-100)` | |
| `--color-barra-lateral` | `var(--primitiva-petroleo-900)` | Barra lateral |
| `--color-primario` | `var(--primitiva-petroleo-600)` | Primario |
| `--color-texto-principal` | `var(--primitiva-gris-950)` | Texto principal |
| `--color-texto-secundario` | `var(--primitiva-gris-600)` | Texto secundario |
| `--color-texto-sobre-barra` | `var(--primitiva-petroleo-200)` | Texto sobre barra |
| `--color-texto-sobre-barra-activo` | `var(--primitiva-blanco)` | Texto sobre barra activo |
| `--color-fondo-item-activo` | `rgba(255,255,255,0.094)` | Fondo item activo |
| `--color-fondo-item-hover` | `rgba(255,255,255,0.05)` | Fondo item hover |
| `--color-peligro` | `var(--primitiva-rojo-600)` | Peligro |
| `--color-peligro-suave` | `#fbecec` | |
| `--color-borde` | `#d7e2e4` | |
| `--color-exito` | `#25704f` | Éxito |
| `--color-exito-suave` | `#e8eeea` | |
| `--color-alerta` | `#94600c` | Alerta |
| `--color-alerta-suave` | `#fffef7` | |

## Espaciado (px)

| Token | Valor |
| --- | --- |
| `--espacio-4` | 4px |
| `--espacio-6` | 6px |
| `--espacio-7` | 7px |
| `--espacio-8` | 8px |
| `--espacio-10` | 10px |
| `--espacio-12` | 12px |
| `--espacio-14` | 14px |
| `--espacio-16` | 16px |
| `--espacio-18` | 18px |
| `--espacio-24` | 24px |
| `--espacio-28` | 28px |
| `--espacio-32` | 32px |

## Tipografía

| Token | Valor |
| --- | --- |
| `--fuente-base` | `"Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif` |
| `--tipografia-11` | 11px |
| `--tipografia-12` | 12px |
| `--tipografia-13` | 13px |
| `--tipografia-14` | 14px |
| `--tipografia-18` | 18px |
| `--tipografia-20` | 20px |
| `--tipografia-24` | 24px |
| `--tipografia-32` | 32px |
| `--peso-regular` | 400 |
| `--peso-semibold` | 600 |
| `--peso-bold` | 700 |
| `--interlineado-base` | 1.4 |

## Radios

| Token | Valor |
| --- | --- |
| `--radio-pill` | 6px |
| `--radio-item` | 8px |
| `--radio-simbolo` | 10px |

## Medidas de layout

| Token | Valor |
| --- | --- |
| `--ancho-barra-lateral` | 232px |
| `--alto-cabecera` | 68px |
| `--alto-barra-demostracion` | 35px |
| `--alto-item-menu` | 47px |
| `--alto-pill-estado` | 28px |
| `--tamano-simbolo` | 36px |
| `--alto-cabecera-cuadrilla` | 81px |
| `--alto-barra-cuadrilla` | 37px |
| `--alto-item-menu-cuadrilla` | 44px |
| `--ancho-panel-lateral` | 420px |

## Movimiento

| Token | Valor |
| --- | --- |
| `--transicion-rapida` | 120ms ease |