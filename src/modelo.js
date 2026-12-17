// Modelo único de la práctica 6: una ROM de 4 palabras BCD, cuatro MUX 4:1 en paralelo (uno por bit)
// y un decodificador BCD a 7 segmentos. De aquí salen la protoboard, el LCD, la tabla, la carta de
// tiempos, el circuito lógico y el monitor serie.
import { nivelPot, nivelInicial, bin } from '../kit/arduino.js';

export const ROM_INICIAL = [3, 8, 1, 6];

// MUX 4:1 de un bit con compuertas: Y = D0·S1'·S0' + D1·S1'·S0 + D2·S1·S0' + D3·S1·S0
export function mux4(d0, d1, d2, d3, s1, s0) {
  const n1 = s1 ? 0 : 1; const n0 = s0 ? 0 : 1;
  return (d0 & n1 & n0) | (d1 & n1 & s0) | (d2 & s1 & n0) | (d3 & s1 & s0);
}
// Cuatro MUX en paralelo: el bit b de la salida sale del bit b de cada palabra de la ROM.
export function leerROM(rom, sel) {
  const s1 = (sel >> 1) & 1; const s0 = sel & 1;
  let y = 0;
  for (let b = 0; b < 4; b++) y |= mux4((rom[0] >> b) & 1, (rom[1] >> b) & 1, (rom[2] >> b) & 1, (rom[3] >> b) & 1, s1, s0) << b;
  return y;
}

// Decodificador BCD a 7 segmentos: cadena "abcdefg" de cada dígito.
export const SEG7 = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
// Las mismas salidas con ecuaciones minimizadas (A = Y3, B = Y2, C = Y1, D = Y0; 10 a 15 son "no importa").
export function seg7Ecuaciones(y) {
  const A = (y >> 3) & 1; const B = (y >> 2) & 1; const C = (y >> 1) & 1; const D = y & 1;
  const nB = B ^ 1; const nC = C ^ 1; const nD = D ^ 1;
  const a = A | C | (B & D) | (nB & nD);
  const b = nB | (nC & nD) | (C & D);
  const c = B | nC | D;
  const d = A | (nB & nD) | (C & nD) | (B & nC & D) | (nB & C);
  const e = (nB & nD) | (C & nD);
  const f = A | (nC & nD) | (B & nC) | (B & nD);
  const g = A | (B & nC) | (nB & C) | (C & nD);
  return `${a}${b}${c}${d}${e}${f}${g}`;
}

// El dígito se dibuja en el LCD con cuatro caracteres propios (2 x 2 celdas de 5 x 8 puntos):
// 1 = arriba izquierda, 2 = arriba derecha, 3 = abajo izquierda, 4 = abajo derecha.
export function glifos(seg) {
  const [a, b, c, d, e, f, g] = [...seg].map(Number);
  const ul = []; const ur = []; const ll = []; const lr = [];
  for (let r = 0; r < 8; r++) {
    ul.push((a && r < 2 ? 31 : 0) | (f ? 24 : 0) | (g && r >= 6 ? 31 : 0));
    ur.push((a && r < 2 ? 31 : 0) | (b ? 3 : 0) | (g && r >= 6 ? 31 : 0));
    ll.push((e ? 24 : 0) | (d && r >= 6 ? 31 : 0));
    lr.push((c ? 3 : 0) | (d && r >= 6 ? 31 : 0));
  }
  return { 1: ul, 2: ur, 3: ll, 4: lr };
}

const textoROM = (rom) => `ROM: [0]=${rom[0]} [1]=${rom[1]} [2]=${rom[2]} [3]=${rom[3]}`;
function linea(est) {
  const y = leerROM(est.rom, est.sel);
  return `n=${est.n} S1S0=${bin(est.sel, 2)} ROM[${est.sel}]=${y} Y=${bin(y, 4)} seg=${SEG7[y]}`;
}
const NO_VALIDO = 'Comando no valido. Usa R<dir>=<valor> (ej. R2=5) o ?';

export const modelo = {
  entradas: { SEL: { tipo: 'pot', ini: 0 } },
  inicial: (ent) => ({ sel: nivelInicial(ent.SEL, 4), rom: [...ROM_INICIAL], n: 0 }),
  arranque: (est) => ['Practica 6: MUX 4:1 y ROM', 'SEL=A5 elige la direccion. Envia R<dir>=<valor> (ej. R2=5) o ?', textoROM(est.rom), linea(est)],
  // El potenciómetro SEL da S1 S0. Cada cambio de dirección es un renglón de la tabla.
  pot(est, id, ent) {
    const sel = nivelPot(est.sel, ent.SEL, 4);
    if (sel === est.sel) return null;
    const e = { ...est, sel, n: est.n + 1 };
    return { est: e, serie: [linea(e)], flanco: true, causa: 'SEL' };
  },
  // Por Serial: R<dir>=<valor> escribe una palabra de la ROM simulada; ? la imprime.
  texto(est, txt) {
    const t = txt.replace(/\r/g, '');
    if (t === '') return null;
    if (t === '?') return { serie: [textoROM(est.rom)] };
    const m = /^[Rr]([0-3])=([0-9])$/.exec(t);
    if (!m) return { serie: [NO_VALIDO] };
    const rom = [...est.rom]; rom[Number(m[1])] = Number(m[2]);
    const e = { ...est, rom, n: est.n + 1 };
    return { est: e, serie: [`ROM[${m[1]}] <- ${m[2]}`, linea(e)], flanco: true, causa: 'ROM' };
  },
  senales(est) {
    const y = leerROM(est.rom, est.sel);
    const s = { S1: (est.sel >> 1) & 1, S0: est.sel & 1, DIR: est.sel, Y3: (y >> 3) & 1, Y2: (y >> 2) & 1, Y1: (y >> 1) & 1, Y0: y & 1, Y: y, SEG: SEG7[y] };
    [...SEG7[y]].forEach((v, i) => { s['abcdefg'[i]] = Number(v); });
    est.rom.forEach((v, i) => { s[`R${i}`] = v; });
    return s;
  },
  salidas(est) {
    const y = leerROM(est.rom, est.sel);
    return {
      pines: { D2: (est.sel >> 1) & 1, D3: est.sel & 1, D4: (y >> 3) & 1, D5: (y >> 2) & 1, D6: (y >> 1) & 1, D7: y & 1 },
      lcd: [`S=${bin(est.sel, 2)} ROM[${est.sel}]=${y} \x01\x02`, `Y=${bin(y, 4)} (BCD)  \x03\x04`],
      glifos: glifos(SEG7[y]),
    };
  },
  lecturaPot: (est) => `S1S0=${bin(est.sel, 2)}`,
  resumen(est) {
    const y = leerROM(est.rom, est.sel);
    return `S1 S0 = ${bin(est.sel, 2)}   ROM[${est.sel}] = ${y}   Y3..Y0 = ${bin(y, 4)}   segmentos abcdefg = ${SEG7[y]}`;
  },
};
