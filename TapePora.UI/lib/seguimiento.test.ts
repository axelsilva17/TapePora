import assert from "node:assert/strict";
import { test } from "node:test";

import { descripcionReporte, etiquetaSeguimiento, noticeForTareaEstado, numeroReporte, ubicacionReporte } from "./seguimiento.ts";

test("etiquetaSeguimiento names every task state and falls back to the reporte state", () => {
  assert.equal(etiquetaSeguimiento({ tareaEstado: "Resuelto", estado: "Clasificado" }), "Resuelta");
  assert.equal(etiquetaSeguimiento({ tareaEstado: "EnCamino", estado: "Clasificado" }), "Cuadrilla en camino");
  assert.equal(etiquetaSeguimiento({ tareaEstado: "Libre", estado: "Clasificado" }), "Tarea asignada");
  assert.equal(etiquetaSeguimiento({ tareaEstado: null, estado: "Clasificado" }), "Clasificada");
  assert.equal(etiquetaSeguimiento({ estado: "Recibido" }), "Recibida");
  assert.equal(etiquetaSeguimiento({ tareaEstado: "EstadoQueNoExiste", estado: "Clasificado" }), "Clasificada");
});

test("noticeForTareaEstado announces only on the way and resolved, with stable keys", () => {
  assert.deepEqual(noticeForTareaEstado("abc", "EnCamino", "R-007 · Calle Falsa 123"), {
    key: "abc:EnCamino",
    message: "La cuadrilla está en camino: R-007 · Calle Falsa 123",
  });
  assert.deepEqual(noticeForTareaEstado("abc", "Resuelto", "R-007 · Calle Falsa 123"), {
    key: "abc:Resuelto",
    message: "El reporte fue resuelto: R-007 · Calle Falsa 123",
  });
  assert.equal(noticeForTareaEstado("abc", "Libre", "R-007 · Calle Falsa 123"), null);
  assert.equal(noticeForTareaEstado("abc", null, "R-007 · Calle Falsa 123"), null);
  assert.equal(noticeForTareaEstado("abc", undefined, "R-007 · Calle Falsa 123"), null);
});

test("reporte reference helpers pad the number and fall back on the location", () => {
  assert.equal(numeroReporte(7), "R-007");
  assert.equal(numeroReporte(1234), "R-1234");
  assert.equal(numeroReporte(null), "R-000");
  assert.equal(ubicacionReporte({ direccion: "  Calle Falsa 123  ", lat: 1, lng: 2 }), "Calle Falsa 123");
  assert.equal(ubicacionReporte({ direccion: "   ", lat: -34.6, lng: -58.4 }), "-34.6, -58.4");
  assert.equal(ubicacionReporte({ direccion: null, lat: null, lng: null }), "Sin ubicación escrita");
  assert.equal(descripcionReporte({ numero: 7, direccion: "Calle Falsa 123", lat: null, lng: null }), "R-007 · Calle Falsa 123");
});
