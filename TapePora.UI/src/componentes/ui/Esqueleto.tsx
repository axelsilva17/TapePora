import estilos from "./Esqueleto.module.css";

type PropsEsqueleto = {
  ancho?: string;
  alto?: string;
  radio?: string;
};

export function Esqueleto({
  ancho = "100%",
  alto = "16px",
  radio,
}: PropsEsqueleto) {
  return (
    <span
      aria-hidden="true"
      className={estilos.bloque}
      style={{
        width: ancho,
        height: alto,
        borderRadius: radio ?? "var(--radio-pill)",
      }}
    />
  );
}

const ANCHOS_TEXTO = ["100%", "92%", "76%", "88%"];

export function EsqueletoTexto({ lineas = 3 }: { lineas?: number }) {
  return (
    <div className={estilos.texto}>
      {Array.from({ length: lineas }, (_, indice) => (
        <Esqueleto
          key={indice}
          ancho={ANCHOS_TEXTO[indice % ANCHOS_TEXTO.length]}
          alto="14px"
        />
      ))}
    </div>
  );
}

export type VarianteEsqueleto =
  | "tabla"
  | "formulario"
  | "detalle"
  | "tarjetas"
  | "lista";

type PropsPagina = {
  variante: VarianteEsqueleto;
  panel?: boolean;
};

function TarjetaTabla() {
  return (
    <div className={estilos.tarjeta}>
      <div className={`${estilos.filaTabla} ${estilos.filaCabecera}`}>
        <Esqueleto ancho="70%" alto="12px" />
        <Esqueleto ancho="80%" alto="12px" />
        <Esqueleto ancho="70%" alto="12px" />
        <Esqueleto ancho="60%" alto="12px" />
      </div>
      {Array.from({ length: 6 }, (_, indice) => (
        <div key={indice} className={estilos.filaTabla}>
          <Esqueleto ancho="70%" alto="14px" />
          <Esqueleto ancho="80%" alto="14px" />
          <Esqueleto ancho="70%" alto="14px" />
          <Esqueleto ancho="55%" alto="14px" />
        </div>
      ))}
    </div>
  );
}

function TarjetaFormulario() {
  return (
    <div className={estilos.tarjeta}>
      {Array.from({ length: 5 }, (_, indice) => (
        <div key={indice} className={estilos.grupoCampo}>
          <Esqueleto ancho="120px" alto="12px" />
          <Esqueleto ancho="100%" alto="36px" radio="var(--radio-item)" />
        </div>
      ))}
    </div>
  );
}

function TarjetaDetalle() {
  return (
    <div className={estilos.tarjeta}>
      <Esqueleto ancho="60%" alto="24px" />
      <EsqueletoTexto lineas={3} />
      <Esqueleto ancho="100%" alto="260px" radio="var(--radio-item)" />
      <div className={estilos.filaBotones}>
        <Esqueleto ancho="100%" alto="36px" />
        <Esqueleto ancho="100%" alto="36px" />
      </div>
    </div>
  );
}

function TarjetaMedios() {
  return (
    <div className={estilos.tarjeta}>
      <Esqueleto ancho="40%" alto="12px" />
      <Esqueleto ancho="80%" alto="18px" />
      <EsqueletoTexto lineas={2} />
      <Esqueleto ancho="100%" alto="160px" radio="var(--radio-item)" />
    </div>
  );
}

function TarjetaLista() {
  return (
    <div className={estilos.tarjeta}>
      {Array.from({ length: 3 }, (_, indice) => (
        <div key={indice} className={estilos.filaLista}>
          <div className={estilos.columnaLista}>
            <Esqueleto ancho="45%" alto="14px" />
            <Esqueleto ancho="70%" alto="12px" />
          </div>
          <Esqueleto ancho="72px" alto="24px" />
        </div>
      ))}
    </div>
  );
}

function ContenidoVariante({
  variante,
  panel,
}: PropsPagina) {
  if (variante === "formulario") return <TarjetaFormulario />;
  if (variante === "detalle") return <TarjetaDetalle />;
  if (variante === "lista") return <TarjetaLista />;
  if (variante === "tarjetas") {
    return (
      <div className={estilos.grillaTarjetas}>
        <TarjetaMedios />
        <TarjetaMedios />
      </div>
    );
  }

  if (panel) {
    return (
      <div className={estilos.grillaPanel}>
        <div className={estilos.columna}>
          <TarjetaTabla />
        </div>
        <div className={estilos.columna}>
          <TarjetaDetalle />
        </div>
      </div>
    );
  }

  return <TarjetaTabla />;
}

export function EsqueletoPagina({ variante, panel = false }: PropsPagina) {
  return (
    <div
      className={estilos.contenedor}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className={estilos.oculto}>Cargando…</span>

      <div className={estilos.encabezado}>
        <Esqueleto ancho="280px" alto="32px" />
        <Esqueleto ancho="min(100%, 480px)" alto="14px" />
      </div>

      <ContenidoVariante variante={variante} panel={panel} />
    </div>
  );
}
