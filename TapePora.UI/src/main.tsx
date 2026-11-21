import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@fontsource-variable/inter";
// estilos propios de leaflet: posicionan las teselas, los botones de zoom y los popups
import "leaflet/dist/leaflet.css";
import "./estilos/global.css";

import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
