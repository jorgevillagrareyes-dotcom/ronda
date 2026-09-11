// Comparación de dos PNG sin dependencias.
//
// Playwright trae `toHaveScreenshot`, pero solo dentro de su marco de pruebas. Aquí los
// recorridos son guiones propios, así que la comparación se hace a mano: se decodifica el
// PNG con `zlib` —que viene con Node— y se cuentan los píxeles distintos.
//
// Se admiten PNG de color verdadero con y sin canal alfa, sin entrelazado: Chromium usa
// uno u otro según si la página tiene transparencia. Cualquier otra cosa se rechaza en vez
// de compararse mal.
const zlib = require('node:zlib');

function leerFragmentos(buffer) {
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error('No es un PNG');
  const fragmentos = { datos: [] };
  let posicion = 8;
  while (posicion < buffer.length) {
    const largo = buffer.readUInt32BE(posicion);
    const tipo = buffer.toString('ascii', posicion + 4, posicion + 8);
    const cuerpo = buffer.subarray(posicion + 8, posicion + 8 + largo);
    if (tipo === 'IHDR') {
      fragmentos.ancho = cuerpo.readUInt32BE(0);
      fragmentos.alto = cuerpo.readUInt32BE(4);
      fragmentos.profundidad = cuerpo.readUInt8(8);
      fragmentos.tipoColor = cuerpo.readUInt8(9);
      fragmentos.entrelazado = cuerpo.readUInt8(12);
    } else if (tipo === 'IDAT') {
      fragmentos.datos.push(cuerpo);
    } else if (tipo === 'IEND') {
      break;
    }
    posicion += 12 + largo;
  }
  return fragmentos;
}

const CANALES_POR_TIPO = { 2: 3, 6: 4 };

function pintar(buffer) {
  const png = leerFragmentos(buffer);
  const canales = CANALES_POR_TIPO[png.tipoColor];
  if (png.profundidad !== 8 || !canales || png.entrelazado !== 0) {
    throw new Error(`PNG no admitido: profundidad ${png.profundidad}, color ${png.tipoColor}, entrelazado ${png.entrelazado}`);
  }
  const bytesPorFila = png.ancho * canales;
  const crudo = zlib.inflateSync(Buffer.concat(png.datos));
  const pixeles = Buffer.alloc(png.alto * bytesPorFila);
  let origen = 0;
  for (let fila = 0; fila < png.alto; fila += 1) {
    const filtro = crudo[origen];
    origen += 1;
    const inicio = fila * bytesPorFila;
    const anterior = inicio - bytesPorFila;
    for (let i = 0; i < bytesPorFila; i += 1) {
      const valor = crudo[origen + i];
      const izquierda = i >= canales ? pixeles[inicio + i - canales] : 0;
      const arriba = fila > 0 ? pixeles[anterior + i] : 0;
      const diagonal = fila > 0 && i >= canales ? pixeles[anterior + i - canales] : 0;
      let reconstruido;
      switch (filtro) {
        case 0: reconstruido = valor; break;
        case 1: reconstruido = valor + izquierda; break;
        case 2: reconstruido = valor + arriba; break;
        case 3: reconstruido = valor + ((izquierda + arriba) >> 1); break;
        case 4: {
          const p = izquierda + arriba - diagonal;
          const pa = Math.abs(p - izquierda);
          const pb = Math.abs(p - arriba);
          const pc = Math.abs(p - diagonal);
          const predicho = pa <= pb && pa <= pc ? izquierda : (pb <= pc ? arriba : diagonal);
          reconstruido = valor + predicho;
          break;
        }
        default: throw new Error(`Filtro PNG desconocido: ${filtro}`);
      }
      pixeles[inicio + i] = reconstruido & 0xff;
    }
    origen += bytesPorFila;
  }
  return { ancho: png.ancho, alto: png.alto, canales, pixeles };
}

// Un píxel cuenta como distinto si algún canal se aleja más que este margen. El
// antialiasing del texto mueve uno o dos niveles entre ejecuciones sin que nada cambie.
const MARGEN_CANAL = 12;

function comparar(esperadoBuffer, actualBuffer) {
  const esperado = pintar(esperadoBuffer);
  const actual = pintar(actualBuffer);
  if (esperado.ancho !== actual.ancho || esperado.alto !== actual.alto) {
    return { proporcion: 1, motivo: `tamaño distinto: ${esperado.ancho}×${esperado.alto} contra ${actual.ancho}×${actual.alto}` };
  }
  if (esperado.canales !== actual.canales) {
    return { proporcion: 1, motivo: 'la referencia y la captura tienen distinto formato de color' };
  }
  const paso = esperado.canales;
  let distintos = 0;
  for (let i = 0; i < esperado.pixeles.length; i += paso) {
    if (
      Math.abs(esperado.pixeles[i] - actual.pixeles[i]) > MARGEN_CANAL ||
      Math.abs(esperado.pixeles[i + 1] - actual.pixeles[i + 1]) > MARGEN_CANAL ||
      Math.abs(esperado.pixeles[i + 2] - actual.pixeles[i + 2]) > MARGEN_CANAL
    ) {
      distintos += 1;
    }
  }
  const total = esperado.ancho * esperado.alto;
  return { proporcion: distintos / total, distintos, total };
}

module.exports = { PNG: { comparar, pintar } };
