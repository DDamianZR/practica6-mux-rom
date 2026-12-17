// Texto de la práctica: objetivo, marco teórico, resultados y cierre.
export const contenido = {
  objetivo: `<p>Diseñar un multiplexor 4:1 que seleccione uno de los cuatro valores guardados en una ROM simulada y lo muestre como dígito decimal en un display de 7 segmentos, verificando las cuatro combinaciones de las líneas de selección S1 y S0.</p>`,
  teoria: [
    { t: 'El multiplexor 4:1', html: `<p>Un multiplexor es un selector de datos: tiene varias entradas, una salida y unas líneas de selección que deciden cuál entrada pasa a la salida. El de 4 a 1 tiene entradas D0 a D3 y dos líneas de selección, porque 2² = 4:</p>
<p><code>Y = D0·S1'·S0' + D1·S1'·S0 + D2·S1·S0' + D3·S1·S0</code></p>
<p>Cada término es una compuerta AND que solo se abre con su combinación de S1 S0; como las cuatro combinaciones son excluyentes, a la OR final llega una sola entrada a la vez. Hacen falta 2 NOT, 4 AND de tres entradas y 1 OR de cuatro.</p>` },
    { t: 'Por qué cuatro MUX y no uno', html: `<p>Un MUX 4:1 entrega <b>un bit</b>, y un dígito BCD tiene cuatro. Para seleccionar una palabra completa se ponen cuatro MUX 4:1 en paralelo, uno por bit, compartiendo S1 y S0: el MUX del bit 0 recibe el bit 0 de las cuatro palabras, el del bit 1 los bits 1, y así. El conjunto equivale a un MUX 4:1 de 4 bits de ancho.</p>` },
    { t: 'La ROM', html: `<p>Una memoria de solo lectura guarda una palabra en cada dirección y la entrega cuando se le pide. Aquí tiene 4 direcciones (00 a 11) y palabras de 4 bits con un dígito BCD cada una. Vista desde fuera, "ROM + MUX" es una tabla de consulta: la dirección S1 S0 entra y el dato sale. Por dentro, toda ROM es justamente un decodificador de direcciones más un selector.</p>` },
    { t: 'Del BCD a los 7 segmentos', html: `<p>El display tiene siete LEDs en forma de barra, llamados a, b, c, d, e, f y g. Un decodificador BCD a 7 segmentos es un circuito combinacional de 4 entradas y 7 salidas que enciende los segmentos de cada dígito; por ejemplo, el 1 enciende solo b y c, y el 8 enciende los siete. Sus ecuaciones se obtienen con mapas de Karnaugh y están junto al circuito lógico.</p>` },
    { t: 'Cómo lo hace el Arduino UNO', html: `<p>La ROM es el arreglo <code>rom[4]</code>. La función <code>mux4()</code> calcula la ecuación del multiplexor con operadores lógicos, y <code>leerROM()</code> la llama cuatro veces, una por bit. El decodificador es la tabla <code>SEG7[10]</code>. Como el material es una pantalla LCD y no un display de 7 segmentos, el dígito se dibuja en el LCD con cuatro caracteres propios que forman las siete barras; los segmentos que se encienden son exactamente los que da el decodificador.</p>` },
  ],
  equivalente: [
    ['28C16 o DIP switches', 'ROM: 4 palabras de 4 bits', 'El arreglo <code>rom[4]</code>'],
    ['2 × 74LS153', 'Doble multiplexor 4:1 (dos chips dan los cuatro MUX)', 'Las funciones <code>mux4()</code> y <code>leerROM()</code>'],
    ['74LS04, 74LS11, 74LS32', 'NOT, AND de 3 entradas y OR', 'El MUX armado con compuertas discretas'],
    ['74LS47 o 74LS48 con display', 'Decodificador BCD a 7 segmentos', 'La tabla <code>SEG7[]</code> y los caracteres propios del LCD'],
  ],
  resultados: `<p>Lo que pide el enunciado y dónde queda:</p>
<ol>
<li><b>Tabla de verdad y circuito lógico con AND, OR y NOT, etiquetado.</b> Sección "Circuito lógico": el MUX del bit 0 a nivel de compuertas, con los cables coloreados según su nivel, y la tabla de verdad debajo.</li>
<li><b>Elegir 4 valores (0–9) y simular la ROM.</b> Valores de fábrica: 3, 8, 1 y 6 en las direcciones 00, 01, 10 y 11. Se cambian sin recompilar con <code>R&lt;dir&gt;=&lt;valor&gt;</code> en el Monitor Serie.</li>
<li><b>Diseñar la lógica de la salida del MUX al display.</b> Decodificador BCD a 7 segmentos: tabla, ecuaciones y dibujo del dígito.</li>
<li><b>Simular todo, verificar cada combinación de selección y depurar.</b> La demostración "Verificar las 4 combinaciones" recorre 00, 01, 10 y 11; la tabla de funcionamiento y la tabla de pruebas de abajo registran el resultado.</li>
</ol>
<p><b>Cómo se cumplen los requisitos:</b> la salida Y siempre es la entrada que indica S1 S0 (tabla de verdad del enunciado), la ROM entrega su valor de 4 bits y el display muestra el dígito correspondiente. <b>Archivos de simulación:</b> esta página, el sketch <code>mux_rom.ino</code> y <code>wokwi/diagram.json</code>.</p>`,
  decisiones: [
    'El enunciado habla de un MUX 4:1, que entrega 1 bit, pero un dígito BCD son 4 bits. Se usan <b>4 MUX 4:1 en paralelo</b> (o, lo que es lo mismo, uno de 4 bits de ancho) con S1 y S0 comunes.',
    'El material disponible es una pantalla LCD 16x2, no un display de 7 segmentos. El dígito se dibuja en el LCD con caracteres propios que reproducen los segmentos a…g; la lógica del decodificador es la misma que con un display real.',
    'La selección S1 S0 se da con un potenciómetro dividido en cuatro posiciones, con histéresis para que no brinque en las fronteras. Dos LEDs amarillos muestran S1 y S0 y cuatro rojos el dato Y3…Y0.',
    'La ROM es de "solo lectura" para el circuito, pero se puede reprogramar por el Monitor Serie para probar los diez dígitos; al reiniciar la placa vuelve a los valores de fábrica.',
    'No hay reloj: es lógica combinacional. En la tabla y en la carta de tiempos cada evento es un cambio de selección o una escritura en la ROM.',
  ],
  problemas: [
    { p: 'Con un solo MUX 4:1 solo se podía mostrar un bit, no un dígito.', s: 'Cuatro MUX en paralelo, uno por bit de la palabra, con las mismas líneas de selección.' },
    { p: 'No había display de 7 segmentos entre el material.', s: 'Se dibujan los 7 segmentos en el LCD con cuatro caracteres propios (<code>createChar</code>), redefinidos cada vez que cambia el dígito.' },
    { p: 'Después de <code>createChar()</code> el texto dejaba de escribirse en su lugar.', s: '<code>createChar</code> mueve el puntero interno del LCD a la memoria de caracteres; hay que llamar a <code>setCursor()</code> antes de volver a imprimir.' },
    { p: 'Con el potenciómetro justo entre dos posiciones la selección oscilaba.', s: 'Histéresis: la posición solo cambia cuando la lectura se aleja lo suficiente del centro de la posición actual.' },
    { p: 'La pantalla parpadeaba al reescribirla en cada vuelta de <code>loop()</code>.', s: 'Se actualiza solo cuando cambia la selección o el contenido de la ROM.' },
  ],
  conclusiones: `<p>El multiplexor es la pieza que convierte una dirección en un dato: con S1 S0 se elige cuál de las cuatro palabras de la ROM llega a la salida, y las cuatro combinaciones entregaron el valor esperado. Para manejar palabras y no bits sueltos basta repetir el mismo MUX en paralelo, compartiendo la selección.</p>
<p>La cadena ROM → MUX → decodificador → display es una tabla de consulta completa, la misma estructura que usa una memoria real por dentro. Implementarla en el Arduino con la ecuación del MUX, y no con un simple índice de arreglo, permite comprobar que la lógica de compuertas y el comportamiento observado son lo mismo.</p>`,
};
