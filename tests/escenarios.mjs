// Guiones que se ejecutan igual en el modelo de la página y en el sketch compilado.
import { lecturaDe } from '../kit/arduino.js';

export const escenarios = [
  { nombre: 'las cuatro combinaciones de selección', pasos: [
    ['pot', 'SEL', lecturaDe(1, 4)], ['pot', 'SEL', lecturaDe(2, 4)], ['pot', 'SEL', lecturaDe(3, 4)], ['pot', 'SEL', lecturaDe(0, 4)],
    ['pot', 'SEL', 1023], ['pot', 'SEL', 0] ] },
  { nombre: 'histéresis en la frontera entre dos posiciones', pasos: [
    ['pot', 'SEL', lecturaDe(3, 4)], ['pot', 'SEL', 770], ['pot', 'SEL', 762], ['pot', 'SEL', 758], ['pot', 'SEL', 766], ['pot', 'SEL', 775], ['pot', 'SEL', 780] ] },
  { nombre: 'escritura de la ROM por el monitor serie', pasos: [
    ['enviar', '?'], ['enviar', 'R0=9'], ['pot', 'SEL', lecturaDe(2, 4)], ['enviar', 'R2=5'], ['enviar', 'r2=0'], ['enviar', 'R3=7'],
    ['pot', 'SEL', lecturaDe(3, 4)], ['enviar', '?'] ] },
  { nombre: 'comandos no válidos y reinicio con el potenciómetro girado', ini: { SEL: lecturaDe(1, 4) }, pasos: [
    ['enviar', 'R4=1'], ['enviar', 'R1=12'], ['enviar', 'hola'], ['enviar', 'R1=a'], ['enviar', 'una linea demasiado larga para el buffer'],
    ['enviar', 'R1=4'], ['reiniciar'], ['enviar', '?'], ['pot', 'SEL', lecturaDe(3, 4)] ] },
];
