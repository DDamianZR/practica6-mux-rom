import { iniciarPractica } from '../kit/app.js';
import { s } from '../kit/dom.js';
import { lecturaDe, bin } from '../kit/arduino.js';
import { modelo, leerROM, SEG7, seg7Ecuaciones, ROM_INICIAL } from './modelo.js';
import { hw } from './hardware.js';
import { contenido } from './contenido.js';

const irA = (k) => ['pot', 'SEL', lecturaDe(k, 4)];

iniciarPractica({
  num: 6,
  titulo: 'Multiplexor 4:1 y ROM',
  subtitulo: 'Cuatro MUX en paralelo leen una ROM y el dígito se ve en 7 segmentos sobre el LCD',
  modelo,
  hw,
  sketch: { ruta: 'arduino/mux_rom/mux_rom.ino', nombre: 'mux_rom.ino', librerias: 'LiquidCrystal (ya viene con el Arduino IDE)' },
  ayuda: 'Gira el potenciómetro <b>SEL</b> (arrástralo, o usa las flechas con el foco en él) para elegir la dirección S1 S0. Los LEDs amarillos muestran la selección, los rojos el dato BCD que sale de los MUX y el LCD dibuja el dígito en 7 segmentos. <kbd>espacio</kbd> pasa a la siguiente dirección.',
  controles: {
    paso: { etiqueta: 'Siguiente dirección', accion: (sim) => sim.pot('SEL', lecturaDe((sim.est.sel + 1) % 4, 4)) },
    demos: [
      { nombre: 'Verificar las 4 combinaciones de selección', pasos: [['reiniciar'], irA(0), irA(1), irA(2), irA(3), irA(0)] },
      { nombre: 'Reprogramar la ROM por el monitor serie', pasos: [irA(2), ['enviar', 'R2=5'], ['enviar', 'R2=9'], ['enviar', 'R2=0'], ['enviar', '?']] },
      { nombre: 'Recorrer los dígitos 0 a 9 en la dirección 0', pasos: [irA(0), ...Array.from({ length: 10 }, (_, v) => ['enviar', `R0=${v}`]), ['enviar', `R0=${ROM_INICIAL[0]}`]] },
    ],
  },
  tabla: {
    titulo: 'Tabla de funcionamiento',
    leyenda: 'Selección, dato leído de la ROM y segmentos encendidos en cada cambio',
    columnas: [
      { k: 'n', t: 'Evento', fmt: String },
      { k: 'S1', t: 'S1', grupo: 'b' }, { k: 'S0', t: 'S0' },
      { k: 'DIR', t: 'Y =', fmt: (v) => `D${v}`, ayuda: 'Entrada del MUX que pasa a la salida' },
      { k: 'Y3', t: 'Y3', grupo: 'b2' }, { k: 'Y2', t: 'Y2' }, { k: 'Y1', t: 'Y1' }, { k: 'Y0', t: 'Y0' },
      { k: 'Y', t: 'Dígito', grupo: 'b3', fmt: String },
      { k: 'SEG', t: 'a b c d e f g', fmt: (v) => [...v].join(' ') },
    ],
    nota: 'No hay reloj: el circuito es combinacional. Cada renglón es un cambio de selección o una escritura en la ROM.',
  },
  serie: { ejemplo: 'R2=5', nota: '<code>R2=5</code> escribe el valor 5 en la dirección 2 de la ROM (direcciones 0 a 3, valores 0 a 9). <code>?</code> imprime la ROM.' },
  carta: {
    senales: [
      { k: 'S1', entrada: true, cls: 'entrada' }, { k: 'S0', entrada: true, cls: 'entrada' },
      { k: 'Y3' }, { k: 'Y2' }, { k: 'Y1' }, { k: 'Y0' },
      { k: 'Y', etq: 'Dígito', tipo: 'bus' },
    ],
    intro: 'El circuito no tiene reloj: cada número de arriba es un evento (cambio de selección o escritura en la ROM) y corresponde al renglón con ese número en la tabla. La salida Y sigue a la selección con solo el retardo de las compuertas.',
  },
  logica: {
    titulo: 'Circuito lógico equivalente',
    intro: 'La ROM entrega sus cuatro palabras al mismo tiempo. Un MUX 4:1 deja pasar un solo bit, así que hay cuatro en paralelo con las mismas S1 y S0: aquí se dibuja con compuertas el del bit 0, y los otros tres son idénticos. La salida de 4 bits entra al decodificador que enciende los segmentos.',
    w: 1000, h: 420,
    dibujar(e) {
      const bit0 = (k) => (v, sim) => sim.est.rom[k] & 1;
      const X = { n1: 236, s1: 254, n0: 272, s0: 290 };
      const yk = (k) => 120 + k * 62;
      // Selección y sus negaciones (S1 baja desde arriba, S0 sube desde abajo)
      const tS1 = e.terminal(96, 30, 'S1', 'S1');
      e.cable('S1', [tS1, [X.s1, 30], [X.s1, yk(3) + 20]]);
      e.union('S1', 130, 30);
      e.cable('S1', [[130, 30], [130, 84], [150, 84]]);
      const not1 = e.compuerta('not', 150, 74);
      e.cable((v) => 1 - v.S1, [not1.y, [X.n1, 84], [X.n1, yk(1) + 20]]);
      e.texto(196, 78, "S1'", { cls: 'tenue' });
      const tS0 = e.terminal(96, 396, 'S0', 'S0');
      e.cable('S0', [tS0, [X.s0, 396], [X.s0, yk(1) + 30]]);
      e.union('S0', 130, 396);
      e.cable('S0', [[130, 396], [130, 372], [150, 372]]);
      const not0 = e.compuerta('not', 150, 362);
      e.cable((v) => 1 - v.S0, [not0.y, [X.n0, 372], [X.n0, yk(0) + 30]]);
      e.texto(196, 366, "S0'", { cls: 'tenue' });
      // ROM
      e.texto(24, 100, 'ROM de 4 palabras', { cls: 'titulo' });
      for (let k = 0; k < 4; k++) {
        e.celda(24, yk(k) - 3, 34, 26, () => bin(k, 2), (v) => (v.DIR === k ? 1 : ''));
        e.celda(58, yk(k) - 3, 108, 26, (v, sim) => `${bin(sim.est.rom[k], 4)} = ${sim.est.rom[k]}`, (v) => (v.DIR === k ? 1 : ''));
      }
      // MUX del bit 0 con compuertas
      e.texto(330, 100, 'MUX 4:1 del bit 0', { cls: 'titulo' });
      const usa = [[X.n1, X.n0], [X.n1, X.s0], [X.s1, X.n0], [X.s1, X.s0]];
      const sig1 = [(v) => 1 - v.S1, (v) => 1 - v.S1, 'S1', 'S1'];
      const sig0 = [(v) => 1 - v.S0, 'S0', (v) => 1 - v.S0, 'S0'];
      const ands = [0, 1, 2, 3].map((k) => {
        const a = e.compuerta('and', 350, yk(k), { n: 3 });
        e.cable(bit0(k), [[166, yk(k) + 10], a.e[0]]);
        e.puerto(172, yk(k) + 6, `D${k}`);
        e.union(sig1[k], usa[k][0], a.e[1][1]); e.cable(sig1[k], [[usa[k][0], a.e[1][1]], a.e[1]]);
        e.union(sig0[k], usa[k][1], a.e[2][1]); e.cable(sig0[k], [[usa[k][1], a.e[2][1]], a.e[2]]);
        return a;
      });
      const or = e.compuerta('or', 440, 205, { n: 4 });
      const xv = [424, 412, 412, 424];
      ands.forEach((a, k) => e.cable((v, sim) => (v.DIR === k ? sim.est.rom[k] & 1 : 0), [a.y, [xv[k], a.y[1]], [xv[k], or.e[k][1]], or.e[k]]));
      // Los otros tres MUX y el decodificador
      e.bloque(600, 36, 110, 240, 'BCD a 7 seg.', { sub: 'decodificador' });
      [3, 2, 1].forEach((b, i) => {
        const y = 88 + i * 44;
        e.bloque(480, y - 15, 86, 30, `MUX bit ${b}`);
        e.cable(`Y${b}`, [[566, y], [600, y]]);
        e.puerto(606, y + 3, `Y${b}`);
        e.vivo(583, y - 5, (v) => v[`Y${b}`]);
      });
      e.texto(480, 46, 'Otros tres MUX,', { cls: 'tenue' });
      e.texto(480, 60, 'mismas S1 y S0', { cls: 'tenue' });
      e.cable('Y0', [or.y, [600, or.y[1]]]);
      e.puerto(606, or.y[1] + 3, 'Y0');
      e.vivo(540, or.y[1] - 6, (v) => `Y0 = ${v.Y0}`);
      // Salidas a..g y display
      'abcdefg'.split('').forEach((l, i) => {
        const y = 70 + i * 28;
        e.cable(l, [[710, y], [770, y]]);
        e.puerto(704, y + 3, l, 'end');
        e.vivo(740, y - 5, (v) => v[l]);
      });
      const x0 = 812; const y0 = 70; const w = 76;
      e.svg.append(s('rect', { x: x0 - 16, y: y0 - 16, width: w + 32, height: 182, rx: 6, fill: '#16181b' }));
      const geo = { a: [x0 + 14, y0, w - 28, 12], g: [x0 + 14, y0 + 69, w - 28, 12], d: [x0 + 14, y0 + 138, w - 28, 12],
        f: [x0, y0 + 14, 12, 53], b: [x0 + w - 12, y0 + 14, 12, 53], e: [x0, y0 + 83, 12, 53], c: [x0 + w - 12, y0 + 83, 12, 53] };
      const segs = Object.fromEntries(Object.entries(geo).map(([l, [x, y, an, al]]) => {
        const r = s('rect', { x, y, width: an, height: al, rx: 4 });
        e.svg.append(r, s('text', { x: x + an / 2, y: y + al / 2 + 3, 'text-anchor': 'middle', style: 'font-size:8px;fill:#16181b;font-weight:600', text: l }));
        return [l, r];
      }));
      e.vivo(x0 + w / 2, y0 + 186, (v) => {
        for (const [l, r] of Object.entries(segs)) r.setAttribute('fill', v[l] ? '#ff3b30' : '#3a1512');
        return `dígito ${v.Y}`;
      });
      e.texto(770, 290, 'En el montaje real el dígito', { cls: 'tenue' });
      e.texto(770, 304, 'se dibuja en el LCD.', { cls: 'tenue' });
      e.texto(330, 404, "Y = D0·S1'·S0' + D1·S1'·S0 + D2·S1·S0' + D3·S1·S0", { cls: 'tenue' });
    },
    extra: (h, tablaSimple) => [
      h('div', { class: 'dos' }, [
        h('div', {}, [h('h3', { text: 'Tabla de verdad del MUX 4:1' }),
          tablaSimple(['S1', 'S0', 'Y', 'Término que se activa', 'ROM de fábrica'], [0, 1, 2, 3].map((k) => [k >> 1, k & 1, `D${k}`,
            `D${k}·${k & 2 ? 'S1' : "S1'"}·${k & 1 ? 'S0' : "S0'"}`, `${bin(ROM_INICIAL[k], 4)} = ${ROM_INICIAL[k]}`]))]),
        h('div', {}, [h('h3', { text: 'Decodificador BCD a 7 segmentos' }),
          tablaSimple(['Dígito', 'Y3 Y2 Y1 Y0', 'a b c d e f g'], SEG7.map((sg, v) => [v, [...bin(v, 4)].join(' '), [...sg].join(' ')]))]),
      ]),
      h('h3', { text: 'Ecuaciones del decodificador' }),
      h('p', { html: "Con A = Y3, B = Y2, C = Y1 y D = Y0, y usando como \"no importa\" las combinaciones 10 a 15 que no son BCD:" }),
      h('p', { html: "<code>a = A + C + B·D + B'·D'</code> &nbsp; <code>b = B' + C'·D' + C·D</code> &nbsp; <code>c = B + C' + D</code><br><code>d = A + B'·D' + C·D' + B·C'·D + B'·C</code> &nbsp; <code>e = B'·D' + C·D'</code><br><code>f = A + C'·D' + B·C' + B·D'</code> &nbsp; <code>g = A + B·C' + B'·C + C·D'</code>" }),
    ],
  },
  contenido,
  pruebas() {
    const filas = [0, 1, 2, 3].map((k) => {
      const y = leerROM(ROM_INICIAL, k);
      return { celdas: [`S1 S0 = ${bin(k, 2)}`, `D${k} = ROM[${k}] = ${ROM_INICIAL[k]}`, `${bin(y, 4)} = ${y}`, SEG7[y], 'Combinación de selección del enunciado'], ok: y === ROM_INICIAL[k] };
    });
    for (const v of [0, 9]) {
      const rom = [...ROM_INICIAL]; rom[1] = v;
      const y = leerROM(rom, 1);
      filas.push({ celdas: ['S1 S0 = 01', `ROM[1] reprogramada a ${v}`, `${bin(y, 4)} = ${y}`, SEG7[y], `Límite: valor ${v === 0 ? 'mínimo' : 'máximo'} de la ROM`], ok: y === v });
    }
    const ecu = SEG7.every((sg, v) => seg7Ecuaciones(v) === sg);
    filas.push({ celdas: ['Dígitos 0 a 9', 'Tabla del decodificador', 'igual a las ecuaciones', ecu ? '10 de 10' : 'difieren', 'Las ecuaciones minimizadas dan los mismos segmentos'], ok: ecu });
    return { cab: ['Selección', 'Entrada que debe pasar', 'Y3 Y2 Y1 Y0 obtenido', 'Segmentos a…g', 'Qué comprueba'], filas };
  },
});
