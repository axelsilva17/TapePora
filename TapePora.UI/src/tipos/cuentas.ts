/** Tipos del formulario de registro de vecinos, compartidos con la pantalla de ingreso. */

export interface DatosRegistroVecino {
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  contrasena: string;
  confirmarContrasena: string;
}

export type CampoRegistro = keyof DatosRegistroVecino;

export type ErroresRegistro = Partial<Record<CampoRegistro, string>>;
