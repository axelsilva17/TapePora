import assert from "node:assert/strict";
import test from "node:test";

import {
  avisarCambio,
  estadoPermisoAvisos,
  notificar,
  prepararSonido,
  sonarAviso,
  vibrar,
} from "./avisos.ts";

// These modules are imported by Client Components, but Next still evaluates them on
// the server: nothing may touch window, Notification or navigator there.

test("sin navegador, pedir el permiso no rompe y se informa no soportado", () => {
  assert.equal(typeof globalThis.window, "undefined");
  assert.equal(estadoPermisoAvisos(), "no-soportado");
});

test("sin navegador, sonido y vibracion son inocuos", () => {
  assert.doesNotThrow(() => sonarAviso());
  assert.doesNotThrow(() => vibrar());
  assert.doesNotThrow(() => prepararSonido());
});

test("sin permiso concedido no se crea ninguna notificacion", () => {
  assert.equal(notificar("TapePora", "prueba"), false);
});

test("avisarCambio no lanza sin navegador", () => {
  assert.doesNotThrow(() => avisarCambio("TapePora", "prueba"));
});
