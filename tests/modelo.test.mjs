import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearSim, filasTabla, tramosCarta } from '../kit/sim.js';
import { lecturaDe } from '../kit/arduino.js';
import { modelo, mux4, leerROM, SEG7, seg7Ecuaciones, glifos, ROM_INICIAL } from '../src/modelo.js';

test('tabla de verdad del MUX 4:1 del enunciado: Y = D0, D1, D2, D3 según S1 S0', () => {
  for (let d = 0; d < 16; d++) for (let s = 0; s < 4; s++) {
    const bitsD = [0, 1, 2, 3].map((i) => (d >> i) & 1);
    assert.equal(mux4(...bitsD, (s >> 1) & 1, s & 1), bitsD[s]);
  }
});
test('cuatro MUX en paralelo entregan la palabra completa de la ROM', () => {
  for (let s = 0; s < 4; s++) assert.equal(leerROM(ROM_INICIAL, s), ROM_INICIAL[s]);
  for (let v = 0; v < 10; v++) for (let s = 0; s < 4; s++) { const rom = [0, 0, 0, 0]; rom[s] = v; assert.equal(leerROM(rom, s), v); }
});
test('decodificador de 7 segmentos: la tabla coincide con las ecuaciones para 0 a 9', () => {
  for (let v = 0; v < 10; v++) assert.equal(seg7Ecuaciones(v), SEG7[v], `dígito ${v}`);
  assert.equal(SEG7[8], '1111111');
  assert.equal(SEG7[1], '0110000');
});
test('cada combinación de selección muestra su valor de la ROM en LEDs y LCD', () => {
  const sim = crearSim(modelo);
  for (let s = 0; s < 4; s++) {
    sim.pot('SEL', lecturaDe(s, 4));
    const v = sim.senales(); const sal = sim.salidas();
    assert.equal(v.Y, ROM_INICIAL[s]);
    assert.equal(`${v.S1}${v.S0}`, s.toString(2).padStart(2, '0'));
    assert.equal(sal.pines.D4 * 8 + sal.pines.D5 * 4 + sal.pines.D6 * 2 + sal.pines.D7, ROM_INICIAL[s]);
    assert.equal(sal.pines.D2 * 2 + sal.pines.D3, s);
    assert.ok(sal.lcd.every((l) => l.length === 16), JSON.stringify(sal.lcd));
    assert.deepEqual(sal.glifos, glifos(SEG7[ROM_INICIAL[s]]));
  }
});
test('los caracteres del LCD encienden exactamente los segmentos del dígito', () => {
  const g8 = glifos(SEG7[8]);
  assert.deepEqual(g8[1], [31, 31, 24, 24, 24, 24, 31, 31]);
  assert.deepEqual(g8[4], [3, 3, 3, 3, 3, 3, 31, 31]);
  const g1 = glifos(SEG7[1]); // solo b y c
  assert.deepEqual(g1[1], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(g1[2], [3, 3, 3, 3, 3, 3, 3, 3]);
  assert.deepEqual(g1[3], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(g1[4], [3, 3, 3, 3, 3, 3, 3, 3]);
  for (let v = 0; v < 10; v++) for (const f of Object.values(glifos(SEG7[v]))) assert.ok(f.length === 8 && f.every((x) => x >= 0 && x < 32));
});
test('la ROM se puede reprogramar por Serial y los valores fuera de rango se rechazan', () => {
  const sim = crearSim(modelo);
  sim.enviar('R0=9');
  assert.equal(sim.senales().Y, 9);
  sim.enviar('R4=1'); sim.enviar('R1=12'); sim.enviar('hola');
  assert.deepEqual(sim.est.rom, [9, 8, 1, 6]);
  assert.equal(sim.serie.filter((l) => l.startsWith('Comando no valido')).length, 3);
  sim.reiniciar();
  assert.deepEqual(sim.est.rom, ROM_INICIAL);
});
test('límite: el ruido del potenciómetro en la frontera no hace brincar la selección', () => {
  const sim = crearSim(modelo);
  sim.pot('SEL', lecturaDe(3, 4));
  for (const v of [770, 766, 762, 769, 765]) sim.pot('SEL', v);
  assert.equal(sim.est.sel, 3);
  sim.pot('SEL', 758);
  assert.equal(sim.est.sel, 2);
  for (const v of [766, 770, 774]) sim.pot('SEL', v);
  assert.equal(sim.est.sel, 2);
});
test('tabla y carta de tiempos salen del mismo historial', () => {
  const sim = crearSim(modelo);
  for (const s of [1, 2, 3, 0]) sim.pot('SEL', lecturaDe(s, 4));
  const filas = filasTabla(sim.hist, [{ k: 'n' }, { k: 'S1' }, { k: 'S0' }, { k: 'Y' }, { k: 'SEG' }]);
  assert.deepEqual(filas.map((f) => f.celdas.join(' ')), ['0 0 0 3 1111001', '1 0 1 8 1111111', '2 1 0 1 0110000', '3 1 1 6 1011111', '4 0 0 3 1111001']);
  const eventos = tramosCarta(sim.hist).filter((t) => t.flanco);
  assert.deepEqual(eventos.map((t) => `${t.n}:${t.v.S1}${t.v.S0}=${t.v.Y}`), ['1:01=8', '2:10=1', '3:11=6', '4:00=3']);
});
test('al arrancar, la selección sale de la posición del potenciómetro', () => {
  const sim = crearSim(modelo);
  sim.ent.SEL = lecturaDe(2, 4); sim.reiniciar();
  assert.equal(sim.est.sel, 2);
  assert.equal(sim.serie.at(-1), 'n=0 S1S0=10 ROM[2]=1 Y=0001 seg=0110000');
});
