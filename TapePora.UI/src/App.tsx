import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./componentes/layout/AppShell";
import { AppShellCuadrilla } from "./componentes/layout/AppShellCuadrilla";
import { MarcoSimulador } from "./componentes/layout/MarcoSimulador";
import { ProveedorAutenticacion } from "./contexto/ContextoAutenticacion";
import { CrearTarea } from "./paginas/CrearTarea";
import { DetalleTarea } from "./paginas/cuadrilla/DetalleTarea";
import { MiPerfil } from "./paginas/cuadrilla/MiPerfil";
import { MisTareas } from "./paginas/cuadrilla/MisTareas";
import { TareaResuelta } from "./paginas/cuadrilla/TareaResuelta";
import { EnConstruccion } from "./paginas/EnConstruccion";
import { Login } from "./paginas/Login";
import { Mapa } from "./paginas/Mapa";
import { MapaInvitado } from "./paginas/MapaInvitado";
import { DetalleReporte } from "./paginas/DetalleReporte";
import { MisReportes } from "./paginas/MisReportes";
import { Reportes } from "./paginas/Reportes";
import { RevisarReporte } from "./paginas/RevisarReporte";
import { Simulador } from "./paginas/Simulador";
import { NuevoReporte } from "./paginas/NuevoReporte";
import { Tareas } from "./paginas/Tareas";
import { Usuarios } from "./paginas/Usuarios";
import { RutaProtegida } from "./rutas/RutaProtegida";

export function App() {
  return (
    <BrowserRouter>
      <ProveedorAutenticacion>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/mapa" element={<MapaInvitado />} />

          <Route element={<RutaProtegida roles={["Administrador"]} />}>
            <Route element={<MarcoSimulador />}>
              <Route path="/simulador" element={<Simulador />} />
            </Route>
          </Route>

          <Route element={<RutaProtegida roles={["Administrador"]} />}>
            <Route element={<AppShell />}>
              <Route path="/usuarios" element={<Usuarios />} />
            </Route>
          </Route>

          <Route element={<RutaProtegida roles={["Persona", "OperadorCoe", "Administrador"]} />}>
            <Route element={<MarcoSimulador />}>
              <Route path="/nuevo-reporte" element={<NuevoReporte />} />
            </Route>
          </Route>

          <Route element={<RutaProtegida roles={["Persona", "OperadorCoe", "Administrador"]} />}>
            <Route element={<AppShell />}>
              <Route path="/reportes/:id" element={<DetalleReporte />} />
            </Route>
          </Route>

          <Route element={<RutaProtegida roles={["Persona", "OperadorCoe", "Administrador"]} />}>
            <Route element={<AppShell />}>
              <Route path="/mi-perfil" element={<MiPerfil />} />
            </Route>
          </Route>

          <Route element={<RutaProtegida roles={["OperadorCoe", "Administrador"]} />}>
            <Route element={<AppShell />}>
              {/* centro de operaciones del COE: ahora muestra el mapa en vez de "En construcción" */}
              <Route path="/" element={<Mapa />} />
              <Route path="/reportes" element={<Reportes />} />
              <Route path="/reportes/mis" element={<MisReportes />} />
              <Route
                path="/reportes/:id/revisar"
                element={<RevisarReporte />}
              />
              <Route path="/zonas-cortadas" element={<EnConstruccion />} />
              <Route path="/tareas" element={<Tareas />} />
              <Route path="/tareas/nueva" element={<CrearTarea />} />
            </Route>
          </Route>

          <Route element={<RutaProtegida roles={["Cuadrilla"]} />}>
            <Route element={<AppShellCuadrilla />}>
              <Route path="/cuadrilla/mis-tareas" element={<MisTareas />} />
              <Route path="/cuadrilla/tareas/:id" element={<DetalleTarea />} />
              <Route
                path="/cuadrilla/tareas/:id/resuelta"
                element={<TareaResuelta />}
              />
              <Route path="/cuadrilla/mi-perfil" element={<MiPerfil />} />
            </Route>
          </Route>

          <Route
            path="/cuadrilla"
            element={<Navigate to="/cuadrilla/mis-tareas" replace />}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ProveedorAutenticacion>
    </BrowserRouter>
  );
}
