import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const NOMBRE_COOKIE = "tapepora.token";

// rutas que requieren sesión (check optimista; el backend revalida con 401)
const rutasProtegidas = [
  "/reportes",
  "/tareas",
  "/mi-perfil",
  "/nuevo-reporte",
  "/zonas-cortadas",
  "/usuarios",
  "/admin",
  "/cuadrilla",
];

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  const esRutaProtegida = rutasProtegidas.some((r) => path === r || path.startsWith(`${r}/`));
  if (!esRutaProtegida) return NextResponse.next();

  const hayCookie = req.cookies.get(NOMBRE_COOKIE)?.value;
  if (!hayCookie) {
    const url = new URL("/login", req.nextUrl);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
