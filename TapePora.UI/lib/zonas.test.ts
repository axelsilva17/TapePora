import assert from "node:assert/strict";
import { test } from "node:test";

import { puntosDeCuadra } from "./zonas.ts";

test("puntosDeCuadra returns the street-block points stored with the zone", () => {
  const guardados: [number, number][] = [
    [-27.468, -58.83],
    [-27.4684, -58.831],
    [-27.4689, -58.8321],
  ];
  assert.deepEqual(puntosDeCuadra(guardados), guardados);
});

test("puntosDeCuadra rejects anything that cannot draw a cuadra", () => {
  // filas viejas: la zona no trae geometría guardada, así que el mapa cae al fallback
  assert.equal(puntosDeCuadra(undefined), null);
  assert.equal(puntosDeCuadra(null), null);
  assert.equal(puntosDeCuadra([]), null);

  // una cuadra necesita al menos dos puntos para ser una línea
  assert.equal(puntosDeCuadra([[-27.468, -58.83]]), null);

  // un punto mal formado invalida TODA la cuadra: no se dibuja media calle
  assert.equal(
    puntosDeCuadra([
      ["-27.468", "-58.83"],
      [-27.4684, -58.831],
    ]),
    null,
  );
  assert.equal(
    puntosDeCuadra([
      [-27.468],
      [-27.4684, -58.831],
    ]),
    null,
  );
  assert.equal(
    puntosDeCuadra([
      [-27.468, Number.NaN],
      [-27.4684, -58.831],
    ]),
    null,
  );

  // el backend manda un array de arrays; cualquier otra cosa no se dibuja
  assert.equal(puntosDeCuadra({ puntos: [] }), null);
  assert.equal(puntosDeCuadra("[[-27.468,-58.83],[-27.4684,-58.831]]"), null);
});
