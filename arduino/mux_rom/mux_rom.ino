/*
  Práctica 6: multiplexor 4:1 y ROM, con el dígito en 7 segmentos sobre un LCD 16x2 (Arduino UNO)

  - ROM simulada: 4 palabras de 4 bits (un dígito BCD, 0 a 9, en cada dirección).
  - Selección S1 S0: la da el potenciómetro SEL (cuatro posiciones).
  - MUX: un MUX 4:1 entrega un solo bit, así que se usan 4 en paralelo (uno por bit).
        Y = D0·S1'·S0' + D1·S1'·S0 + D2·S1·S0' + D3·S1·S0
  - Decodificador BCD a 7 segmentos: tabla SEG7[]. El dígito se dibuja en el LCD con
    cuatro caracteres propios (2 x 2 celdas), encendiendo los segmentos a..g.

  Equivalente en hardware: una ROM/EEPROM (o 4 DIP switches de 4 bits), dos 74LS153
  (doble MUX 4:1) y un 74LS47/74LS48 con un display de 7 segmentos.

  Conexiones:
    A5       potenciómetro SEL (selección)
    D2, D3   LEDs S1 y S0             D4..D7   LEDs Y3, Y2, Y1, Y0 (dato BCD)
    LCD 16x2 de 16 pines: RS=A0, E=A1, D4=A2, D5=A3, D6=D11, D7=D12, RW a GND,
             contraste (V0) al cursor de un potenciómetro de 10 k
    Cada LED lleva su resistencia de 220 ohms a GND.

  Monitor serie a 9600 baudios:
    R2=5   escribe el valor 5 en la dirección 2 de la ROM (direcciones 0 a 3, valores 0 a 9)
    ?      imprime el contenido de la ROM
*/
#include <LiquidCrystal.h>

LiquidCrystal lcd(A0, A1, A2, A3, 11, 12);   // RS, E, D4, D5, D6, D7

const uint8_t PIN_SEL = A5;
const uint8_t PIN_S1 = 2, PIN_S0 = 3;
const uint8_t PIN_Y[4] = {7, 6, 5, 4};        // Y0, Y1, Y2, Y3
const int HISTERESIS = 6;

uint8_t rom[4] = {3, 8, 1, 6};                // la "ROM": 4 dígitos BCD
uint8_t sel = 0;                              // dirección seleccionada (S1 S0)
unsigned int eventos = 0;

// Segmentos a..g de cada dígito (bit 6 = a ... bit 0 = g).
const uint8_t SEG7[10] = {0b1111110, 0b0110000, 0b1101101, 0b1111001, 0b0110011,
                          0b1011011, 0b1011111, 0b1110000, 0b1111111, 0b1111011};

char linea[16];                               // comando recibido por Serial
uint8_t nLinea = 0;
bool lineaLarga = false;

// Posición del potenciómetro dividido en n valores, con histéresis para que el dato
// no brinque cuando el cursor queda justo entre dos posiciones.
uint8_t nivelPot(uint8_t actual, int lectura, uint8_t n) {
  uint8_t nuevo = (long)lectura * n / 1024;
  if (nuevo == actual) return actual;
  long centro2 = (2L * actual + 1) * 1024 / n;      // doble del centro de la posición actual
  long dist2 = 2L * lectura - centro2;
  if (dist2 < 0) dist2 = -dist2;
  return dist2 > 1024 / n + 2 * HISTERESIS ? nuevo : actual;
}

// MUX 4:1 de un bit, con compuertas AND, OR y NOT.
bool mux4(bool d0, bool d1, bool d2, bool d3, bool s1, bool s0) {
  return (d0 && !s1 && !s0) || (d1 && !s1 && s0) || (d2 && s1 && !s0) || (d3 && s1 && s0);
}

// Cuatro MUX en paralelo: el bit b de Y sale del bit b de cada palabra de la ROM.
uint8_t leerROM() {
  bool s1 = sel & 2, s0 = sel & 1;
  uint8_t y = 0;
  for (uint8_t b = 0; b < 4; b++) {
    if (mux4(bitRead(rom[0], b), bitRead(rom[1], b), bitRead(rom[2], b), bitRead(rom[3], b), s1, s0)) y |= (1 << b);
  }
  return y;
}

void imprimirBits(Print &p, uint8_t v, uint8_t n) {
  for (int8_t i = n - 1; i >= 0; i--) p.print(bitRead(v, i));
}

// Dibuja el dígito de 7 segmentos con cuatro caracteres propios del LCD.
void definirDigito(uint8_t seg) {
  bool a = seg & 0x40, b = seg & 0x20, c = seg & 0x10, d = seg & 0x08, e = seg & 0x04, f = seg & 0x02, g = seg & 0x01;
  uint8_t ul[8], ur[8], ll[8], lr[8];
  for (uint8_t r = 0; r < 8; r++) {
    ul[r] = (a && r < 2 ? 31 : 0) | (f ? 24 : 0) | (g && r >= 6 ? 31 : 0);   // arriba izquierda
    ur[r] = (a && r < 2 ? 31 : 0) | (b ? 3 : 0) | (g && r >= 6 ? 31 : 0);    // arriba derecha
    ll[r] = (e ? 24 : 0) | (d && r >= 6 ? 31 : 0);                           // abajo izquierda
    lr[r] = (c ? 3 : 0) | (d && r >= 6 ? 31 : 0);                            // abajo derecha
  }
  lcd.createChar(1, ul); lcd.createChar(2, ur); lcd.createChar(3, ll); lcd.createChar(4, lr);
}

// Actualiza LEDs y pantalla. Se llama solo cuando cambia la selección o la ROM.
void mostrar() {
  uint8_t y = leerROM();
  digitalWrite(PIN_S1, (sel & 2) ? HIGH : LOW);
  digitalWrite(PIN_S0, (sel & 1) ? HIGH : LOW);
  for (uint8_t b = 0; b < 4; b++) digitalWrite(PIN_Y[b], bitRead(y, b) ? HIGH : LOW);

  definirDigito(SEG7[y]);
  lcd.setCursor(0, 0);                      // después de createChar hay que reubicar el cursor
  lcd.print(F("S=")); imprimirBits(lcd, sel, 2);
  lcd.print(F(" ROM[")); lcd.print(sel); lcd.print(F("]=")); lcd.print(y);
  lcd.print(' ');
  lcd.write((uint8_t)1); lcd.write((uint8_t)2);
  lcd.setCursor(0, 1);
  lcd.print(F("Y=")); imprimirBits(lcd, y, 4);
  lcd.print(F(" (BCD)  "));
  lcd.write((uint8_t)3); lcd.write((uint8_t)4);
}

void imprimirROM() {
  Serial.print(F("ROM:"));
  for (uint8_t i = 0; i < 4; i++) { Serial.print(F(" [")); Serial.print(i); Serial.print(F("]=")); Serial.print(rom[i]); }
  Serial.println();
}

void imprimirEstado() {
  uint8_t y = leerROM();
  Serial.print(F("n=")); Serial.print(eventos);
  Serial.print(F(" S1S0=")); imprimirBits(Serial, sel, 2);
  Serial.print(F(" ROM[")); Serial.print(sel); Serial.print(F("]=")); Serial.print(y);
  Serial.print(F(" Y=")); imprimirBits(Serial, y, 4);
  Serial.print(F(" seg=")); imprimirBits(Serial, SEG7[y], 7);
  Serial.println();
}

void procesarLinea() {
  if (!lineaLarga && nLinea == 1 && linea[0] == '?') { imprimirROM(); return; }
  if (!lineaLarga && nLinea == 4 && (linea[0] == 'R' || linea[0] == 'r') && linea[1] >= '0' && linea[1] <= '3'
      && linea[2] == '=' && linea[3] >= '0' && linea[3] <= '9') {
    rom[linea[1] - '0'] = linea[3] - '0';
    eventos++;
    Serial.print(F("ROM[")); Serial.print(linea[1]); Serial.print(F("] <- ")); Serial.println(linea[3]);
    mostrar();
    imprimirEstado();
    return;
  }
  Serial.println(F("Comando no valido. Usa R<dir>=<valor> (ej. R2=5) o ?"));
}

void setup() {
  pinMode(PIN_S1, OUTPUT);
  pinMode(PIN_S0, OUTPUT);
  for (uint8_t b = 0; b < 4; b++) pinMode(PIN_Y[b], OUTPUT);
  lcd.begin(16, 2);
  Serial.begin(9600);
  sel = (long)analogRead(PIN_SEL) * 4 / 1024;
  Serial.println(F("Practica 6: MUX 4:1 y ROM"));
  Serial.println(F("SEL=A5 elige la direccion. Envia R<dir>=<valor> (ej. R2=5) o ?"));
  imprimirROM();
  mostrar();
  imprimirEstado();
}

void loop() {
  uint8_t s = nivelPot(sel, analogRead(PIN_SEL), 4);
  if (s != sel) { sel = s; eventos++; mostrar(); imprimirEstado(); }

  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\r') continue;
    if (c == '\n') {
      if (nLinea > 0 || lineaLarga) procesarLinea();
      nLinea = 0; lineaLarga = false;
    } else if (nLinea < 15) linea[nLinea++] = c;
    else lineaLarga = true;
  }
}
