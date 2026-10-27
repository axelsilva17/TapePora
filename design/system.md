# TapePoraApp — Sistema de diseño (paleta propuesta: lavado de cara UX)

> Propuesta de paleta redactada por la solicitud del usuario (2026-10-27):
> Verde bosque oscuro #063D2E, Verde naturaleza #087D46, Amarillo dorado #F9AA28,
> Verde pastel #DFF3E4, Verde menta #70D6A5.

## Paleta propuesta (especificada por el usuario)

| Color | HEX | Uso según solicitud |
| --- | --- | --- |
| Verde bosque oscuro | `#063D2E` | Símbolo «Tape» y textos principales |
| Verde naturaleza | `#087D46` | «Pora», hojas y detalles |
| Amarillo dorado | `#F9AA28` | Sol del emblema y acentos visuales |
| Verde pastel | `#DFF3E4` | Fondo principal del diseño |
| Verde menta | `#70D6A5` | Circuitos y detalles tecnológicos |

## Tokens derivados (propuesta)

- `--color-fondo-pagina`: `#DFF3E4` (Verde pastel — fondo principal)
- `--color-superficie`: `#FFFFFF` o `#F6FAF5` (superficie limpia sobre verde pastel)
- `--color-barra-lateral`: `#063D2E` (Verde bosque oscuro — barra, símbolo, texto principal)
- `--color-primario`: `#087D46` (Verde naturaleza — acciones, detalles, hojas)
- `--color-texto-principal`: `#063D2E` (Verde bosque oscuro — textos principales)
- `--color-texto-secundario`: `#4A6A4E` (derivado oscuro para contraste sobre pastel)
- `--color-texto-sobre-barra`: `#DFF3E4` (Verde pastel sobre barra oscura)
- `--color-texto-sobre-barra-activo`: `#FFFFFF`
- `--color-superficie-informativa`: `#E8F6EC` (verde menta muy suave)
- `--color-borde`: `#C6E0CE`
- `--color-fondo-item-activo`: `rgba(255,255,255,0.12)` sobre barra oscura
- `--color-fondo-item-hover`: `rgba(255,255,255,0.08)` sobre barra oscura
- `--color-exito`: `#087D46` (Verde naturaleza)
- `--color-exito-suave`: `#DFF3E4`
- `--color-alerta`: `#F9AA28` (Amarillo dorado — acento/alerta visual)
- `--color-alerta-suave`: `#FFF5DB`
- `--color-peligro`: `#9B2C2C` (mantenido de seguridad, no cambia con paleta verde)
- `--color-primario-suave`: `#E8F6EC`
- `--color-acentos`: `#F9AA28` (Amarillo dorado — sol/acentos)
- `--color-menta`: `#70D6A5` (Verde menta — circuitos, detalles tecnológicos)

## Tipografía (se mantiene, no cambia con esta paleta)

- Fuente base: `Inter Variable` / `system-ui` / `Segoe UI`
- Escala: `--tipografia-11` a `--tipografia-32`
- Pesos: `400`, `600`, `700`
- Interlineado: `1.4`

## Espaciado, radios, medidas (se mantienen los tokens actuales)

- `--espacio-4` a `--espacio-32` (px)
- `--radio-pill`: `6px`; `--radio-item`: `8px`; `--radio-simbolo`: `10px`
- Layout: `--ancho-barra-lateral`: `232px`; `--alto-cabecera`: `68px`; `--ancho-panel-lateral`: `420px`
- Transición: `--transicion-rapida`: `120ms ease`

## Componentes con paleta propuesta

- Barra lateral: fondo `#063D2E`, texto `#DFF3E4`, símbolo `#FFFFFF` sobre `#063D2E`
- Cabecera: fondo `#FFFFFF` o `#F6FAF5`, texto `#063D2E`
- Botones primarios: fondo `#087D46`, texto `#FFFFFF`, hover `#065A32`
- Botones secundarios: borde `#063D2E`, texto `#063D2E`, hover `#DFF3E4`
- Acentos/sol: `#F9AA28` en iconos, estados activos, chips de éxito
- Circuitos/tecnología: `#70D6A5` en detalles, líneas decorativas, elementos de mapa
- Fondo página: `#DFF3E4` (verde pastel — base del diseño)
- Borde: `#C6E0CE` (derivado de la paleta verde)
