# Práctica 6: Multiplexor 4:1 y ROM

Un multiplexor 4:1 de 4 bits de ancho selecciona uno de los cuatro dígitos guardados en una ROM simulada y lo muestra en 7 segmentos, todo en un **Arduino UNO** con pantalla **LCD 16x2**. El circuito físico son 6 LEDs, un potenciómetro y el LCD.

**Simulador en línea:** https://ddamianzr.github.io/practica6-mux-rom/

La página incluye la protoboard interactiva con el LCD, el circuito lógico (un MUX a nivel de compuertas AND/OR/NOT, la ROM, el decodificador y el display), la tabla de funcionamiento, la carta de tiempos, la guía de conexiones imprimible y el sketch. Todo sale de un solo modelo (`src/modelo.js`).

## Funcionamiento

`Y = D0·S1'·S0' + D1·S1'·S0 + D2·S1·S0' + D3·S1·S0`, una vez por cada bit de la palabra.

| S1 | S0 | Y | ROM de fábrica | Segmentos a…g |
|---|---|---|---|---|
| 0 | 0 | D0 | 0011 = 3 | 1111001 |
| 0 | 1 | D1 | 1000 = 8 | 1111111 |
| 1 | 0 | D2 | 0001 = 1 | 0110000 |
| 1 | 1 | D3 | 0110 = 6 | 1011111 |

Un MUX 4:1 entrega un solo bit y un dígito BCD son cuatro: por eso hay 4 MUX en paralelo con las mismas S1 y S0.

## Conexiones

| Pin | Va a | Nota |
|---|---|---|
| A5 | Cursor del potenciómetro SEL | cuatro posiciones: 00, 01, 10, 11 |
| 2, 3 | LEDs S1, S0 | selección; 220 Ω a GND |
| 4, 5, 6, 7 | LEDs Y3, Y2, Y1, Y0 | dato BCD que sale de los MUX; 220 Ω a GND |
| A0, A1, A2, A3, 11, 12 | LCD: RS, E, D4, D5, D6, D7 | `LiquidCrystal lcd(A0, A1, A2, A3, 11, 12)`; RW a GND, V0 al potenciómetro de contraste |

La guía hoyo por hoyo está en la sección **Armado** de la página (botón *Imprimir guía*).

## Archivos

- `arduino/mux_rom/mux_rom.ino`: sketch (librería `LiquidCrystal`, incluida en el Arduino IDE). Monitor Serie a 9600 baudios: `R2=5` escribe un 5 en la dirección 2 de la ROM y `?` la imprime.
- `wokwi/diagram.json`: el mismo hardware para [Wokwi](https://wokwi.com/projects/new/arduino-uno).
- `src/`: modelo, hardware y contenido de la página. `kit/`: componentes comunes a las 10 prácticas (copia de [practicas-dsd](https://github.com/DDamianZR/practicas-dsd)).
- `tests/`: `npm test` (Node 20 o superior, sin dependencias).

## Pruebas

`npm test` verifica la tabla de verdad del MUX en sus 64 combinaciones, las cuatro selecciones contra la ROM, que la tabla del decodificador coincida con sus ecuaciones minimizadas, la histéresis del potenciómetro, que el cableado dibujado sea eléctricamente correcto y que el sketch, compilado con g++ contra un Arduino simulado, produzca los mismos LEDs, la misma pantalla (incluidos los caracteres propios) y el mismo Monitor Serie que el modelo de la página (se omite si no hay g++).

Para verlo en local: `npx serve .` o `python -m http.server` y abrir la dirección que indique (los módulos ES no cargan con `file://`).

Las otras prácticas: https://ddamianzr.github.io/practicas-dsd/
