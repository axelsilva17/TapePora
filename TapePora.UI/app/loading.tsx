import { EsqueletoLista } from "@/components/Esqueleto";

// pantalla de carga de Next mientras el servidor trae los datos de la página
export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="tp-esqueleto" style={{ height: 28, width: 220 }} aria-hidden="true" />
      <EsqueletoLista filas={5} />
    </div>
  );
}
