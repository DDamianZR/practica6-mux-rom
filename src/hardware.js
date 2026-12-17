// Montaje físico: de esta descripción salen el dibujo de la protoboard, la guía pin a pin,
// la tabla de pines y wokwi/diagram.json.
import { crearHW } from '../kit/hw.js';

export const hw = crearHW()
  .lcd()
  .pot('SEL', { col: 1, pin: 'A5', etiqueta: 'SEL (selección S1 S0)', corto: 'SEL', nota: 'Cuatro posiciones: 00, 01, 10 y 11' })
  .led('S1', { col: 9, pin: 'D2', color: 'amarillo', cable: 'amarillo', nota: 'Bit alto de la selección' })
  .led('S0', { col: 11, pin: 'D3', color: 'amarillo', cable: 'naranja', nota: 'Bit bajo de la selección' })
  .led('Y3', { col: 15, pin: 'D4', color: 'rojo', cable: 'verde', nota: 'Salida de los MUX, bit 3 (8)' })
  .led('Y2', { col: 17, pin: 'D5', color: 'rojo', cable: 'azul', nota: 'Salida de los MUX, bit 2 (4)' })
  .led('Y1', { col: 21, pin: 'D6', color: 'rojo', cable: 'blanco', nota: 'Salida de los MUX, bit 1 (2)' })
  .led('Y0', { col: 23, pin: 'D7', color: 'rojo', cable: 'cafe', nota: 'Salida de los MUX, bit 0 (1)' })
  .fin();
