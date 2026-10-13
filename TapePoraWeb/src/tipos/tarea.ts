export interface Tarea {
  id: string;
  descripcion: string;
  estado: "Libre" | "EnCamino" | "Resuelto";
}
