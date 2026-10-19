import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./componentes/layout/AppShell";
import { EnConstruccion } from "./paginas/EnConstruccion";
import { Login } from "./paginas/Login";
import { Reportes } from "./paginas/Reportes";
import { Simulador } from "./paginas/Simulador";
import { Tareas } from "./paginas/Tareas";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<AppShell />}>
          <Route
            path="/"
            element={<EnConstruccion titulo="Centro de operaciones" />}
          />
          <Route path="/reportes" element={<Reportes />} />
          <Route
            path="/zonas-cortadas"
            element={<EnConstruccion titulo="Zonas cortadas" />}
          />
          <Route path="/tareas" element={<Tareas />} />
          <Route path="/simulador" element={<Simulador />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
