import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./componentes/layout/AppShell";
import { AppShellCuadrilla } from "./componentes/layout/AppShellCuadrilla";
import { CrearTarea } from "./paginas/CrearTarea";
import { DetalleTarea } from "./paginas/cuadrilla/DetalleTarea";
import { MiPerfil } from "./paginas/cuadrilla/MiPerfil";
import { MisTareas } from "./paginas/cuadrilla/MisTareas";
import { TareaResuelta } from "./paginas/cuadrilla/TareaResuelta";
import { EnConstruccion } from "./paginas/EnConstruccion";
import { Login } from "./paginas/Login";
import { Reportes } from "./paginas/Reportes";
import { RevisarReporte } from "./paginas/RevisarReporte";
import { Simulador } from "./paginas/Simulador";
import { Tareas } from "./paginas/Tareas";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<AppShell />}>
          <Route path="/" element={<EnConstruccion />} />
          <Route path="/reportes" element={<Reportes />} />
          <Route path="/reportes/:id/revisar" element={<RevisarReporte />} />
          <Route path="/zonas-cortadas" element={<EnConstruccion />} />
          <Route path="/tareas" element={<Tareas />} />
          <Route path="/tareas/nueva" element={<CrearTarea />} />
          <Route path="/simulador" element={<Simulador />} />
        </Route>

        <Route element={<AppShellCuadrilla />}>
          <Route path="/cuadrilla/mis-tareas" element={<MisTareas />} />
          <Route path="/cuadrilla/tareas/:id" element={<DetalleTarea />} />
          <Route
            path="/cuadrilla/tareas/:id/resuelta"
            element={<TareaResuelta />}
          />
          <Route path="/cuadrilla/mi-perfil" element={<MiPerfil />} />
        </Route>

        <Route
          path="/cuadrilla"
          element={<Navigate to="/cuadrilla/mis-tareas" replace />}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
