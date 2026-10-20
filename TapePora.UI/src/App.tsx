import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./componentes/layout/AppShell";
import { CrearTarea } from "./paginas/CrearTarea";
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

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
