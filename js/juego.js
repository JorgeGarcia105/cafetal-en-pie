'use strict';
/* Cafetal en Pie — Capa 1 · Vertical Slice (v1.2: planta viva y causas visibles)
   Hojas que se manchan, amarillean y caen según la plaga; racimos con síntomas propios; desglose de pérdidas por causa.
   (v1.1)
   F1 matas como plataformas · F2 diagnóstico por síntomas · F3 plagas con consecuencia (versión ligera)
   F4 carga y costal limitado · F5 maduración local y sobremaduración · F10 bitácora + consejos del abuelo
   F11 calidad de taza (cerezas buenas entregadas / cerezas de la vereda) · tolva de campo (depósitos parciales) */

const canvas = document.getElementById('juego');
const ctx = canvas.getContext('2d');
const bitacoraEl = document.getElementById('superposicion-bitacora');

const ANCHO = 960;
const ALTO = 540;
let ANCHO_NIVEL = 2600;
const SUELO_Y = 470;
const GRAVEDAD = 2300;
const VEL_BASE = 270;
const SALTO_BASE = 770;
let TOLVA_X = 2430;
const CAPACIDAD_COSTAL = 10;   // granos máximos en el costal
const ZONA_ACTIVA = 480;       // cerezas y plagas «despiertan» cuando el jugador está a menos de esta distancia (px)
const RADIO_TOLVA_CAMPO = 120;
const RADIO_RECOGER = 46;      // radio de recogida de cerezas (px): alcanza saltando desde la mata/plataforma
let TOLVAS = [
  { id: 'campo', x: 1340, final: false },
  { id: 'acopio', x: TOLVA_X, final: true },
];

const herramientas = {
  1: { nombre: 'Fungicida foliar', plaguicida: 'Roya', uso: 'manejo de la Roya (pústulas anaranjadas en las hojas)' },
  2: { nombre: 'Trampa con alcohol', plaguicida: 'Broca', uso: 'captura de Broca (perfora la cereza para poner sus huevos)' },
  3: { nombre: 'Poda sanitaria', plaguicida: 'Gota', uso: 'manejo de Gota u ojo de gallo (con poda y ventilación)' },
};

let plagasPlantilla = [
  { id: 'broca', clave: 'broca', nombre: 'Broca del café', latina: 'Hypothenemus hampei', tipo: 'Broca', herramienta: 2, x: 720, y: SUELO_Y - 28, color: '#d7a86e', intervalo: 9,
    sintoma: 'Escarabajo negro pequeño sobre la cereza y una perforación en su corona.', sintomaCorto: 'escarabajo y perforación en la cereza',
    dato: 'La broca entra por la corona de la cereza; revisar y recoger a tiempo ayuda a controlarla.' },
  { id: 'roya', clave: 'roya', nombre: 'Roya del café', latina: 'Hemileia vastatrix', tipo: 'Roya', herramienta: 1, x: 1440, y: SUELO_Y - 28, color: '#e8b13c', intervalo: 11,
    sintoma: 'Manchas amarillas y polvillo anaranjado en el envés de la hoja.', sintomaCorto: 'polvillo anaranjado en la hoja',
    dato: 'La roya se reconoce por el polvillo anaranjado; revisar el envés de las hojas permite actuar a tiempo.' },
  { id: 'gota', clave: 'gota', nombre: 'Gota o ojo de gallo', latina: 'Mycena citricolor', tipo: 'Gota', herramienta: 3, x: 2060, y: SUELO_Y - 28, color: '#c99df0', intervalo: 13,
    sintoma: 'Manchas circulares con el centro pálido, como un ojo de gallo, y hojas que caen.', sintomaCorto: 'mancha circular de centro pálido',
    dato: 'Con el sombrío regulado y buena ventilación, la gotera pierde fuerza.' },
  { id: 'brocaReina', clave: 'broca', nombre: 'Broca reina del beneficiadero', latina: 'Hypothenemus hampei', tipo: 'Broca', herramienta: 2, x: 2250, y: SUELO_Y - 28, color: '#d7a86e', intervalo: 5, jefe: true, escala: 1.7,
    sintoma: 'Escarabajo negro pequeño sobre la cereza y una perforación en su corona.', sintomaCorto: 'escarabajo y perforación en la cereza',
    dato: 'La broca entra por la corona de la cereza; revisar y recoger a tiempo ayuda a controlarla.' },
];

let arbustosCereza = [
  { bx: 300, cy: SUELO_Y - 44, n: 3, alto: false },
  { bx: 560, cy: 275, n: 3, alto: true },
  { bx: 900, cy: SUELO_Y - 44, n: 3, alto: false },
  { bx: 1180, cy: 275, n: 2, alto: true },
  { bx: 1560, cy: SUELO_Y - 44, n: 3, alto: false },
  { bx: 1830, cy: 275, n: 3, alto: true },
  { bx: 2210, cy: SUELO_Y - 44, n: 3, alto: false },
];

let plataformas = [
  { x: 480, y: 392, w: 150, h: 16 },
  { x: 1130, y: 372, w: 150, h: 16 },
  { x: 1710, y: 380, w: 150, h: 16 },
];

// ---------- veredas (niveles): GDD §3.3.8 y Tabla 13 ----------
const NIVELES = [
  {
    id: 0, corto: 'V1 · La Broca', nombre: 'Vereda 1 «La Broca»', ancho: 2600, camionX: 2430, tolvaX: 1340,
    semillas: 2, multMaduracion: 1, multPasada: 1, lluvia: 0, solY: 218, crisisDur: 45,
    cielo: ['#2f5b88', '#5f93b8', '#c9a865', '#f0b45e', '#f6cf8e'],
    arbustos: arbustosCereza, plataformas: plataformas, plagas: plagasPlantilla,
  },
  {
    id: 1, corto: 'V2 · Emergencia', nombre: 'Vereda 2 «La Emergencia»', ancho: 3200, camionX: 2920, tolvaX: 1600,
    semillas: 3, multMaduracion: 0.9, multPasada: 0.75, lluvia: 1, solY: 205, crisisDur: 60, tarabita: { x1: 2050, x2: 2350, y: 330 },
    cielo: ['#46586e', '#6d879e', '#93a7a4', '#b8b49a', '#cfc39e'],
    arbustos: [
      { bx: 300, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 620, cy: 275, n: 3, alto: true },
      { bx: 980, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 1320, cy: 275, n: 2, alto: true },
      { bx: 1640, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 1980, cy: 275, n: 3, alto: true },
      { bx: 2320, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 2640, cy: 275, n: 2, alto: true },
      { bx: 2780, cy: SUELO_Y - 44, n: 2, alto: false },
    ],
    plataformas: [
      { x: 480, y: 392, w: 150, h: 16 }, { x: 1130, y: 372, w: 150, h: 16 },
      { x: 1750, y: 360, w: 150, h: 16 }, { x: 2400, y: 392, w: 150, h: 16 },
    ],
    plagas: [
      { ...plagasPlantilla[1], id: 'roya', x: 720, intervalo: 11 },
      { ...plagasPlantilla[0], id: 'broca', x: 1200, intervalo: 9 },
      { ...plagasPlantilla[2], id: 'gota', x: 1760, intervalo: 13 },
      { ...plagasPlantilla[1], id: 'roya2', x: 2280, intervalo: 10 },
      { ...plagasPlantilla[0], id: 'brocaReina', nombre: 'Broca reina del beneficiadero', x: 2720, intervalo: 5, jefe: true, escala: 1.7 },
    ],
  },
  {
    id: 2, corto: 'V3 · Crisis', nombre: 'Vereda 3 «La Crisis»', ancho: 3800, camionX: 3500, tolvaX: 1900,
    semillas: 3, multMaduracion: 0.85, multPasada: 0.65, lluvia: 0.35, solY: 295, crisisDur: 60, tarabita: { x1: 2580, x2: 2980, y: 330 },
    cielo: ['#3d2f5e', '#7a4470', '#c96a4a', '#ee9a52', '#f7c873'],
    arbustos: [
      { bx: 300, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 600, cy: 275, n: 3, alto: true },
      { bx: 920, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 1240, cy: 275, n: 2, alto: true },
      { bx: 1560, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 1880, cy: 275, n: 3, alto: true },
      { bx: 2200, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 2520, cy: 275, n: 2, alto: true },
      { bx: 2840, cy: SUELO_Y - 44, n: 3, alto: false }, { bx: 3160, cy: 275, n: 3, alto: true },
      { bx: 3440, cy: SUELO_Y - 44, n: 2, alto: false },
    ],
    plataformas: [
      { x: 480, y: 392, w: 150, h: 16 }, { x: 1130, y: 372, w: 150, h: 16 },
      { x: 1750, y: 350, w: 150, h: 16 }, { x: 2400, y: 392, w: 150, h: 16 },
      { x: 3050, y: 360, w: 150, h: 16 },
    ],
    plagas: [
      { ...plagasPlantilla[0], id: 'broca', x: 720, intervalo: 9 },
      { ...plagasPlantilla[1], id: 'roya', x: 1240, intervalo: 11 },
      { ...plagasPlantilla[2], id: 'gota', x: 1760, intervalo: 12 },
      { ...plagasPlantilla[0], id: 'broca2', x: 2280, intervalo: 8 },
      { ...plagasPlantilla[1], id: 'roya2', x: 2800, intervalo: 10 },
      { ...plagasPlantilla[2], id: 'gota2', x: 3200, intervalo: 12 },
      { ...plagasPlantilla[1], id: 'royaReina', nombre: 'Roya reina de la vereda', x: 3480, intervalo: 5, jefe: true, escala: 1.7 },
    ],
  },
];
let nivelIdx = 0;
let nivelActual = NIVELES[0];
let bannerNivelT = 0;
let ultimoEstadoUi = '';

// ---------- crisis de jefes, tarabita, finca (F9) y cooperativo (F8) ----------
let crisis = { activa: false, t: 0, dur: 0, jefe: null };
let capacidadNivel = CAPACIDAD_COSTAL;
let velBaseNivel = VEL_BASE;
let tarabita = null;
let coop = false;
let jugador2 = null;
let finca = null;
function cargarFinca() {
  try { finca = JSON.parse(localStorage.getItem('cafetal_finca_v1') || 'null'); } catch (e) { finca = null; }
  if (!finca || typeof finca !== 'object') finca = { puntos: 0, mejoras: { semilla: 0, costal: 0, velocidad: 0 } };
  finca.mejoras = finca.mejoras || { semilla: 0, costal: 0, velocidad: 0 };
  if (typeof finca.puntos !== 'number') finca.puntos = 0;
  return finca;
}
function guardarFinca() {
  try { localStorage.setItem('cafetal_finca_v1', JSON.stringify(finca)); } catch (e) { /* sin storage */ }
}
function costoMejora(k) {
  const base = { semilla: 20, costal: 30, velocidad: 25 }[k] || 20;
  return base + ((finca && finca.mejoras[k]) || 0) * 15;
}
function activarCoop() {
  if (!jugador2) jugador2 = { ...jugador };
  jugador2.p2 = true;
  jugador2.x = Math.max(30, jugador.x - 60);
  jugador2.y = SUELO_Y - jugador2.h;
  jugador2.vx = 0; jugador2.vy = 0; jugador2.dir = -1;
  jugador2.onGround = true; jugador2.sombraY = SUELO_Y; jugador2.escalaY = 1;
  resetMensaje('Cooperativo local: P2 usa WASD y G/H/4·5·6.', 4);
}
cargarFinca();

function progresoNiveles() {
  try { return JSON.parse(localStorage.getItem('cafetal_progreso_v1') || '{}'); } catch (e) { return {}; }
}
function guardarProgresoNiveles(p) {
  try { localStorage.setItem('cafetal_progreso_v1', JSON.stringify(p)); } catch (e) { /* sin storage */ }
}
function nivelDesbloqueado(i) {
  if (i === 0) return true;
  const p = progresoNiveles();
  if (!p.mejor) return false;
  if (i === 1) return (p.mejor[0] || 0) >= 70;
  if (i === 2) return (p.mejor[1] || 0) >= 80 && !!(p.bitacora && p.bitacora[1]);
  return false;
}
function cargarNivel(idx) {
  nivelIdx = idx;
  nivelActual = NIVELES[idx];
  ANCHO_NIVEL = nivelActual.ancho;
  TOLVA_X = nivelActual.camionX;
  TOLVAS = [
    { id: 'campo', x: nivelActual.tolvaX, final: false },
    { id: 'acopio', x: TOLVA_X, final: true },
  ];
  plagasPlantilla = nivelActual.plagas;
  arbustosCereza = nivelActual.arbustos;
  plataformas = nivelActual.plataformas;
  crisis = { activa: false, t: 0, dur: 0, jefe: null };
  const f = cargarFinca();
  capacidadNivel = CAPACIDAD_COSTAL + 2 * (f.mejoras.costal || 0);
  velBaseNivel = VEL_BASE * (1 + 0.08 * (f.mejoras.velocidad || 0));
  tarabita = nivelActual.tarabita ? { ...nivelActual.tarabita, w: 44, h: 12, x: nivelActual.tarabita.x1, dir: 1, dx: 0 } : null;
}

let semillaProgreso = 0;
let estado = 'titulo';
let pausaBitacora = false;
let camX = 0;
let tiempo = 0;

const jugador = {
  x: 90, y: SUELO_Y - 50, vx: 0, vy: 0, w: 32, h: 50, dir: 1, onGround: true, sombraY: SUELO_Y, escalaY: 1,
};

const inv = {
  carga: 0, buenasEnCarga: 0,          // granos en el costal y cuántos son «buenos» (rojos sin daño)
  recogidas: 0, buenasRecogidas: 0,
  semillas: 2, semillasGanadas: 0,
  buenasEntregadas: 0, entregadasTotal: 0,
  plagasTratadas: 0, calidadFinal: 0, derrota: false, desglose: {},
};

let plagas = [];
let cerezas = [];
let matas = [];
let particulas = [];
let confeti = [];
let nubes = [];
let aves = [];
let hierbas = [];
let flores = [];
let piedras = [];
let mensaje = { texto: '', t: 0 };
let colaMensajes = [];
let avisoLlenoT = 0;
let pistas = {};

// Pistas del abuelo (Tabla 4 del GDD): evento -> texto; máx. 15 palabras, sin dosis ni productos
const PISTAS_ABUELO = {
  P01: 'Antes de curar hay que mirar bien: acérquese y revise la hoja o la cereza.',
  P02: 'No todo remedio sirve para todo mal. Fíjese en lo que encontró.',
  P03: 'Repase la bitácora: ahí anoté cómo se reconoce cada plaga.',
  P04: 'Lo que está alto se alcanza sembrando. Pruebe con S.',
  P05: 'El café pesa. Mire cuánto lleva antes de seguir.',
  P06: 'Cereza verde, café sin gracia: espere a que se ponga roja.',
  P07: 'Va muy cargado; el camión lo espera.',
  P08: 'Eso es: ya sabe qué es. Anótelo en la bitácora.',
  P09: 'Se puede cosechar mejor. Intente otra vez, que el cafetal paga la paciencia.',
  P10: 'Así se hace. Su abuelo estaría orgulloso.',
  P11: 'Costal lleno: vacíelo en la tolva y siga cosechando.',
  P12: 'Cereza pasada se arruga y pierde valor: coseche a tiempo.',
  P13: 'La plaga sin tratar daña la cereza: no la deje avanzar.',
  P14: 'Los síntomas hablan: compárelos con la guía de la bitácora y elija bien.',
};
let pistasAbuelo = [];      // códigos desbloqueados en esta partida (se listan en la bitácora)
let erroresHerramienta = 0; // errores totales con herramienta (P02: hasta 3 veces)
let erroresSeguidos = {};   // errores seguidos por plaga (P03)
let textosFlotantes = [];
let hojasCaidas = [];

// Colores de cada causa de pérdida (leyenda de la bitácora y de la pantalla final)
const CAUSAS = [
  { id: 'buenas', nombre: 'Buenas entregadas', color: '#8ee08a' },
  { id: 'broca', nombre: 'Broca', color: '#d7a86e' },
  { id: 'roya', nombre: 'Roya', color: '#e8b13c' },
  { id: 'gota', nombre: 'Gota', color: '#c99df0' },
  { id: 'pasada', nombre: 'Pasadas', color: '#b0705a' },
  { id: 'inmadura', nombre: 'Verdes recogidas', color: '#7fb06a' },
  { id: 'dejada', nombre: 'Dejadas', color: '#8a8f84' },
];
let fade = 0;
let polvoTimer = 0;

function aleatorio(semillaRef) { return () => { semillaRef.s = (semillaRef.s * 16807) % 2147483647; return (semillaRef.s - 1) / 2147483646; }; }

function mezcla(a, b, t) {
  t = Math.max(0, Math.min(1, t));
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

// Causa por la que una cereza se pierde (o 'buenas'). En juego, las que siguen sanas en la mata no cuentan como perdidas.
function causaDe(c, final) {
  if (c.recogida) {
    if (c.buena) return 'buenas';
    return c.afectada ? c.plaga : (c.estado === 3 ? 'pasada' : 'inmadura');
  }
  if (c.afectada) return c.plaga;
  if (c.estado === 3) return 'pasada';
  return final ? 'dejada' : null;
}
function desglose(final) {
  const d = {}; for (const k of CAUSAS) d[k.id] = 0;
  for (const c of cerezas) { const k = causaDe(c, final); if (k) d[k]++; }
  return d;
}
function nombreDanio(c) { return c.plaga === 'broca' ? 'brocada' : (c.plaga === 'roya' ? 'fruto seco' : 'ojo de gallo'); }

// ---- hojas de cada planta ----
function crearHojas(b, cs) {
  const r = aleatorio({ s: 4001 + Math.floor(b.bx) });
  const puntos = cs.map(c => ({ x: c.x, y: c.y - 12 }));
  for (const [dx, dy] of [[-46, 8], [46, 8], [-26, -20], [26, -22], [0, -30]]) puntos.push({ x: b.bx + dx, y: b.cy + dy });
  const hojas = [];
  for (let i = 0; i < 44; i++) {
    const p = puntos[Math.floor(r() * puntos.length)];
    const ang0 = r() * Math.PI * 2, d = 7 + r() * 22;
    const x = p.x + Math.cos(ang0) * d, y = p.y + Math.sin(ang0) * d * 0.8;
    hojas.push({ x, y, ang: ang0 + (r() - 0.5) * 1.1, tam: 14 + r() * 8, ton: r(), fase: r() * 6.28, inf: 0, tipo: null, tasa: 0.02 + r() * 0.04, caida: false });
  }
  hojas.sort((a, c) => a.y - c.y);
  return hojas;
}

function crearCerezas() {
  cerezas = [];
  let id = 0;
  for (const b of arbustosCereza) {
    for (let i = 0; i < b.n; i++) {
      const dx = (i - (b.n - 1) / 2) * 26;
      const dur = 5200 + Math.random() * 5200;
      cerezas.push({
        id: id++, x: b.bx + dx, y: b.cy - (i % 2) * 16,
        estado: Math.random() < 0.55 ? 0 : (Math.random() < 0.75 ? 1 : 2),
        t: 0, tVerde: dur * nivelActual.multMaduracion, tPintona: (5200 + Math.random() * 5200) * nivelActual.multMaduracion, tRoja: (24000 + Math.random() * 10000) * nivelActual.multPasada,
        enmata: b.alto, recogida: false, afectada: false, plaga: null, buena: false, tDanio: -99,
      });
    }
  }
  // hojas de cada planta; las plantas cercanas a una roya o una gota ya muestran algo de infección
  for (const b of arbustosCereza) {
    const cs = cerezas.filter(c => Math.abs(c.x - b.bx) < 40);
    b.hojas = crearHojas(b, cs);
    for (const p of plagasPlantilla) {
      if (p.id === 'broca' || Math.abs(b.bx - p.x) > 340) continue;
      for (const h of b.hojas) if (Math.random() < 0.35) { h.inf = 0.22 + Math.random() * 0.3; h.tipo = p.id; }
    }
  }
}

function crearDecor() {
  const r = aleatorio({ s: 12345 });
  hierbas = Array.from({ length: 70 }, () => ({ x: r() * ANCHO_NIVEL, h: 6 + r() * 11, fase: r() * Math.PI * 2, c: r() }));
  flores = Array.from({ length: 18 }, () => ({ x: r() * ANCHO_NIVEL, y: SUELO_Y + 4 + r() * 8, color: ['#e2607a', '#f2c14e', '#f5f0e6'][Math.floor(r() * 3)], s: 0.7 + r() * 0.6 }));
  piedras = Array.from({ length: 55 }, () => ({ x: r() * ANCHO_NIVEL, y: SUELO_Y + 18 + r() * 46, rx: 3 + r() * 9, c: r() }));
}

function reiniciar() {
  cargarNivel(nivelIdx);
  jugador.x = 90; jugador.y = SUELO_Y - jugador.h; jugador.vx = 0; jugador.vy = 0; jugador.dir = 1; jugador.onGround = true; jugador.sombraY = SUELO_Y;
  inv.carga = 0; inv.buenasEnCarga = 0; inv.recogidas = 0; inv.buenasRecogidas = 0;
  inv.semillas = nivelActual.semillas + (cargarFinca().mejoras.semilla || 0); inv.semillasGanadas = 0; inv.buenasEntregadas = 0; inv.entregadasTotal = 0;
  inv.plagasTratadas = 0; inv.calidadFinal = 0; inv.derrota = false;
  semillaProgreso = 0; tiempo = 0; camX = 0;
  plagas = plagasPlantilla.map(p => ({ ...p, inspeccionada: false, tratada: false, reloj: 0, alcance: 300, presion: 0 })); hojasCaidas = [];
  matas = []; particulas = []; confeti = []; textosFlotantes = []; mensaje = { texto: '', t: 0 }; colaMensajes = []; avisoLlenoT = 0; pistas = {}; pistasAbuelo = []; erroresHerramienta = 0; erroresSeguidos = {}; fade = 0.65; polvoTimer = 0;
  jugador.escalaY = 1;
  if (jugador2) { jugador2.x = 70; jugador2.y = SUELO_Y - jugador2.h; jugador2.vx = 0; jugador2.vy = 0; jugador2.dir = -1; jugador2.onGround = true; jugador2.sombraY = SUELO_Y; jugador2.escalaY = 1; }
  crearCerezas();
  crearDecor();
  nubes = Array.from({ length: 6 }, (_, i) => ({ x: i * 470 + Math.random() * 220, y: 36 + Math.random() * 120, s: 0.6 + Math.random() * 0.8 }));
  aves = Array.from({ length: 3 }, (_, i) => ({ x: 200 + i * 800 + Math.random() * 260, y: 90 + i * 34, fase: i * 2.1, vel: 14 + i * 5 }));
  actualizarBitacora();
}

// ---------- audio ----------
let audioCtx = null;
let masterGain = null;
let sonidoActivado = true;
function audio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = sonidoActivado ? 1 : 0;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}
function tono(frec, dur = 0.12, tipo = 'sine', vol = 0.16, cuando = 0) {
  try {
    const ac = audio();
    const t0 = ac.currentTime + cuando;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(frec, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(masterGain || ac.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* silencio */ }
}
const sfx = {
  salto: () => tono(360, 0.14, 'triangle', 0.15),
  recoger: () => { tono(660, 0.08, 'sine', 0.13); tono(880, 0.1, 'sine', 0.13, 0.07); },
  semilla: () => tono(520, 0.1, 'square', 0.11),
  mata: () => { tono(300, 0.12, 'triangle', 0.12); tono(470, 0.16, 'triangle', 0.12, 0.1); },
  inspeccionar: () => tono(740, 0.1, 'sine', 0.13),
  bien: () => { tono(523, 0.1, 'sine', 0.14); tono(659, 0.1, 'sine', 0.14, 0.08); tono(784, 0.16, 'sine', 0.14, 0.16); },
  error: () => tono(150, 0.22, 'sawtooth', 0.15),
  deposito: () => { tono(420, 0.1, 'square', 0.13); tono(560, 0.1, 'square', 0.13, 0.09); tono(700, 0.14, 'square', 0.13, 0.18); },
  victoria: () => { [523, 587, 659, 784, 1047].forEach((f, i) => tono(f, 0.18, 'triangle', 0.15, i * 0.13)); },
  derrota: () => { [330, 262, 196].forEach((f, i) => tono(f, 0.25, 'triangle', 0.15, i * 0.18)); },
};

// ---------- musica andina procedural (A11) + ambiente de lluvia ----------
let musica = { iniciada: false, paso: 0, sigNota: 0, timer: null, lluviaGain: null };
const ESCALA_ANDINA = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99];
const MELODIA_ANDINA = [0, -1, 2, -1, 3, -1, 2, 1, 0, -1, 2, -1, 4, 3, 2, 1, 0, -1, 2, -1, 3, -1, 2, -1, 1, -1, 0, -1, -1, -1, -1, -1];
const BAJOS_ANDINOS = [0, 0, 3, 3, 4, 4, 3, 3, 0, 0, 3, 3, 4, 3, 0, 0];
function notaMusica(frec, t0, dur, tipo, vol) {
  const ac = audio();
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = tipo; o.frequency.value = frec;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(masterGain || ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function iniciarMusica() {
  if (musica.iniciada) return;
  musica.iniciada = true;
  const ac = audio();
  if (ac.state === 'suspended') ac.resume();
  musica.sigNota = ac.currentTime + 0.1;
  const pasoDur = 60 / 132 / 2;
  musica.timer = setInterval(() => {
    if (!sonidoActivado) { musica.sigNota = Math.max(musica.sigNota, ac.currentTime + 0.1); return; }
    while (musica.sigNota < ac.currentTime + 0.25) {
      const i = musica.paso % 32;
      const mel = MELODIA_ANDINA[i];
      if (mel >= 0) notaMusica(ESCALA_ANDINA[mel], musica.sigNota, pasoDur * 1.8, 'triangle', 0.045);
      if (i % 2 === 0) notaMusica(ESCALA_ANDINA[BAJOS_ANDINOS[(i / 2) % 16]] / 2, musica.sigNota, pasoDur * 3.5, 'sine', 0.06);
      musica.paso++;
      musica.sigNota += pasoDur;
    }
  }, 90);
  try {
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 900;
    musica.lluviaGain = ac.createGain(); musica.lluviaGain.gain.value = 0;
    src.connect(filtro); filtro.connect(musica.lluviaGain); musica.lluviaGain.connect(masterGain || ac.destination);
    src.start();
  } catch (e) { /* sin ambiente de lluvia */ }
}

// ---------- entrada ----------
const teclas = {};
const teclasUnicas = new Set();
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'enter'].includes(k)) e.preventDefault();
  if (!teclas[k]) teclasUnicas.add(k);
  teclas[k] = true;
  try { iniciarMusica(); } catch (e) { /* audio aun no disponible */ }
  if (k === 'b' || k === 'escape') toggleBitacora();
});
window.addEventListener('keyup', e => { teclas[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', (e) => {
  try { iniciarMusica(); } catch (e) { /* audio aun no disponible */ }
  if (estado !== 'titulo') return;
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * ANCHO / Math.max(1, r.width);
  const my = (e.clientY - r.top) * ALTO / Math.max(1, r.height);
  if (my >= 404 && my <= 444) {
    for (let i = 0; i < 3; i++) {
      const cx = ANCHO / 2 - 264 + i * 176;
      if (mx >= cx && mx <= cx + 168) {
        if (nivelDesbloqueado(i)) { nivelIdx = i; cargarNivel(i); } else sfx.error();
        return;
      }
    }
  }
  reiniciar();
  estado = 'jugando'; fade = 1; bannerNivelT = 3; resetMensaje('¡A cosechar!');
});

// ---------- botones de pantalla y controles tactiles (mejora web) ----------
(function uiMejoraWeb() {
  const wrap = document.querySelector('.lienzo-wrapper');
  const btnFs = document.getElementById('btnFullscreen');
  if (btnFs && wrap) {
    btnFs.addEventListener('click', () => {
      if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); }
      else if (wrap.requestFullscreen) { wrap.requestFullscreen().catch(() => {}); }
    });
  }
  const btnSonido = document.getElementById('btnSonido');
  if (btnSonido) {
    btnSonido.addEventListener('click', () => {
      sonidoActivado = !sonidoActivado;
      btnSonido.textContent = sonidoActivado ? '🔊' : '🔇';
      btnSonido.setAttribute('aria-pressed', sonidoActivado ? 'false' : 'true');
      if (masterGain) masterGain.gain.value = sonidoActivado ? 1 : 0;
      else if (sonidoActivado) { audio(); if (masterGain) masterGain.gain.value = 1; }
    });
  }
  const btnBitacora = document.getElementById('btnBitacora');
  if (btnBitacora) btnBitacora.addEventListener('click', () => toggleBitacora());
  bitacoraEl.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'cerrarBitacora') toggleBitacora();
  });

  // tactil: los botones escriben en el mismo estado `teclas` del teclado
  document.querySelectorAll('.tactil-btn').forEach((btn) => {
    const code = btn.getAttribute('data-code');
    if (!code) return;
    const down = (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
      teclas[code] = true;
      teclasUnicas.add(code);
      btn.classList.add('pulsado');
    };
    const up = () => { teclas[code] = false; btn.classList.remove('pulsado'); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  try {
    const params = new URLSearchParams(window.location.search);
    if (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || params.has('touch')) {
      document.body.classList.add('tactil');
    }
  } catch (e) { /* sin deteccion tactil */ }

  // HUD HTML sincronizado (legible en movil, donde el HUD en canvas queda pequeno)
  let lastHudHtml = '';
  window.sincronizarHudHtml = function () {
    const key = inv.carga + '|' + inv.semillas + '|' + capacidadNivel + '|' + calidadProyectada();
    if (key === lastHudHtml) return;
    lastHudHtml = key;
    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setTxt('hudHtmlCostal', '🧺 ' + inv.carga + '/' + capacidadNivel);
    setTxt('hudHtmlSemillas', '🌱 ×' + inv.semillas);
    setTxt('hudHtmlCalidad', '🍒 ' + calidadProyectada() + '%');
  };

  // finca (F9): mejoras persistentes con puntos de cosecha
  const COSTOS_FINCA = { semilla: 20, costal: 30, velocidad: 25 };
  function costoMejoraUI(k) { return COSTOS_FINCA[k] + ((finca.mejoras[k] || 0) * 15); }
  window.actualizarFincaUI = function () {
    const f = cargarFinca();
    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setTxt('fincaPuntos', f.puntos + ' 🍒');
    setTxt('fincaSemillaTxt', 'Semillas iniciales: ' + (2 + (f.mejoras.semilla || 0)));
    setTxt('fincaCostalTxt', 'Capacidad del costal: ' + (10 + 2 * (f.mejoras.costal || 0)));
    setTxt('fincaVelocidadTxt', 'Velocidad: +' + (8 * (f.mejoras.velocidad || 0)) + '%');
    [['semilla', 'compraSemilla'], ['costal', 'compraCostal'], ['velocidad', 'compraVelocidad']].forEach(([k, id]) => {
      const b = document.getElementById(id);
      if (!b) return;
      const nj = f.mejoras[k] || 0;
      b.textContent = nj >= 3 ? 'Máximo' : 'Mejorar (' + costoMejoraUI(k) + '🍒)';
      b.disabled = nj >= 3 || f.puntos < costoMejoraUI(k);
    });
  };
  [['semilla', 'compraSemilla'], ['costal', 'compraCostal'], ['velocidad', 'compraVelocidad']].forEach(([k, id]) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', () => {
      const f = cargarFinca();
      f.mejoras[k] = f.mejoras[k] || 0;
      const c = costoMejoraUI(k);
      if (f.mejoras[k] >= 3 || f.puntos < c) { sfx.error(); return; }
      f.puntos -= c; f.mejoras[k]++; guardarFinca();
      cargarNivel(nivelIdx);
      window.actualizarFincaUI();
      tono(660, 0.1, 'sine', 0.12); tono(880, 0.12, 'sine', 0.12, 0.08);
      resetMensaje('Finca mejorada: ' + k + ' nivel ' + f.mejoras[k] + '.', 3);
    });
  });
  const btnCoop = document.getElementById('btnCoop');
  if (btnCoop) btnCoop.addEventListener('click', () => {
    coop = !coop;
    btnCoop.textContent = 'Cooperativo local: ' + (coop ? 'ON (P2 WASD)' : 'OFF');
    if (coop) activarCoop();
  });
  window.actualizarFincaUI();
})();

function consumir(k) { if (teclasUnicas.has(k)) { teclasUnicas.delete(k); return true; } return false; }
// Cola de mensajes: ninguno se pisa; si hay varios, avanzan más rápido
function resetMensaje(texto, segundos = 2.2) {
  if (colaMensajes.length && colaMensajes[colaMensajes.length - 1].texto === texto) return;
  colaMensajes.push({ texto, t: segundos });
  const av = document.getElementById('avisos');
  if (av) av.textContent = texto;
  if (colaMensajes.length > 3) colaMensajes.splice(1, 1);
  mensaje = colaMensajes[0];
}
function actualizarMensajes(dt) {
  if (!colaMensajes.length) { mensaje = { texto: '', t: 0 }; return; }
  colaMensajes[0].t -= dt * (1 + 0.7 * (colaMensajes.length - 1));
  if (colaMensajes[0].t <= 0) colaMensajes.shift();
  mensaje = colaMensajes[0] || { texto: '', t: 0 };
}

// ---------- lógica ----------
function factorCarga() { return Math.max(0.6, 1 - inv.carga * 0.02); }
function factorSalto() { return Math.max(0.7, 1 - inv.carga * 0.022); }
// Calidad de taza = cerezas buenas entregadas / cerezas de la vereda (lo que se daña, se pasa o se deja cuenta como perdido)
function calidadProyectada() { return Math.round(((inv.buenasEntregadas + inv.buenasEnCarga) / Math.max(1, cerezas.length)) * 100); }
function cerezasPerdidas() {
  return cerezas.filter(c => (!c.recogida && (c.afectada || c.estado === 3)) || (c.recogida && !c.buena)).length;
}
function mejorCalidad() { try { return Number(localStorage.getItem('cafetal_mejor_calidad') || 0); } catch (e) { return 0; } }
function guardarMejor(v) { try { localStorage.setItem('cafetal_mejor_calidad', String(v)); } catch (e) { /* noop */ } }

function solidosActivos() {
  const s = plataformas.map(p => ({ x: p.x, y: p.y, w: p.w, h: p.h }));
  s.push({ x: 0, y: SUELO_Y, w: ANCHO_NIVEL, h: ALTO - SUELO_Y + 200 });
  for (const m of matas) if (m.g >= 1) s.push({ x: m.x - 30, y: m.y - 76, w: 60, h: 14 });
  const tr = rectTarabita();
  if (tr) s.push(tr);
  return s;
}
function rectJugador(j) { j = j || jugador; return { x: j.x - j.w / 2, y: j.y, w: j.w, h: j.h }; }
function intersecan(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

function actualizarJugador(dt, j, kc) {
  j = j || jugador;
  const izq = kc ? kc.izq : (teclas['arrowleft'] || (!coop && teclas['a']));
  const der = kc ? kc.der : (teclas['arrowright'] || (!coop && teclas['d']));
  const dir = (der ? 1 : 0) - (izq ? 1 : 0);
  if (dir !== 0) j.dir = dir;
  const velocidad = velBaseNivel * factorCarga();
  j.vx += ((dir * velocidad) - j.vx) * Math.min(1, 13 * dt);
  if (tarabita && j.onGround) {
    const tr0 = rectTarabita();
    if (tr0 && j.x > tr0.x - 8 && j.x < tr0.x + tr0.w + 8 && Math.abs((j.y + j.h) - tr0.y) < 10) j.x += tr0.dx;
  }

  const saltoTecla = kc ? kc.salto : (teclas[' '] || teclas['arrowup'] || (!coop && teclas['w']));
  if (saltoTecla && j.onGround) {
    j.vy = -SALTO_BASE * factorSalto();
    j.onGround = false;
    j.escalaY = 0.78;
    sfx.salto();
  }
  j.vy += GRAVEDAD * dt;

  const caidaPrevia = j.vy;
  j.x += j.vx * dt;
  j.x = Math.max(20, Math.min(ANCHO_NIVEL - 20, j.x));
  const r2 = rectJugador(j);
  for (const s of solidosActivos()) {
    if (intersecan(r2, s)) {
      if (j.vx > 0) j.x = s.x - j.w / 2;
      else if (j.vx < 0) j.x = s.x + s.w + j.w / 2;
      j.vx = 0;
    }
  }

  j.y += j.vy * dt;
  j.onGround = false;
  const r3 = rectJugador(j);
  for (const s of solidosActivos()) {
    if (intersecan(r3, s)) {
      if (j.vy > 0) {
        j.y = s.y - j.h;
        const aterrizo = caidaPrevia > 340 && !j.onGround;
        j.vy = 0; j.onGround = true; j.sombraY = s.y;
        if (aterrizo) {
          j.escalaY = 1.17;
          soltarParticulas(j.x, s.y, '#c9b38a', 6);
        }
      } else if (j.vy < 0) { j.y = s.y + s.h; j.vy = 0; }
    }
  }
  if (j.y > ALTO + 300) { j.y = SUELO_Y - j.h; j.vy = 0; j.sombraY = SUELO_Y; }

  const corriendo = Math.abs(j.vx) > 150 && j.onGround;
  if (corriendo) {
    polvoTimer += dt;
    if (polvoTimer > 0.13) {
      polvoTimer = 0;
      particulas.push({ x: j.x - j.dir * 14, y: j.y + j.h - 2, vx: -j.dir * 60 + (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 40, t: 0, vida: 0.45, color: '#c9b38a', r: 2 + Math.random() * 2 });
    }
  } else polvoTimer = 0;
  j.escalaY += (1 - j.escalaY) * Math.min(1, 9 * dt);
}

function actualizarCerezas(dt) {
  for (const c of cerezas) {
    if (c.recogida) continue;
    if (Math.abs(c.x - jugador.x) > ZONA_ACTIVA) continue; // el tiempo de la cereza solo corre cuando el jugador está cerca
    c.t += dt * 1000 * (crisis.activa && nivelIdx === 0 && c.x > 2050 ? 2 : 1);
    if (c.estado === 0 && c.t > c.tVerde) { c.estado = 1; c.t = 0; }
    else if (c.estado === 1 && c.t > c.tPintona) { c.estado = 2; c.t = 0; }
    else if (c.estado === 2 && c.t > c.tRoja) {
      c.estado = 3; c.t = 0; // sobremadura: ya no cuenta como buena
      if (Math.abs(c.x - jugador.x) < ANCHO / 2 && !pistasAbuelo.includes('P12')) mostrarPista('P12');
    }
    if (c.estado === 2 && !c.afectada && Math.random() < dt * 1.1 && particulas.length < 90) {
      particulas.push({ x: c.x + (Math.random() - 0.5) * 14, y: c.y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 34, vy: -16 - Math.random() * 22, t: 0, vida: 0.7, color: '#ffe9a8', r: 1.4 + Math.random() * 1.5 });
    }
  }
}

// Plagas con consecuencia (F3 ligera): si no se tratan, dañan cerezas cercanas cada cierto tiempo
function danarCereza(p) {
  const candidatas = cerezas.filter(c => !c.recogida && !c.afectada && Math.abs(c.x - p.x) < (p.alcance || 300));
  if (!candidatas.length) return;
  const c = candidatas[Math.floor(Math.random() * candidatas.length)];
  c.afectada = true; c.plaga = p.clave || p.id; c.tDanio = tiempo;
  soltarParticulas(c.x, c.y, p.color, 8);
  textoFlotante(c.x, c.y - 20, nombreDanio(c), '#ff9c8a');
  tono(210, 0.14, 'sawtooth', 0.08);
  if (Math.abs(c.x - jugador.x) < ANCHO / 2 && !pistasAbuelo.includes('P13')) mostrarPista('P13');
}
function actualizarHojas(dt) {
  for (const p of plagas) {
    if (p.id === 'broca' || !plagaActiva(p)) continue;
    for (const b of arbustosCereza) {
      if (Math.abs(b.bx - p.x) > (p.alcance || 300) + 40) continue;
      for (const h of b.hojas) {
        if (h.caida) continue;
        h.inf = Math.min(1.2, h.inf + dt * h.tasa); h.tipo = p.id;
        if (h.inf >= (p.id === 'gota' ? 0.85 : 1)) {
          h.caida = true;
          hojasCaidas.push({ x: h.x, y: h.y, vx: (Math.random() - 0.5) * 22, vy: 18, rot: h.ang, vr: (Math.random() - 0.5) * 3, tam: h.tam, inf: h.inf, tipo: h.tipo, ton: h.ton, suelo: false, t: 0 });
          if (hojasCaidas.length > 70) hojasCaidas.shift();
        }
      }
    }
  }
  for (const h of hojasCaidas) {
    if (!h.suelo) {
      h.vy = Math.min(70, h.vy + 45 * dt);
      h.x += (Math.sin(tiempo * 2.2 + h.rot * 3) * 22 + h.vx) * dt; h.y += h.vy * dt; h.rot += h.vr * dt;
      if (h.y >= SUELO_Y + 6 + (Math.abs(h.rot) % 1) * 14) h.suelo = true;
    } else h.t += dt;
  }
  hojasCaidas = hojasCaidas.filter(h => h.t < 9);
}
function plagaActiva(p) { return !p.tratada && Math.abs(p.x - jugador.x) < ZONA_ACTIVA + 80; }
function actualizarCrisis(dt) {
  if (!crisis || !crisis.activa) return;
  crisis.t -= dt;
  if (crisis.jefe && crisis.jefe.tratada) { crisis.activa = false; return; }
  if (crisis.t <= 0) {
    crisis.activa = false;
    const jef = crisis.jefe;
    if (jef && !jef.tratada) {
      const n = nivelIdx === 1 ? 2 : 3;
      for (let i = 0; i < n; i++) danarCereza(jef);
      resetMensaje('¡La crisis te ganó! La plaga dañó la cosecha cerca del acopio.', 3.5);
      sfx.error();
    }
  }
}

function actualizarPlagas(dt) {
  for (const p of plagas) {
    if (!plagaActiva(p)) continue;
    p.reloj += dt * (crisis.activa && nivelIdx === 2 ? 1.5 : 1);
    // propagacion (F3 Capa 2): si nadie la trata, su alcance crece y alcanza arbustos vecinos
    p.presion = (p.presion || 0) + dt;
    if (p.presion >= 30 && (p.alcance || 300) < 600) {
      p.presion = 0;
      p.alcance = Math.min(600, (p.alcance || 300) + 120);
      resetMensaje('¡' + p.nombre + ' se está extendiendo! Trátala pronto.', 3);
      soltarParticulas(p.x, p.y, p.color, 10);
      tono(260, 0.15, 'sawtooth', 0.08);
    }
    if (p.reloj >= p.intervalo) { p.reloj = 0; danarCereza(p); }
  }
}

function recogerCerezas(j) {
  j = j || jugador;
  const px = j.x, py = j.y + j.h / 2;
  for (const c of cerezas) {
    if (c.recogida) continue;
    const dx = c.x - px, dy = c.y - py;
    if (dx * dx + dy * dy < RADIO_RECOGER * RADIO_RECOGER) {
      if (inv.carga >= capacidadNivel) {
        if (tiempo - avisoLlenoT > 2.5) {
          avisoLlenoT = tiempo;
          if (!pistasAbuelo.includes('P11')) mostrarPista('P11');
          else resetMensaje(`Costal lleno (${capacidadNivel}/${capacidadNivel}): vacíalo en una tolva`);
          sfx.error();
        }
        return;
      }
      c.recogida = true;
      inv.recogidas++;
      c.buena = c.estado === 2 && !c.afectada;
      if (c.buena) {
        inv.buenasRecogidas++; inv.buenasEnCarga++;
        semillaProgreso++;
        textoFlotante(c.x, c.y - 16, '+1', '#ffb3a0');
        if (semillaProgreso >= 5) { inv.semillas++; inv.semillasGanadas++; semillaProgreso = 0; resetMensaje('+1 semilla (5 cerezas buenas)'); sfx.semilla(); textoFlotante(c.x, c.y - 36, '+1 semilla', '#ffd94a'); }
      } else {
        const motivo = c.afectada ? nombreDanio(c) : (c.estado === 3 ? 'pasada' : 'inmadura');
        textoFlotante(c.x, c.y - 16, motivo, '#c9c0a0');
        if (c.estado < 2 && !c.afectada && !pistasAbuelo.includes('P06')) mostrarPista('P06');
      }
      inv.carga++;
      soltarParticulas(c.x, c.y, c.buena ? '#e2544a' : (c.estado === 1 ? '#f2b8c6' : (c.estado === 0 ? '#9ccc65' : '#6b4a3a')), 10);
      if (c.buena) sfx.recoger(); else tono(240, 0.1, 'triangle', 0.1);
    }
  }
}

function actualizarMatas(dt) {
  for (const m of matas) {
    if (m.g < 1) {
      m.g = Math.min(1, m.g + dt / 1.5);
      if (m.g === 1) { resetMensaje('¡La mata ya es una plataforma!'); sfx.mata(); soltarParticulas(m.x, m.y - 60, '#9ccc65', 10); }
    }
  }
}

function sembrar(j) {
  j = j || jugador;
  if (inv.semillas <= 0) { resetMensaje('Sin semillas: cada 5 cerezas rojas, +1'); sfx.error(); return; }
  inv.semillas--;
  const pie = j.onGround ? j.y + j.h : SUELO_Y;
  matas.push({ x: Math.max(60, Math.min(ANCHO_NIVEL - 60, j.x + j.dir * 52)), y: Math.min(pie, SUELO_Y), g: 0 });
  sfx.semilla();
  soltarParticulas(j.x, j.y + j.h, '#9ccc65', 8);
}

function plagaCercana() {
  let mejor = null, mejorD = 95 * 95;
  for (const p of plagas) {
    if (p.tratada) continue;
    const dx = p.x - jugador.x, dy = p.y - (jugador.y + jugador.h / 2);
    let d = dx * dx + dy * dy;
    if (coop && jugador2) {
      const dx2 = p.x - jugador2.x, dy2 = p.y - (jugador2.y + jugador2.h / 2);
      d = Math.min(d, dx2 * dx2 + dy2 * dy2);
    }
    if (d < mejorD) { mejorD = d; mejor = p; }
  }
  return mejor;
}

function inspeccionar() {
  const p = plagaCercana();
  if (!p) return;
  const primera = !p.inspeccionada;
  p.inspeccionada = true;
  actualizarBitacora();
  resetMensaje('Observa los síntomas y compáralos con la guía [B]', 3);
  if (primera && !pistasAbuelo.includes('P14')) mostrarPista('P14');
  sfx.inspeccionar();
}

function usarHerramienta(n) {
  const p = plagaCercana();
  if (!p) return;
  if (!p.inspeccionada) { resetMensaje('Primero inspecciona (C)'); sfx.error(); return; }
  if (n === p.herramienta) {
    p.tratada = true; inv.plagasTratadas++; inv.semillas++;
    if (p.jefe) {
      inv.semillas += 2;
      if (crisis && crisis.jefe === p) crisis.activa = false;
      textoFlotante(p.x, p.y - 44, '¡Jefe vencido! +2 semillas', '#ffd94a');
    }
    delete erroresSeguidos[p.id];
    resetMensaje(`${p.nombre} tratada ✓  (+1 semilla)`);
    if (!pistasAbuelo.includes('P08')) mostrarPista('P08');
    textoFlotante(p.x, p.y - 26, '✓ tratada', '#8ee08a');
    soltarParticulas(p.x, p.y, '#8ee08a', 14);
    sfx.bien();
    actualizarBitacora();
  } else {
    // el error cuesta un grano; si el costal está vacío, la plaga aprovecha y daña una cereza
    if (inv.carga > 0) { inv.carga--; inv.buenasEnCarga = Math.min(inv.buenasEnCarga, inv.carga); textoFlotante(p.x, p.y - 26, '−1 grano', '#ff9c8a'); }
    else { danarCereza(p); textoFlotante(p.x, p.y - 26, 'herramienta equivocada', '#ff9c8a'); }
    erroresHerramienta++;
    erroresSeguidos[p.id] = (erroresSeguidos[p.id] || 0) + 1;
    if (erroresSeguidos[p.id] === 2 && !pistasAbuelo.includes('P03')) mostrarPista('P03');
    else if (erroresHerramienta <= 3) mostrarPista('P02');
    else resetMensaje('Herramienta equivocada: −1 grano');
    sfx.error();
  }
}

function tolvaCercana() {
  const xs = [jugador.x];
  if (coop && jugador2) xs.push(jugador2.x);
  for (const t of TOLVAS) {
    for (const px of xs) {
      if (t.final ? px > t.x - 150 : Math.abs(px - t.x) < RADIO_TOLVA_CAMPO) return t;
    }
  }
  return null;
}
function depositarOTerminar() {
  const t = tolvaCercana();
  if (!t) return;
  if (inv.carga > 0) {
    const buenas = inv.buenasEnCarga, total = inv.carga;
    inv.buenasEntregadas += buenas; inv.entregadasTotal += total;
    inv.carga = 0; inv.buenasEnCarga = 0;
    const tx = t.final ? TOLVA_X + 45 : t.x;
    resetMensaje(t.final ? `¡Cosecha entregada! ${buenas} buenas de ${total}. Enter para terminar` : `Tolva de campo: ${buenas} buenas de ${total}. Sigue cosechando`, 3.2);
    textoFlotante(tx, SUELO_Y - 140, `+${buenas} buenas`, '#ffd94a');
    sfx.deposito();
    soltarParticulas(tx, SUELO_Y - 70, '#ffd94a', 18);
  } else if (t.final) {
    terminarTemporada();
  } else {
    resetMensaje('El costal está vacío');
  }
}

function terminarTemporada() {
  estado = 'fin';
  fade = 1;
  inv.calidadFinal = Math.round((inv.buenasEntregadas / Math.max(1, cerezas.length)) * 100);
  if (inv.calidadFinal > mejorCalidad()) guardarMejor(inv.calidadFinal);
  try {
    const prog = progresoNiveles();
    prog.mejor = prog.mejor || [0, 0, 0];
    prog.bitacora = prog.bitacora || [false, false, false];
    if (inv.calidadFinal > (prog.mejor[nivelIdx] || 0)) prog.mejor[nivelIdx] = inv.calidadFinal;
    prog.bitacora[nivelIdx] = plagas.every((p) => p.inspeccionada);
    guardarProgresoNiveles(prog);
    finca.puntos += inv.buenasEntregadas;
    guardarFinca();
    if (window.actualizarFincaUI) window.actualizarFincaUI();
  } catch (e) { /* sin storage */ }
  inv.desglose = desglose(true);
  inv.derrota = inv.calidadFinal < 40; // rango «Verdes» (umbrales 90/70/40, GDD §3.7)
  mostrarPista(inv.derrota ? 'P09' : 'P10');
  if (inv.derrota) { sfx.derrota(); }
  else { lanzarConfeti(); sfx.victoria(); }
}

function soltarParticulas(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    particulas.push({ x, y, vx: (Math.random() - 0.5) * 200, vy: -50 - Math.random() * 160, t: 0, vida: 0.6 + Math.random() * 0.5, color, r: 2.5 + Math.random() * 4 });
  }
}
function textoFlotante(x, y, texto, color = '#ffe9a8') {
  textosFlotantes.push({ x, y, texto, color, vy: -78, t: 0, vida: 0.9 });
}
function actualizarTextos(dt) {
  for (const t of textosFlotantes) { t.t += dt; t.y += t.vy * dt; t.vy *= (1 - 1.6 * dt); }
  textosFlotantes = textosFlotantes.filter(t => t.t < t.vida);
}
function dibujarTextos() {
  ctx.textAlign = 'center';
  for (const t of textosFlotantes) {
    const alfa = Math.max(0, 1 - t.t / t.vida);
    ctx.globalAlpha = alfa;
    ctx.font = '800 15px "Segoe UI"';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(t.texto, t.x - camX, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.texto, t.x - camX, t.y);
  }
  ctx.globalAlpha = 1;
}

function actualizarParticulas(dt) {
  for (const p of particulas) { p.t += dt; p.vy += (p.gravedad === undefined ? 640 : p.gravedad) * dt; p.x += (p.vx + vientoActual()) * dt; p.y += p.vy * dt; }
  particulas = particulas.filter(p => p.t < p.vida);
}
function lanzarConfeti() {
  if (REDUCED_MOTION) return;
  const colores = ['#e2607a', '#ffd94a', '#8ee08a', '#7fb0d6', '#f5e8c8', '#c99df0'];
  confeti = Array.from({ length: 110 }, () => ({
    x: Math.random() * ANCHO, y: -30 - Math.random() * ALTO * 0.6,
    vy: 55 + Math.random() * 75, vx: (Math.random() - 0.5) * 60,
    rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 4,
    w: 6 + Math.random() * 7, h: 8 + Math.random() * 9, color: colores[Math.floor(Math.random() * colores.length)],
  }));
}
function actualizarConfeti(dt) {
  for (const c of confeti) { c.y += c.vy * dt; c.x += c.vx * dt; c.rot += c.vr * dt; }
  confeti = confeti.filter(c => c.y < ALTO + 30);
}

// ---------- pistas del abuelo (Tabla 4 GDD) ----------
function mostrarPista(id) {
  const primeraVez = !pistasAbuelo.includes(id);
  if (primeraVez) pistasAbuelo.push(id);
  resetMensaje('El abuelo: ' + PISTAS_ABUELO[id], 3.4);
  if (pausaBitacora) actualizarBitacora();
  return primeraVez;
}

function revisarPistas() {
  const px = jugador.x;
  if (cerezas.some(c => !c.recogida && c.enmata && Math.abs(c.x - px) < 200) && !pistasAbuelo.includes('P04')) mostrarPista('P04');
  if (plagaCercana() && !pistasAbuelo.includes('P01')) mostrarPista('P01');
  if (inv.carga >= 4 && !pistasAbuelo.includes('P05')) mostrarPista('P05');
  if (inv.carga >= 8 && px > TOLVA_X - 230 && !pistasAbuelo.includes('P07')) mostrarPista('P07');
  if (inv.semillas === 0 && !pistas.sinSemillas) { pistas.sinSemillas = true; resetMensaje('Sin semillas: 5 cerezas buenas = 1 semilla'); }
  if (px > TOLVAS[0].x - 260 && px < TOLVAS[0].x && !pistas.tolvaCampo) { pistas.tolvaCampo = true; resetMensaje('Tolva de campo adelante: Enter para vaciar el costal'); }
  if (px > TOLVA_X - 230 && !pistas.tolva) { pistas.tolva = true; resetMensaje('El acopio: Enter para entregar la cosecha'); }
  const jefeP = plagas.find((p) => p.jefe && !p.tratada);
  if (jefeP && Math.abs(jefeP.x - px) < ZONA_ACTIVA && !pistas.jefeVisto) {
    pistas.jefeVisto = true;
    crisis = { activa: true, t: nivelActual.crisisDur || 45, dur: nivelActual.crisisDur || 45, jefe: jefeP };
    tono(180, 0.3, 'sawtooth', 0.14); tono(180, 0.3, 'sawtooth', 0.14, 0.35);
    resetMensaje('¡' + jefeP.nombre + '! Inspecciónala (C) y trátala antes de que acabe la cuenta regresiva.', 4);
  }
}

// ---------- bitácora ----------
function actualizarBitacora() {
  const guia = [1, 2, 3].map(n => `<div class="herr"><b>${n} · ${herramientas[n].nombre}</b><br/><span class="pista">${herramientas[n].uso}</span></div>`).join('');
  const entradas = plagas.map(p => {
    if (p.tratada) {
      return `<div class="entrada"><b>${p.nombre}</b> <small>(${p.latina})</small><br/>` +
        `Síntomas: ${p.sintoma}<br/><span class="pista">Tratada con ${p.herramienta} · ${herramientas[p.herramienta].nombre}. ${p.dato}</span></div>`;
    }
    if (p.inspeccionada) {
      return `<div class="entrada"><b>Plaga sin identificar</b><br/>Síntomas: ${p.sintoma}<br/>` +
        `<span class="pista">Compara los síntomas con la guía de campo y elige 1, 2 o 3.</span></div>`;
    }
    return `<div class="entrada bloqueada"><b>???</b><br/>Acércate a la plaga y pulsa C para observar sus síntomas.</div>`;
  }).join('');
  const notas = pistasAbuelo.length
    ? `<div class="entrada"><b>Consejos del abuelo</b><br/>${pistasAbuelo.map(id => `<span class="pista">«${PISTAS_ABUELO[id]}»</span>`).join('<br/>')}</div>`
    : '';
  const d = desglose(false);
  const chips = CAUSAS.filter(k => k.id !== 'dejada').map(k => `<span class="chip"><i style="background:${k.color}"></i>${k.nombre}: <b>${k.id === 'buenas' ? d.buenas : d[k.id]}</b></span>`).join('');
  const causas = `<div class="entrada"><b>Cosecha: qué la está afectando</b><br/><span class="chips">${chips}</span></div>`;
  bitacoraEl.innerHTML = `<h2>Bitácora de campo</h2><div class="guia">${guia}</div>${entradas}${causas}${notas}<p class="pista">B / Esc para cerrar · ${inv.plagasTratadas}/${plagas.length} tratadas</p><button type="button" id="cerrarBitacora" class="cerrar-bitacora">Cerrar ✕</button>`;
}
function toggleBitacora() {
  if (estado !== 'jugando') return;
  pausaBitacora = !pausaBitacora;
  bitacoraEl.classList.toggle('oculta', !pausaBitacora);
  actualizarBitacora();
}

// ========== DIBUJO ==========
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function rellenoRadial(x, y, r, c0, c1) {
  const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  return g;
}
function panel(x, y, w, h, alpha = 0.78, borde = 'rgba(245,232,200,0.18)') {
  ctx.globalAlpha = alpha; ctx.fillStyle = '#131f0e';
  rr(x, y, w, h, 12); ctx.fill();
  ctx.globalAlpha = 1; ctx.lineWidth = 1.5; ctx.strokeStyle = borde; rr(x, y, w, h, 12); ctx.stroke();
}
function textoSombra(txt, x, y, font, color, sombra = 'rgba(0,0,0,0.55)', dy = 3) {
  ctx.font = font; ctx.textAlign = 'center';
  ctx.fillStyle = sombra; ctx.fillText(txt, x, y + dy);
  ctx.fillStyle = color; ctx.fillText(txt, x, y);
}

const REDUCED_MOTION = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();

// Sombra de contacto suave (borde degradado, no elipse dura)
function sombraSuave(x, y, rx, ry, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, Math.max(0.05, ry / Math.max(1, rx)));
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(12,20,8,' + alpha + ')');
  g.addColorStop(1, 'rgba(12,20,8,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.283); ctx.fill();
  ctx.restore();
}

// Primer plano: racimos de hojas en las esquinas bajas (profundidad de campo)
let primerPlanoIzq = null, primerPlanoDer = null;
function prerenderizarPrimerPlano() {
  const c = document.createElement('canvas'); c.width = 340; c.height = 200;
  const g = c.getContext('2d');
  const cols = ['#1e3a1c', '#2a4d24', '#3a6630', '#24401f'];
  let sem = 1234567;
  const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
  for (let i = 0; i < 52; i++) {
    const cx = Math.pow(rnd(), 1.6) * 210;
    const cy = 200 - Math.pow(rnd(), 1.8) * 150;
    const rx = 16 + rnd() * 34, ry = rx * (0.55 + rnd() * 0.3);
    g.fillStyle = cols[i % cols.length];
    g.globalAlpha = 0.82 + rnd() * 0.18;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, rnd() * 0.9 - 0.45, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  primerPlanoIzq = c;
  const d = document.createElement('canvas'); d.width = 340; d.height = 200;
  const dg = d.getContext('2d');
  dg.translate(340, 0); dg.scale(-1, 1); dg.drawImage(c, 0, 0);
  primerPlanoDer = d;
}
function dibujarPrimerPlano() {
  if (!primerPlanoIzq) prerenderizarPrimerPlano();
  const sway = REDUCED_MOTION ? 0 : Math.sin(tiempo * 0.9) * 3;
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.drawImage(primerPlanoIzq, -6 + sway, ALTO - 176);
  ctx.drawImage(primerPlanoDer, ANCHO - 334 + sway, ALTO - 176);
  ctx.restore();
}

// Capas prerenderizadas por nivel (se regeneran al cambiar de vereda)
let fondoLejana = null, fondoMedia = null, fondoCercana = null, sueloStrip = null;
let fondoNivelCache = -1;
function prerenderizarFondos() {
  fondoNivelCache = nivelIdx;
  {
    const w = ANCHO + Math.ceil(ANCHO_NIVEL * 0.12) + 120;
    const c = document.createElement('canvas'); c.width = w; c.height = ALTO;
    const g = c.getContext('2d');
    g.globalAlpha = 0.9; g.fillStyle = '#c3b4d4';
    g.beginPath(); g.moveTo(0, 330);
    for (let x = 0; x <= w; x += 60) g.lineTo(x, 330 - 88 * Math.abs(Math.sin(x * 0.005 + 2.1)) - 18 * Math.sin(x * 0.021));
    g.lineTo(w, 340); g.closePath(); g.fill();
    const mg = g.createLinearGradient(0, 252, 0, 345);
    mg.addColorStop(0, 'rgba(232,226,242,0)'); mg.addColorStop(1, 'rgba(232,226,242,0.42)');
    g.globalAlpha = 1; g.fillStyle = mg; g.fillRect(0, 252, w, 93);
    fondoLejana = c;
  }
  {
    const w = ANCHO + Math.ceil(ANCHO_NIVEL * 0.28) + 120;
    const c = document.createElement('canvas'); c.width = w; c.height = ALTO;
    const g = c.getContext('2d');
    g.globalAlpha = 0.92; g.fillStyle = '#8e86a8';
    g.beginPath(); g.moveTo(0, 392);
    for (let x = 0; x <= w; x += 70) g.lineTo(x, 392 - 64 * Math.abs(Math.sin(x * 0.007 + 0.6)));
    g.lineTo(w, 400); g.closePath(); g.fill();
    const mg = g.createLinearGradient(0, 332, 0, 400);
    mg.addColorStop(0, 'rgba(215,205,225,0)'); mg.addColorStop(1, 'rgba(215,205,225,0.28)');
    g.globalAlpha = 1; g.fillStyle = mg; g.fillRect(0, 332, w, 68);
    fondoMedia = c;
  }
  {
    const w = ANCHO + Math.ceil(ANCHO_NIVEL * 0.5) + 120;
    const c = document.createElement('canvas'); c.width = w; c.height = ALTO;
    const g = c.getContext('2d');
    g.globalAlpha = 0.92;
    const gc = g.createLinearGradient(0, SUELO_Y - 56, 0, SUELO_Y + 2);
    gc.addColorStop(0, '#6d8f52'); gc.addColorStop(1, '#3f5c33');
    g.fillStyle = gc;
    g.beginPath(); g.moveTo(0, SUELO_Y + 2);
    for (let x = 0; x <= w; x += 55) g.lineTo(x, SUELO_Y - 52 * Math.abs(Math.sin(x * 0.006 + 0.9)));
    g.lineTo(w, SUELO_Y + 2); g.closePath(); g.fill();
    g.fillStyle = 'rgba(30,48,22,0.55)';
    for (let x = 0; x < w; x += 42) {
      const alt = 52 * Math.abs(Math.sin(x * 0.006 + 0.9));
      g.beginPath(); g.ellipse(x, SUELO_Y - alt * 0.45, 9, 5.5, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    fondoCercana = c;
  }
  {
    const h = ALTO - SUELO_Y + 60;
    const c = document.createElement('canvas'); c.width = ANCHO_NIVEL; c.height = h;
    const g = c.getContext('2d');
    const gs = g.createLinearGradient(0, 0, 0, h);
    gs.addColorStop(0, '#6e4e2c'); gs.addColorStop(0.35, '#553b22'); gs.addColorStop(1, '#241a10');
    g.fillStyle = gs; g.fillRect(0, 0, ANCHO_NIVEL, h);
    let sem = 987654;
    const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(190,160,110,0.16)' : 'rgba(20,14,8,0.20)';
      g.fillRect(rnd() * ANCHO_NIVEL, 12 + rnd() * (h - 16), 2 + rnd() * 4, 1.5 + rnd() * 2);
    }
    for (const p of piedras) {
      g.fillStyle = p.c > 0.5 ? 'rgba(160,140,110,0.5)' : 'rgba(30,22,14,0.6)';
      g.beginPath(); g.ellipse(p.x, p.y - SUELO_Y, p.rx, p.rx * 0.6, 0, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#49713a';
    g.beginPath(); g.moveTo(0, 3);
    for (let x = 0; x <= ANCHO_NIVEL; x += 24) g.quadraticCurveTo(x + 12, -7 - 3 * Math.sin(x * 0.05), x + 24, 3);
    g.lineTo(ANCHO_NIVEL, 14); g.lineTo(0, 14); g.closePath(); g.fill();
    const cg = g.createLinearGradient(0, -8, 0, 4);
    cg.addColorStop(0, '#7cb75a'); cg.addColorStop(1, '#4c7a37');
    g.fillStyle = cg; g.fillRect(0, -5, ANCHO_NIVEL, 8);
    sueloStrip = c;
  }
}

function dibujarFondo() {
  const cielo = ctx.createLinearGradient(0, 0, 0, ALTO);
  const stopsCielo = nivelActual.cielo;
  for (let i = 0; i < stopsCielo.length; i++) cielo.addColorStop(i / (stopsCielo.length - 1), stopsCielo[i]);
  ctx.fillStyle = cielo;
  ctx.fillRect(0, 0, ANCHO, ALTO);

  // sol naciente
  const solX = 700 - camX * 0.03, solY = nivelActual.solY;
  const halo = ctx.createRadialGradient(solX, solY, 10, solX, solY, 240);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.35, 'rgba(255,214,130,0.45)');
  halo.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath(); ctx.arc(solX, solY, 52, 0, Math.PI * 2); ctx.fill();

  // rayos del sol
  ctx.save();
  ctx.translate(solX, solY);
  ctx.globalAlpha = 0.09;
  ctx.fillStyle = '#ffe9a0';
  for (let i = 0; i < 7; i++) {
    const ang = -0.5 + i * 0.34 + Math.sin(tiempo * 0.15) * 0.02;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang - 0.07) * 700, Math.sin(ang - 0.07) * 700);
    ctx.lineTo(Math.cos(ang + 0.07) * 700, Math.sin(ang + 0.07) * 700);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // aves lejanas
  ctx.strokeStyle = 'rgba(40,45,55,0.75)'; ctx.lineWidth = 2;
  for (const a of aves) {
    const x = ((a.x + tiempo * a.vel) % (ANCHO + 300)) - 150;
    const y = a.y + Math.sin(tiempo * 2 + a.fase) * 8;
    const aleteo = Math.sin(tiempo * 6 + a.fase) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - aleteo); ctx.quadraticCurveTo(x, y + 4, x + 9, y - aleteo);
    ctx.stroke();
  }

  // nubes
  for (const n of nubes) {
    const x = n.x - camX * 0.1;
    const g = rellenoRadial(x, n.y, 60 * n.s, 'rgba(255,255,255,0.95)', 'rgba(255,255,255,0.25)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, n.y, 52 * n.s, 18 * n.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 38 * n.s, n.y + 5 * n.s, 36 * n.s, 14 * n.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 38 * n.s, n.y + 6 * n.s, 34 * n.s, 13 * n.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // cordilleras prerenderizadas por nivel (con bruma horneada)
  if (!fondoCercana || fondoNivelCache !== nivelIdx) prerenderizarFondos();
  ctx.globalAlpha = 0.9;
  ctx.drawImage(fondoLejana, -camX * 0.12, 0);
  ctx.globalAlpha = 0.92;
  ctx.drawImage(fondoMedia, -camX * 0.28, 0);
  ctx.drawImage(fondoCercana, -camX * 0.5, 0);
  ctx.globalAlpha = 1;
}

function dibujarSuelo() {
  if (!sueloStrip || fondoNivelCache !== nivelIdx) prerenderizarFondos();
  ctx.drawImage(sueloStrip, camX, SUELO_Y, ANCHO, sueloStrip.height, 0, SUELO_Y, ANCHO, sueloStrip.height);

  // hierba con vaivén
  for (const h of hierbas) {
    const x = h.x - camX;
    if (x < -20 || x > ANCHO + 20) continue;
    const osc = Math.sin(tiempo * 1.8 + h.fase) * 2.4;
    ctx.strokeStyle = h.c > 0.5 ? '#6ea34c' : '#527a38';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, SUELO_Y + 1); ctx.quadraticCurveTo(x + osc, SUELO_Y - h.h * 0.6, x + osc * 1.6, SUELO_Y - h.h); ctx.stroke();
  }

  // florecillas
  for (const f of flores) {
    const x = f.x - camX;
    if (x < -20 || x > ANCHO + 20) continue;
    ctx.strokeStyle = '#4c7a37'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, f.y); ctx.lineTo(x, f.y - 7 * f.s); ctx.stroke();
    ctx.fillStyle = f.color;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 3.4 * f.s, f.y - 7 * f.s + Math.sin(a) * 3.4 * f.s, 2.4 * f.s, 1.6 * f.s, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.arc(x, f.y - 7 * f.s, 1.5 * f.s, 0, Math.PI * 2); ctx.fill();
  }
}

function dibujarPlataformas() {
  for (const p of plataformas) {
    const x = p.x - camX;
    // postes con arriostramiento
    ctx.fillStyle = '#4a3320';
    ctx.fillRect(x + 10, p.y + p.h, 11, SUELO_Y - p.y - p.h);
    ctx.fillRect(x + p.w - 21, p.y + p.h, 11, SUELO_Y - p.y - p.h);
    ctx.strokeStyle = '#3a2918'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 15, p.y + p.h + 8); ctx.lineTo(x + p.w - 15, SUELO_Y - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + p.w - 15, p.y + p.h + 8); ctx.lineTo(x + 15, SUELO_Y - 6); ctx.stroke();
    // tablones
    const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    g.addColorStop(0, '#8a6238'); g.addColorStop(1, '#5f4126');
    ctx.fillStyle = g;
    rr(x - 6, p.y, p.w + 12, p.h, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(40,26,14,0.7)'; ctx.lineWidth = 1.4;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - 4, p.y + i * 4); ctx.lineTo(x + p.w + 4, p.y + i * 4); ctx.stroke(); }
    // césped en el borde
    ctx.fillStyle = '#527a38';
    rr(x - 9, p.y - 7, p.w + 18, 9, 5); ctx.fill();
    ctx.fillStyle = '#6ea34c';
    rr(x - 9, p.y - 8, p.w + 18, 4, 3); ctx.fill();
  }
}

function dibujarHoja(x, y, ang, tam, inf, tipo, ton, fase, alpha) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang + Math.sin(tiempo * 1.5 + fase) * 0.05);
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  const verde = mezcla('#527f35', '#2f5a22', ton);
  const sano = '#527f35';
  let col = verde;
  if (tipo === 'roya' && inf > 0.05) col = mezcla(sano, '#d2c04e', Math.min(1, inf * 1.15));        // amarillea
  else if (tipo === 'gota' && inf > 0.05) col = mezcla(sano, '#8d8140', Math.min(1, inf) * 0.85);   // se apaga y se seca
  const w = tam * 0.4;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(-tam / 2, 0); ctx.quadraticCurveTo(-tam * 0.05, -w * 1.25, tam / 2, 0); ctx.quadraticCurveTo(-tam * 0.05, w * 1.25, -tam / 2, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,10,0.55)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-tam / 2, 0); ctx.lineTo(tam / 2 - 1, 0); ctx.stroke();
  if (tipo === 'roya' && inf > 0.12) {          // pústulas anaranjadas en el envés
    ctx.fillStyle = '#f0913a';
    const n = 2 + Math.floor(inf * 7);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; ctx.beginPath(); ctx.arc(-tam * 0.35 + t * tam * 0.7, (((i * 7 + Math.floor(fase * 10)) % 5) - 2) * w * 0.28, 1.1 + inf * 0.8, 0, 6.3); ctx.fill(); }
  } else if (tipo === 'gota' && inf > 0.12) {   // manchas circulares con el centro pálido: ojo de gallo
    const n = 1 + Math.floor(inf * 3);
    for (let i = 0; i < n; i++) {
      const sx = -tam * 0.22 + i * tam * 0.22, sy = ((i % 2) ? 1 : -1) * w * 0.35, r = 2.1 + inf * 1.8;
      ctx.fillStyle = '#6b4a22'; ctx.beginPath(); ctx.arc(sx, sy, r + 0.9, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#e4d9b0'; ctx.beginPath(); ctx.arc(sx, sy, r * 0.62, 0, 6.3); ctx.fill();
    }
  } else if (ton > 0.55) { ctx.fillStyle = 'rgba(170,225,130,0.28)'; ctx.beginPath(); ctx.ellipse(-tam * 0.1, -w * 0.3, tam * 0.22, w * 0.25, 0, 0, 6.3); ctx.fill(); }
  ctx.restore();
}

function dibujarHojasCaidas() {
  for (const h of hojasCaidas) {
    const x = h.x - camX;
    if (x < -30 || x > ANCHO + 30) continue;
    dibujarHoja(x, h.y, h.rot, h.tam, h.inf, h.tipo, h.ton, h.rot, h.suelo ? Math.max(0, 1 - h.t / 9) : 1);
  }
}

function dibujarArbusto(b) {
  const x = b.bx - camX;
  if (x < -140 || x > ANCHO + 140) return;
  const y = b.cy;
  const baseSombra = b.alto ? SUELO_Y : y + 42;
  const cs = cerezas.filter(c => Math.abs(c.x - b.bx) < 40);
  // sombra en el suelo
  sombraSuave(x, baseSombra + 4, 74, 14, 0.5);
  // tronco / tallos
  ctx.lineCap = 'round';
  if (b.alto) {
    ctx.fillStyle = '#3f2c1c';
    ctx.beginPath(); ctx.moveTo(x - 9, SUELO_Y); ctx.lineTo(x - 5, y + 30); ctx.lineTo(x + 5, y + 30); ctx.lineTo(x + 9, SUELO_Y); ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,8,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 2, y + 46); ctx.lineTo(x - 3, SUELO_Y); ctx.stroke();
  } else {
    ctx.strokeStyle = '#3f2c1c'; ctx.lineWidth = 5;
    for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(x + dx, SUELO_Y); ctx.quadraticCurveTo(x + dx * 0.8, y + 60, x + dx * 0.5, y + 34); ctx.stroke(); }
  }
  // volumen de la copa (sombra suave detrás de las hojas)
  ctx.fillStyle = 'rgba(38,70,24,0.16)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 60, 38, 0, 0, Math.PI * 2); ctx.fill();
  // ramas hacia los racimos y hacia los lados
  const ay = y + 32;
  ctx.strokeStyle = '#4a3322'; ctx.lineWidth = 2.6;
  for (const c of cs) { ctx.beginPath(); ctx.moveTo(x, ay); ctx.quadraticCurveTo((x + (c.x - camX)) / 2, Math.min(ay, c.y) - 16, c.x - camX, c.y - 13); ctx.stroke(); }
  ctx.lineWidth = 2;
  for (const [dx, dy] of [[-46, 8], [46, 8], [-26, -20], [26, -22], [0, -30]]) { ctx.beginPath(); ctx.moveTo(x, ay); ctx.quadraticCurveTo(x + dx * 0.4, ay + dy * 0.2 - 14, x + dx, y + dy); ctx.stroke(); }
  // hojas
  for (const h of b.hojas) if (!h.caida) dibujarHoja(h.x - camX, h.y, h.ang, h.tam, h.inf, h.tipo, h.ton, h.fase);
  ctx.lineCap = 'butt';
}

function baya(x, y, r, c, k) {
  const E = c.estado;
  let p0 = E === 0 ? '#bfe08a' : E === 1 ? '#ffd877' : E === 2 ? '#ff6d52' : '#7d4e52';
  let p1 = E === 0 ? '#4d7c2a' : E === 1 ? '#cf7329' : E === 2 ? '#8a1a12' : '#2a1517';
  if (c.afectada && c.plaga === 'roya') { p0 = '#c8a24a'; p1 = '#6d5320'; }
  ctx.fillStyle = rellenoRadial(x - r * 0.3, y - r * 0.35, r * 1.5, p0, p1);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
  const cx = x + r * 0.22, cy = y + r * 0.6;  // corona (extremo opuesto al tallo)
  ctx.fillStyle = 'rgba(40,20,14,0.6)'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.2, 0, 6.3); ctx.fill();
  if (E === 3) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.2); ctx.lineTo(x + r * 0.3, y + r * 0.4); ctx.moveTo(x + r * 0.4, y - r * 0.4); ctx.lineTo(x - r * 0.1, y + r * 0.5); ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.32, r * 0.2, -0.6, 0, 6.3); ctx.fill();
  }
  if (!c.afectada) return;
  if (c.plaga === 'broca') {                 // perforación en la corona con polvillo
    ctx.fillStyle = 'rgba(120,80,40,0.7)'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#120a06'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.27, 0, 6.3); ctx.fill();
  } else if (c.plaga === 'roya') {           // fruto mal llenado: seco, con polvillo anaranjado
    ctx.fillStyle = '#f0913a';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - r * 0.35 + i * r * 0.35, y + (i % 2 ? 1 : -1) * r * 0.25, r * 0.13, 0, 6.3); ctx.fill(); }
  } else {                                   // ojo de gallo: lesión circular con centro pálido
    const lx = x - r * 0.1 + (k % 2) * r * 0.2, ly = y + r * 0.05;
    ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.arc(lx, ly, r * 0.46, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.arc(lx, ly, r * 0.28, 0, 6.3); ctx.fill();
  }
}

function dibujarCerezas() {
  for (const c of cerezas) {
    if (c.recogida) continue;
    const x = c.x - camX;
    if (x < -30 || x > ANCHO + 30) continue;
    const y = c.y;
    const urgente = c.estado === 2 && !c.afectada && (c.tRoja - c.t) < 4000 && Math.abs(c.x - jugador.x) < ZONA_ACTIVA;
    if (c.estado === 2 && !c.afectada) {       // la cereza lista late; parpadea en dorado si está a punto de pasarse
      const pulso = (urgente && !REDUCED_MOTION) ? 0.4 + 0.3 * Math.sin(tiempo * 14) : 0.2 + 0.12 * Math.sin(tiempo * 2.6 + c.id);
      ctx.globalAlpha = Math.max(0.08, pulso);
      ctx.fillStyle = urgente ? '#ffd94a' : '#ff9d6e';
      ctx.beginPath(); ctx.arc(x, y, urgente ? 18 : 15, 0, 6.3); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // ramita del racimo y bayas (racimo de tres)
    ctx.strokeStyle = '#4a3322'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y - 15); ctx.lineTo(x - 4, y - 3); ctx.moveTo(x, y - 15); ctx.lineTo(x + 4, y - 3); ctx.moveTo(x, y - 15); ctx.lineTo(x + 0.5, y - 9); ctx.stroke();
    baya(x - 5.2, y + 2.2, 6.4, c, 0);
    baya(x + 5.4, y + 1.4, 6.1, c, 1);
    baya(x + 0.2, y - 5.2, 5.7, c, 2);
    // el gorgojo de la broca se ve un rato sobre la cereza recién perforada
    if (c.afectada && c.plaga === 'broca' && tiempo - c.tDanio < 7) {
      const bx = x + 9 + Math.sin(tiempo * 9) * 1.2, by = y - 9;
      ctx.fillStyle = '#1b130d'; ctx.beginPath(); ctx.ellipse(bx, by, 3.4, 2.2, 0.5, 0, 6.3); ctx.fill();
      ctx.strokeStyle = '#1b130d'; ctx.lineWidth = 0.9;
      for (const o of [-1.5, 0, 1.5]) { ctx.beginPath(); ctx.moveTo(bx + o, by); ctx.lineTo(bx + o - 1.5, by + 3.2); ctx.stroke(); }
    }
  }
}

function dibujarMatas() {
  for (const m of matas) {
    const x = m.x - camX;
    if (x < -60 || x > ANCHO + 60) continue;
    const base = m.y;
    const etapa = m.g < 0.33 ? 0 : m.g < 0.75 ? 1 : 2;
    const balanceo = Math.sin(tiempo * 1.6 + m.x * 0.1) * 0.05;
    sombraSuave(x, base + 2, 16, 5, 0.35);
    ctx.save();
    ctx.translate(x, base);
    ctx.rotate(balanceo);
    if (etapa === 0) {
      ctx.strokeStyle = '#639145'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke();
      ctx.fillStyle = '#7cb75a';
      for (const lado of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(lado * 8, -14, 8, 3.6, lado * 0.55, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      const alto = etapa === 1 ? 34 : 60;
      ctx.strokeStyle = '#4f7a34'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(5, -alto * 0.55, 0, -alto); ctx.stroke();
      const hojas = etapa === 1 ? 3 : 5;
      for (let i = 0; i < hojas; i++) {
        const yy = -8 - (alto - 12) * (i / hojas);
        const lado = i % 2 === 0 ? -1 : 1;
        const tam = (etapa === 1 ? 11 : 16) * (0.6 + 0.4 * m.g);
        ctx.fillStyle = rellenoRadial(lado * tam * 0.7, yy - tam * 0.3, tam * 1.3, '#639145', '#33511f');
        ctx.beginPath(); ctx.ellipse(lado * tam * 0.9, yy, tam, tam * 0.45, lado * 0.45, 0, Math.PI * 2); ctx.fill();
      }
      if (etapa === 2) {
        ctx.fillStyle = '#4c7a37';
        ctx.beginPath(); ctx.ellipse(0, -alto - 2, 32, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#639145';
        ctx.beginPath(); ctx.ellipse(0, -alto - 4, 26, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(20,34,12,0.6)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-20, -alto - 3); ctx.lineTo(20, -alto - 3); ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function dibujarTolva() {
  const x = TOLVA_X - camX;
  // patio de acopio
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x - 60, SUELO_Y, 220, ALTO - SUELO_Y + 40);
  sombraSuave(x + 70, SUELO_Y + 5, 96, 12, 0.4);
  // poste con letrero
  ctx.fillStyle = '#4a3320'; ctx.fillRect(x - 38, SUELO_Y - 108, 8, 108);
  ctx.fillStyle = '#6e4e2c'; rr(x - 74, SUELO_Y - 132, 84, 30, 5); ctx.fill();
  ctx.strokeStyle = '#3a2918'; ctx.lineWidth = 2; rr(x - 74, SUELO_Y - 132, 84, 30, 5); ctx.stroke();
  ctx.fillStyle = '#f5e8c8'; ctx.font = '800 15px "Segoe UI"'; ctx.textAlign = 'center';
  ctx.fillText('ACOPIO', x - 32, SUELO_Y - 111);

  // camión
  const rebote = Math.sin(tiempo * 2.1) * 1.6;
  const ty = SUELO_Y - 8 + rebote;
  // batea con costales
  ctx.fillStyle = '#7d2d23';
  rr(x - 6, ty - 84, 132, 66, 8); ctx.fill();
  ctx.fillStyle = '#93392c';
  rr(x - 6, ty - 84, 132, 12, 8); ctx.fill();
  ctx.fillStyle = '#c9b381';
  for (const [sx, sy, sr] of [[22, -18, 13], [52, -20, 14], [84, -17, 12]]) {
    ctx.beginPath(); ctx.ellipse(x + sx, ty + sy, sr + 6, sr - 4, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#8a7748'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#f5e8c8'; ctx.font = '800 12px "Segoe UI"'; ctx.textAlign = 'center';
  ctx.fillText('CAFÉ', x + 60, ty - 34);
  // cabina
  ctx.fillStyle = '#a5442c';
  ctx.beginPath();
  ctx.moveTo(x + 126, ty - 18); ctx.lineTo(x + 126, ty - 66); ctx.lineTo(x + 148, ty - 66); ctx.lineTo(x + 166, ty - 40); ctx.lineTo(x + 166, ty - 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bcd6e2';
  ctx.beginPath(); ctx.moveTo(x + 134, ty - 58); ctx.lineTo(x + 145, ty - 58); ctx.lineTo(x + 158, ty - 41); ctx.lineTo(x + 134, ty - 41); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9d9d9'; ctx.fillRect(x + 120, ty - 20, 52, 6);
  // ruedas
  for (const wx of [x + 22, x + 96, x + 146]) {
    ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.arc(wx, ty - 2, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8f8f8f'; ctx.beginPath(); ctx.arc(wx, ty - 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9c9c9'; ctx.beginPath(); ctx.arc(wx, ty - 2, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // resplandor si traes carga
  if (inv.carga > 0) {
    ctx.globalAlpha = 0.5 + 0.28 * Math.sin(tiempo * 5);
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 4;
    rr(x - 12, ty - 132, 190, 150, 10); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function dibujarTolvaCampo() {
  const t = TOLVAS[0], x = t.x - camX;
  if (x < -150 || x > ANCHO + 150) return;
  sombraSuave(x, SUELO_Y + 4, 70, 9, 0.42);
  // cajón de madera con costales
  ctx.fillStyle = '#6e4e2c'; rr(x - 46, SUELO_Y - 56, 92, 54, 6); ctx.fill();
  ctx.strokeStyle = '#3a2918'; ctx.lineWidth = 2; rr(x - 46, SUELO_Y - 56, 92, 54, 6); ctx.stroke();
  ctx.lineWidth = 1.5;
  for (const dy of [18, 36]) { ctx.beginPath(); ctx.moveTo(x - 46, SUELO_Y - 56 + dy); ctx.lineTo(x + 46, SUELO_Y - 56 + dy); ctx.stroke(); }
  ctx.fillStyle = '#c9b381';
  for (const sx of [-24, 4, 28]) { ctx.beginPath(); ctx.ellipse(x + sx, SUELO_Y - 58, 15, 8, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#8a7748'; ctx.stroke(); }
  // poste y letrero
  ctx.fillStyle = '#4a3320'; ctx.fillRect(x - 4, SUELO_Y - 118, 8, 64);
  ctx.fillStyle = '#8a5a2e'; rr(x - 40, SUELO_Y - 138, 80, 24, 5); ctx.fill();
  ctx.strokeStyle = '#3a2918'; ctx.lineWidth = 2; rr(x - 40, SUELO_Y - 138, 80, 24, 5); ctx.stroke();
  ctx.fillStyle = '#f5e8c8'; ctx.font = '800 13px "Segoe UI"'; ctx.textAlign = 'center';
  ctx.fillText('TOLVA', x, SUELO_Y - 121);
  if (inv.carga > 0 && Math.abs(jugador.x - t.x) < RADIO_TOLVA_CAMPO + 120) {
    ctx.globalAlpha = 0.5 + 0.28 * Math.sin(tiempo * 5);
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 4; rr(x - 52, SUELO_Y - 144, 104, 150, 10); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function dibujarPlagas() {
  for (const p of plagas) {
    const x = p.x - camX, y = p.y;
    if (x < -60 || x > ANCHO + 60) continue;
    if (p.tratada) {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = '#3d5230';
      ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#8ee08a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x - 1, y + 6); ctx.lineTo(x + 8, y - 7); ctx.stroke();
      continue;
    }
    const pulso = 1 + 0.07 * Math.sin(tiempo * 3.2 + p.x);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulso * (p.escala || 1), pulso * (p.escala || 1));
    if ((p.clave || p.id) === 'broca') {
      // gorgojo: cuerpo, cabeza y patas
      ctx.fillStyle = '#3a2a1e';
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#241a12';
      ctx.beginPath(); ctx.ellipse(0, -11, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#241a12'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -22); ctx.stroke();
      for (const lado of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(lado * 12, -4 + i * 5); ctx.lineTo(lado * 20, -6 + i * 6); ctx.stroke();
      }
      ctx.strokeStyle = '#54402e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(11, -2); ctx.stroke();
    } else if ((p.clave || p.id) === 'roya') {
      // hoja con pústulas anaranjadas
      ctx.fillStyle = '#4c7a37';
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 11, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#33511f'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-13, 5); ctx.lineTo(13, -5); ctx.stroke();
      ctx.fillStyle = '#e8930c';
      for (const [ox, oy] of [[-6, -2], [2, 3], [7, -4], [-2, -6], [10, 2]]) {
        ctx.beginPath(); ctx.arc(ox, oy, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // hoja con ojo de gallo
      ctx.fillStyle = '#3f6b34';
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 11, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2a4723'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-13, -5); ctx.lineTo(13, 5); ctx.stroke();
      ctx.fillStyle = '#d9c07a'; ctx.beginPath(); ctx.arc(0, 0, 6.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6e4e2c'; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (plagaActiva(p) && p.inspeccionada) { // anillo: tiempo que falta para que dañe otra cereza
      const frac = Math.min(1, p.reloj / p.intervalo);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(x, y, 25, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = frac > 0.75 ? '#ff6a4a' : '#ffd94a';
      ctx.beginPath(); ctx.arc(x, y, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.stroke();
    }
    if ((p.alcance || 300) > 300) {
      ctx.strokeStyle = 'rgba(255,106,74,0.35)'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(x, y, (p.alcance || 300) * 0.32, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    // burbuja de interrogación flotante
    const bob = Math.sin(tiempo * 2.4 + p.x) * 5;
    const by = y - 40 + bob;
    if (!p.inspeccionada) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.arc(x, by, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 5, by + 10); ctx.lineTo(x + 5, by + 10); ctx.lineTo(x, by + 17); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#222'; ctx.font = '800 15px "Segoe UI"'; ctx.textAlign = 'center'; ctx.fillText('?', x, by + 5);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(x, by, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 5, by + 9); ctx.lineTo(x + 5, by + 9); ctx.lineTo(x, by + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1c1c1c'; ctx.font = '800 12px "Segoe UI"'; ctx.textAlign = 'center';       ctx.fillText('!', x, by + 4.5);
    }
    if (p.jefe && !p.tratada) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = '800 12px "Segoe UI"'; ctx.textAlign = 'center';
      ctx.fillText('★ JEFE ★', x, by - 20);
      ctx.strokeStyle = 'rgba(255,217,74,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function dibujarJugador(j) {
  j = j || jugador;
  const x = j.x - camX, y = j.y;
  // sombra dinámica (se encoge al saltar)
  const alturaSombra = Math.max(0, j.sombraY - (j.y + j.h));
  const escala = Math.max(0.45, 1 - alturaSombra / 260);
  sombraSuave(x, j.sombraY + 5, 30 * escala, 7 * escala, 0.34 * escala);

  // deformación de salto/aterrizaje (squash & stretch)
  const sy = j.escalaY;
  const sx = 1 + (1 - sy) * 0.65;
  ctx.save();
  ctx.translate(x, y + j.h);
  ctx.scale(sx, sy);
  ctx.translate(-x, -(y + j.h));

  const corriendo = Math.abs(j.vx) > 40 && j.onGround;
  const fase = tiempo * 12 + (j.p2 ? 2 : 0);
  const pA = corriendo ? Math.sin(fase) * 9 : 0;
  const enAire = !j.onGround;
  // piernas
  ctx.strokeStyle = '#2e2620'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
  const piernaIzq = enAire ? -8 : pA;
  const piernaDer = enAire ? 10 : -pA;
  ctx.beginPath(); ctx.moveTo(x - 7, y + 31); ctx.lineTo(x - 7 + piernaIzq, y + j.h - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 7, y + 31); ctx.lineTo(x + 7 + piernaDer, y + j.h - 4); ctx.stroke();
  // botas
  ctx.strokeStyle = '#17110c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 7 + piernaIzq - 2, y + j.h - 4); ctx.lineTo(x - 7 + piernaIzq - 9, y + j.h - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 7 + piernaDer + 2, y + j.h - 4); ctx.lineTo(x + 7 + piernaDer + 9, y + j.h - 4); ctx.stroke();
  // brazos (atrás del costal)
  ctx.strokeStyle = '#8d5a3b'; ctx.lineWidth = 5.5;
  const brazoA = corriendo ? -Math.sin(fase) * 10 : (enAire ? -14 : Math.sin(tiempo * 2) * 2.5);
  ctx.beginPath(); ctx.moveTo(x - 13, y + 20); ctx.lineTo(x - 20, y + 32 + brazoA); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 13, y + 20); ctx.lineTo(x + 20, y + 32 - brazoA); ctx.stroke();
  // poncho (ruana) con franja y festón
  const gPoncho = ctx.createLinearGradient(0, y + 14, 0, y + 42);
  gPoncho.addColorStop(0, j.p2 ? '#2f5b9e' : '#b8542f'); gPoncho.addColorStop(1, j.p2 ? '#1f4270' : '#8a3a20');
  ctx.fillStyle = gPoncho;
  ctx.beginPath();
  ctx.moveTo(x - 15, y + 15); ctx.lineTo(x + 15, y + 15);
  ctx.lineTo(x + 23, y + 41); ctx.lineTo(x - 23, y + 41); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d4a017';
  ctx.fillRect(x - 17, y + 27, 34, 4);
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const fx = x - 18 + i * 6;
    ctx.moveTo(fx, y + 41); ctx.lineTo(fx + 3, y + 46); ctx.lineTo(fx + 6, y + 41);
  }
  ctx.fill();
  // costal de café (carga)
  if (inv.carga > 0) {
    const tam = Math.min(15, 7 + inv.carga * 0.6);
    const bx = x - j.dir * 15, by = y + 24 + Math.sin(tiempo * 6) * (corriendo ? 1.6 : 0);
    ctx.fillStyle = rellenoRadial(bx - 3, by - 3, tam * 1.3, '#d3bd85', '#7a6a42');
    ctx.beginPath(); ctx.ellipse(bx, by, tam, tam * 0.82, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#54462c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - tam, by - 2); ctx.quadraticCurveTo(bx, by - 6, bx + tam, by - 2); ctx.stroke();
  }
  // cabeza
  ctx.fillStyle = '#96613c';
  ctx.beginPath(); ctx.arc(x, y + 8, 10.5, 0, Math.PI * 2); ctx.fill();
  // ojos
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(x - 3.6, y + 8, 1.3, 0, Math.PI * 2); ctx.arc(x + 3.6, y + 8, 1.3, 0, Math.PI * 2); ctx.fill();
  // sombrero aguadeño
  ctx.fillStyle = '#e0c078';
  ctx.beginPath(); ctx.ellipse(x, y + 1, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a355';
  ctx.beginPath(); ctx.ellipse(x, y - 1, 18, 4.4, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e0c078'; rr(x - 10, y - 11, 20, 11, 4); ctx.fill();
  ctx.fillStyle = '#5a4030'; ctx.fillRect(x - 10, y - 3.5, 20, 3.5);

  ctx.restore();
}

function dibujarParticulas() {
  for (const p of particulas) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.vida);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x - camX, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function dibujarConfeti() {
  for (const c of confeti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }
}

function dibujarViñeta() {
  const g = ctx.createRadialGradient(ANCHO / 2, ALTO / 2, ALTO * 0.45, ANCHO / 2, ALTO / 2, ALTO * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,8,4,0.4)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ANCHO, ALTO);
}
function dibujarFade() {
  if (fade <= 0) return;
  ctx.fillStyle = `rgba(8,10,6,${fade})`;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  fade = Math.max(0, fade - 0.03);
}

function dibujarHUD() {
  if (crisis && crisis.activa) {
    const seg = Math.max(0, Math.ceil(crisis.t));
    const frac = Math.max(0, crisis.t / Math.max(1, crisis.dur));
    ctx.fillStyle = 'rgba(12,16,10,0.72)';
    rr(ANCHO / 2 - 110, 108, 220, 28, 8); ctx.fill();
    ctx.fillStyle = '#ffd94a'; ctx.font = '800 13px "Segoe UI"'; ctx.textAlign = 'center';
    ctx.fillText('CRISIS ' + seg + 's', ANCHO / 2, 127);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(ANCHO / 2 - 90, 130, 180, 5);
    ctx.fillStyle = frac > 0.35 ? '#ffd94a' : '#ff6a4a'; ctx.fillRect(ANCHO / 2 - 90, 130, 180 * frac, 5);
  }
  // panel principal: costal, peso, semillas
  panel(12, 10, 292, 82, 0.82);
  const cxI = 36, cyI = 32;
  ctx.fillStyle = rellenoRadial(cxI - 2, cyI - 2, 11, '#ff7a5c', '#8e1f10');
  ctx.beginPath(); ctx.arc(cxI, cyI, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e441f'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cxI, cyI - 8); ctx.quadraticCurveTo(cxI + 2, cyI - 13, cxI + 5, cyI - 14); ctx.stroke();
  const llena = inv.carga >= capacidadNivel;
  ctx.textAlign = 'left';
  ctx.fillStyle = llena ? '#ff9c8a' : '#f5e8c8'; ctx.font = '800 17px "Segoe UI"';
  ctx.fillText(`${inv.carga}/${capacidadNivel}`, cxI + 16, cyI + 6);
  ctx.fillStyle = llena ? '#ff9c8a' : '#8a7748'; ctx.font = '10px "Segoe UI"';
  ctx.fillText(llena ? 'costal lleno' : 'costal', cxI + 16, cyI + 20);
  // peso
  const pesoTxt = inv.carga < 3 ? 'ligero' : inv.carga < 8 ? 'medio' : 'pesado';
  const pesoCol = inv.carga < 3 ? '#8ee08a' : inv.carga < 8 ? '#ffd94a' : '#ff9c8a';
  ctx.fillStyle = '#b8cfa5'; ctx.font = '10px "Segoe UI"';
  ctx.fillText('PESO', 150, 26);
  const llenos = Math.ceil(inv.carga / 2);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < llenos ? pesoCol : 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(154 + i * 15, 38, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = pesoCol; ctx.font = 'bold 11px "Segoe UI"';
  ctx.fillText(pesoTxt, 150 + 82, 42);
  // semillas y progreso a la siguiente
  const sxI = 36, syI = 68;
  ctx.fillStyle = '#c9b381';
  ctx.beginPath(); ctx.ellipse(sxI, syI, 8.5, 5.5, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#54462c'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(sxI - 4, syI + 3); ctx.lineTo(sxI + 4, syI - 3); ctx.stroke();
  ctx.fillStyle = '#ffd94a'; ctx.font = '800 17px "Segoe UI"';
  ctx.fillText(`× ${inv.semillas}`, sxI + 15, syI + 6);
  ctx.fillStyle = '#b8cfa5'; ctx.font = '10px "Segoe UI"';
  ctx.fillText('PRÓXIMA SEMILLA', 150, 62);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < semillaProgreso ? '#ffd94a' : 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(154 + i * 15, 74, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // barra de progreso de la vereda (con las tolvas marcadas)
  const pbW = 300, pbX = ANCHO / 2 - pbW / 2, pbY = 22;
  ctx.fillStyle = 'rgba(19,31,14,0.75)';
  rr(pbX - 10, 10, pbW + 20, 40, 12); ctx.fill();
  ctx.textAlign = 'center'; ctx.font = '700 10px "Segoe UI"'; ctx.fillStyle = '#b8cfa5';
  ctx.fillText(nivelActual.corto.toUpperCase(), pbX, pbY);
  ctx.fillText('ACOPIO', pbX + pbW, pbY);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(pbX, pbY + 6, pbW, 8, 4); ctx.fill();
  const prog = Math.max(0, Math.min(1, jugador.x / ANCHO_NIVEL));
  const g = ctx.createLinearGradient(pbX, 0, pbX + pbW, 0);
  g.addColorStop(0, '#8ee08a'); g.addColorStop(0.6, '#ffd94a'); g.addColorStop(1, '#ff9c8a');
  ctx.fillStyle = g; rr(pbX, pbY + 6, pbW * prog, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd94a';
  for (const t of TOLVAS) ctx.fillRect(pbX + pbW * (t.x / ANCHO_NIVEL) - 2, pbY + 4, 4, 12);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath(); ctx.arc(pbX + pbW * prog, pbY + 10, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8cfa5'; ctx.font = '9px "Segoe UI"';
  ctx.fillText('| tolvas', pbX + pbW / 2, pbY + 28);

  // calidad de taza proyectada y pérdidas
  const cal = calidadProyectada();
  const buenas = inv.buenasEntregadas + inv.buenasEnCarga;
  const perdidas = cerezasPerdidas();
  panel(ANCHO - 176, 10, 164, 64, 0.82);
  ctx.fillStyle = '#b8cfa5'; ctx.font = '10px "Segoe UI"'; ctx.textAlign = 'left';
  ctx.fillText('CALIDAD DE TAZA', ANCHO - 164, 24);
  ctx.fillStyle = cal >= 70 ? '#8ee08a' : (cal >= 40 ? '#ffd94a' : '#ff9c8a');
  ctx.font = '800 22px "Segoe UI"';
  ctx.fillText(cal + '%', ANCHO - 164, 52);
  ctx.textAlign = 'right'; ctx.font = '10px "Segoe UI"';
  ctx.fillStyle = '#c9c0a0'; ctx.fillText(`buenas ${buenas}/${cerezas.length}`, ANCHO - 22, 42);
  ctx.fillStyle = perdidas > 0 ? '#ff9c8a' : '#8a7748'; ctx.fillText(`perdidas ${perdidas}`, ANCHO - 22, 60);

  // bitácora rápida
  const bbX = ANCHO - 108;
  panel(bbX - 14, 82, 122, 52, 0.78);
  ctx.textAlign = 'center'; ctx.font = '9px "Segoe UI"'; ctx.fillStyle = '#b8cfa5';
  ctx.fillText('BITÁCORA [B]', bbX + 47, 96);
  for (let i = 0; i < 3; i++) {
    const p = plagas[i];
    const hx = bbX + i * 38 + 8;
    ctx.beginPath(); ctx.arc(hx, 115, 12, 0, Math.PI * 2);
    ctx.fillStyle = p.tratada ? '#3d5230' : (p.inspeccionada ? '#4a4030' : 'rgba(255,255,255,0.1)');
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,232,200,0.25)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = p.tratada ? '#8ee08a' : '#c9c0a0';
    ctx.font = '800 12px "Segoe UI"';
    ctx.fillText(p.tratada ? '✓' : (p.inspeccionada ? '!' : '?'), hx, 119.5);
  }

  // leyenda de herramientas (abajo derecha)
  panel(ANCHO - 280, ALTO - 34, 268, 24, 0.62);
  ctx.fillStyle = '#c8c0a4'; ctx.font = '10.5px "Segoe UI"'; ctx.textAlign = 'left';
  ctx.fillText('1 Fungicida · 2 Trampa con alcohol · 3 Poda sanitaria', ANCHO - 272, ALTO - 18);

  // mensaje (abajo, sobre el aviso contextual)
  if (mensaje.t > 0 && mensaje.texto) {
    ctx.font = '700 13px "Segoe UI"';
    const w = Math.min(ANCHO - 40, ctx.measureText(mensaje.texto).width + 40);
    panel(ANCHO / 2 - w / 2, ALTO - 96, w, 34, 0.9, 'rgba(255,217,74,0.4)');
    ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
    ctx.fillText(mensaje.texto, ANCHO / 2, ALTO - 74);
  }

  // aviso contextual
  const p = plagaCercana();
  const tv = tolvaCercana();
  let aviso = '';
  if (p) aviso = p.inspeccionada ? `Síntomas: ${p.sintomaCorto} → elige 1, 2 o 3 (guía [B])` : '[C] Inspeccionar la plaga';
  else if (tv) aviso = inv.carga > 0 ? (tv.final ? '[Enter] Entregar la cosecha en el acopio' : `[Enter] Vaciar el costal (${inv.carga} granos)`) : (tv.final ? '[Enter] Terminar la temporada' : 'Tolva de campo: el costal está vacío');
  if (aviso) {
    ctx.font = '700 13px "Segoe UI"';
    const w = Math.max(300, ctx.measureText(aviso).width + 40);
    panel(ANCHO / 2 - w / 2, ALTO - 46, w, 32, 0.88, 'rgba(255,217,74,0.35)');
    ctx.fillStyle = p ? '#f5e8c8' : '#ffd94a'; ctx.textAlign = 'center';
    ctx.fillText(aviso, ANCHO / 2, ALTO - 25);
  }
}

function dibujarCerezaGrande(x, y, r) {
  ctx.fillStyle = rellenoRadial(x - r * 0.3, y - r * 0.3, r * 1.3, '#ff7a5c', '#8e1f10');
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e441f'; ctx.lineWidth = r * 0.16;
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + r * 0.15, y - r - r * 0.6, x + r * 0.5, y - r - r * 0.72); ctx.stroke();
  ctx.fillStyle = '#639145';
  ctx.beginPath(); ctx.ellipse(x + r * 0.62, y - r - r * 0.55, r * 0.42, r * 0.18, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.18, -0.6, 0, Math.PI * 2); ctx.fill();
}

function vientoActual() {
  return Math.sin(tiempo * 0.13) * 38 + Math.sin(tiempo * 0.047 + 1.7) * 24;
}

function rectTarabita() {
  return tarabita ? { x: tarabita.x, y: tarabita.y, w: tarabita.w, h: tarabita.h } : null;
}
function actualizarTarabita(dt) {
  if (!tarabita) return;
  tarabita.dx = tarabita.dir * 55 * dt;
  tarabita.x += tarabita.dx;
  if (tarabita.x > tarabita.x2 - tarabita.w) { tarabita.x = tarabita.x2 - tarabita.w; tarabita.dir = -1; }
  if (tarabita.x < tarabita.x1) { tarabita.x = tarabita.x1; tarabita.dir = 1; }
}
function dibujarTarabita() {
  if (!tarabita) return;
  const x1 = tarabita.x1 - camX, x2 = tarabita.x2 - camX;
  if (x2 < -60 || x1 > ANCHO + 60) return;
  ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, SUELO_Y); ctx.lineTo(x1, tarabita.y - 34); ctx.moveTo(x2, SUELO_Y); ctx.lineTo(x2, tarabita.y - 34); ctx.stroke();
  ctx.strokeStyle = 'rgba(30,26,20,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x1, tarabita.y - 34); ctx.lineTo(x2, tarabita.y - 34); ctx.stroke();
  const gx = tarabita.x - camX;
  sombraSuave(gx + tarabita.w / 2, SUELO_Y + 4, 26, 7, 0.35);
  ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(gx + tarabita.w / 2, tarabita.y - 34); ctx.lineTo(gx + tarabita.w / 2, tarabita.y); ctx.stroke();
  ctx.fillStyle = '#8a5a2e'; rr(gx, tarabita.y, tarabita.w, tarabita.h + 14, 4); ctx.fill();
  ctx.strokeStyle = '#3a2918'; ctx.lineWidth = 2; rr(gx, tarabita.y, tarabita.w, tarabita.h + 14, 4); ctx.stroke();
  ctx.fillStyle = '#c9b381'; ctx.fillRect(gx + 4, tarabita.y + 3, tarabita.w - 8, 5);
}

function dibujarBannerNivel() {
  if (bannerNivelT <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, bannerNivelT);
  panel(ANCHO / 2 - 260, 84, 520, 72, 0.72);
  textoSombra(nivelActual.nombre, ANCHO / 2, 118, '800 26px Georgia, serif', '#ffd94a');
  const prog = progresoNiveles();
  const mejor = (prog.mejor && prog.mejor[nivelIdx]) || 0;
  textoSombra(mejor > 0 ? 'Récord de la vereda: ' + mejor + '%' : 'Salva la cosecha antes de que se pase', ANCHO / 2, 142, '600 14px "Segoe UI"', '#f5e8c8');
  ctx.restore();
  ctx.globalAlpha = 1;
}

// Marcadores en los bordes para lo importante que queda fuera de pantalla
function dibujarIndicadores() {
  for (const p of plagas) {
    if (p.tratada) continue;
    const sx = p.x - camX;
    if (sx > -24 && sx < ANCHO + 24) continue;
    const bx = sx < 0 ? 22 : ANCHO - 22;
    const by = 250 + Math.sin(tiempo * 3 + p.x) * 6;
    ctx.fillStyle = 'rgba(192,57,43,0.92)';
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 14px "Segoe UI"'; ctx.textAlign = 'center';
    ctx.fillText('?', bx, by + 5);
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    if (sx < 0) { ctx.moveTo(bx + 16, by - 7); ctx.lineTo(bx + 16, by + 7); ctx.lineTo(bx + 26, by); }
    else { ctx.moveTo(bx - 16, by - 7); ctx.lineTo(bx - 16, by + 7); ctx.lineTo(bx - 26, by); }
    ctx.closePath(); ctx.fill();
  }
  if (inv.carga >= 4) {
    const tx = TOLVA_X - camX;
    if (tx > ANCHO + 24) {
      ctx.fillStyle = 'rgba(212,160,23,0.95)';
      ctx.beginPath(); ctx.moveTo(ANCHO - 20, 292); ctx.lineTo(ANCHO - 20, 308); ctx.lineTo(ANCHO - 8, 300); ctx.closePath(); ctx.fill();
      ctx.font = '800 11px "Segoe UI"'; ctx.textAlign = 'right';
      ctx.fillText('ACOPIO', ANCHO - 30, 304);
    }
  }
}

function dibujarTitulo() {
  dibujarFondo();
  // silueta de cafetal en primer plano
  ctx.fillStyle = '#223a17';
  ctx.beginPath(); ctx.moveTo(0, ALTO);
  ctx.lineTo(0, ALTO - 90);
  for (let x = 0; x <= ANCHO; x += 46) {
    const y = ALTO - 66 - 38 * Math.abs(Math.sin(x * 0.011 + 0.8));
    ctx.quadraticCurveTo(x + 23, y - 26, x + 46, ALTO - 70);
  }
  ctx.lineTo(ANCHO, ALTO); ctx.closePath(); ctx.fill();
  // cafetos silueta con cerezas brillantes
  for (let x = 30; x < ANCHO; x += 92) {
    ctx.fillStyle = '#2c4a1e';
    ctx.beginPath(); ctx.ellipse(x, ALTO - 60, 34, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,110,80,0.85)';
    ctx.beginPath(); ctx.arc(x - 8, ALTO - 66, 2.6, 0, Math.PI * 2); ctx.arc(x + 10, ALTO - 56, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(12,20,8,0.35)';
  ctx.fillRect(0, 0, ANCHO, ALTO);

  // cerezas decorativas flanqueando el título
  dibujarCerezaGrande(140, 150, 30);
  dibujarCerezaGrande(830, 160, 34);

  textoSombra('CAFETAL', ANCHO / 2, 120, '800 84px Georgia, "Times New Roman", serif', '#f5e8c8', 'rgba(20,30,10,0.8)', 5);
  textoSombra('EN PIE', ANCHO / 2, 200, '800 84px Georgia, "Times New Roman", serif', '#ffd94a', 'rgba(20,30,10,0.8)', 5);
  textoSombra('« Diagnostica, siembra y cosecha »', ANCHO / 2, 242, '600 19px Georgia, serif', '#ffe9a8', 'rgba(0,0,0,0.6)', 2);

  panel(ANCHO / 2 - 268, 268, 536, 128, 0.82);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5e8c8'; ctx.font = '700 16px "Segoe UI"';
  ctx.fillText('← → correr      Espacio saltar', ANCHO / 2, 300);
  ctx.fillText('S sembrar mata      C inspeccionar', ANCHO / 2, 324);
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('1 Fungicida foliar · 2 Trampa con alcohol · 3 Poda sanitaria', ANCHO / 2, 350);
  ctx.fillStyle = '#b8cfa5'; ctx.font = '12.5px "Segoe UI"';
  ctx.fillText('La inspección con C revela qué plaga es y qué herramienta toca.', ANCHO / 2, 373);
  ctx.fillText('5 cerezas rojas = 1 semilla · El costal pesa al llenarse', ANCHO / 2, 390);

  // selector de vereda (1·2·3 o clic); bloqueo segun progreso (GDD: no se pueden saltar niveles)
  {
    const prog = progresoNiveles();
    for (let i = 0; i < 3; i++) {
      const cx = ANCHO / 2 - 264 + i * 176;
      const abierta = nivelDesbloqueado(i);
      const elegida = nivelIdx === i;
      panel(cx, 404, 168, 40, elegida ? 0.9 : 0.62);
      ctx.strokeStyle = elegida ? '#ffd94a' : 'rgba(245,232,200,0.25)';
      ctx.lineWidth = elegida ? 3 : 1.5;
      ctx.strokeRect(cx + 1.5, 405.5, 165, 37);
      const mejor = (prog.mejor && prog.mejor[i]) || 0;
      ctx.textAlign = 'center';
      ctx.fillStyle = !abierta ? '#7d8a72' : (elegida ? '#ffd94a' : '#f5e8c8');
      ctx.font = '700 13px "Segoe UI"';
      ctx.fillText(NIVELES[i].corto + (abierta ? '' : ' 🔒'), cx + 84, 421);
      ctx.fillStyle = abierta ? '#b8cfa5' : '#7d8a72';
      ctx.font = '600 11px "Segoe UI"';
      ctx.fillText(abierta ? (mejor > 0 ? 'Récord ' + mejor + '%' : 'Sin jugar') : (i === 1 ? 'Calidad ≥70% en V1' : 'Calidad ≥80% + bitácora en V2'), cx + 84, 437);
    }
  }

  const pulso = Math.sin(tiempo * 3.2) * 0.5 + 0.5;
  ctx.globalAlpha = 0.55 + 0.45 * pulso;
  textoSombra('— Pulsa ENTER para entrar a la vereda —', ANCHO / 2, 472, '800 21px "Segoe UI"', '#ffd94a');
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8a997a'; ctx.font = '10px "Segoe UI"'; ctx.textAlign = 'center';
  ctx.fillText('v1.00 · Capa 1 Vertical Slice · Diseño y evaluación de Sistemas Basados en Juego', ANCHO / 2, 506);
}

function dibujarFin() {
  dibujarFondo();
  dibujarSuelo();
  dibujarConfeti();
  ctx.fillStyle = 'rgba(10,18,8,0.7)';
  ctx.fillRect(0, 0, ANCHO, ALTO);

  const cal = inv.calidadFinal;
  if (inv.derrota) textoSombra('COSECHA FALLIDA', ANCHO / 2, 52, '800 28px Georgia, serif', '#ff9c8a');
  else textoSombra('TEMPORADA TERMINADA', ANCHO / 2, 52, '800 28px Georgia, serif', '#f5e8c8');

  // anillo de calidad con la taza
  const ax = ANCHO / 2, ay = 142, radio = 54;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.arc(ax, ay, radio, 0, Math.PI * 2); ctx.stroke();
  const colRing = cal >= 70 ? '#8ee08a' : (cal >= 40 ? '#ffd94a' : '#ff9c8a');
  ctx.strokeStyle = colRing; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(ax, ay, radio, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * cal) / 100); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#f5e8c8'; rr(ax - 20, ay - 12, 34, 17, 4); ctx.fill();
  ctx.strokeStyle = '#f5e8c8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(ax + 17, ay - 4, 6, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = '#5a4030'; rr(ax - 17, ay - 9, 28, 5, 2.5); ctx.fill();
  ctx.strokeStyle = 'rgba(245,232,200,0.7)'; ctx.lineWidth = 2;
  for (const off of [-6, 2, 9]) { ctx.beginPath(); ctx.moveTo(ax + off, ay - 16); ctx.quadraticCurveTo(ax + off + Math.sin(tiempo * 3 + off) * 3, ay - 23, ax + off, ay - 30); ctx.stroke(); }
  textoSombra(`${cal}%`, ax, ay + 30, '800 24px "Segoe UI"', colRing, 'rgba(0,0,0,0.7)', 2);
  ctx.fillStyle = '#b8cfa5'; ctx.font = '10px "Segoe UI"'; ctx.textAlign = 'center';
  ctx.fillText('calidad de taza', ax, ay + 46);

  // qué pasó con cada cereza: barra por causa + leyenda
  const d = inv.desglose || {};
  const total = cerezas.length;
  panel(ANCHO / 2 - 300, 214, 600, 124, 0.86);
  ctx.fillStyle = '#f5e8c8'; ctx.font = '700 13px "Segoe UI"'; ctx.textAlign = 'left';
  ctx.fillText(`Qué pasó con las ${total} cerezas de la vereda`, ANCHO / 2 - 282, 236);
  let bx = ANCHO / 2 - 282; const bw = 564, by = 246;
  for (const k of CAUSAS) {
    const n = d[k.id] || 0; if (!n) continue;
    const w = bw * n / total;
    ctx.fillStyle = k.color; ctx.fillRect(bx, by, Math.max(2, w - 2), 22);
    if (w > 18) { ctx.fillStyle = '#16210f'; ctx.font = '800 12px "Segoe UI"'; ctx.textAlign = 'center'; ctx.fillText(String(n), bx + (w - 2) / 2, by + 16); }
    bx += w;
  }
  ctx.font = '11.5px "Segoe UI"'; ctx.textAlign = 'left';
  let col = 0, fila = 0;
  for (const k of CAUSAS) {
    const n = d[k.id] || 0;
    const lx = ANCHO / 2 - 282 + col * 142, ly = 288 + fila * 20;
    ctx.fillStyle = k.color; ctx.fillRect(lx, ly - 9, 10, 10);
    ctx.fillStyle = n ? '#f5e8c8' : '#7d8a72'; ctx.fillText(`${k.nombre}: ${n}`, lx + 15, ly);
    col++; if (col === 4) { col = 0; fila++; }
  }
  panel(ANCHO / 2 - 300, 346, 600, 30, 0.85);
  ctx.fillStyle = '#f5e8c8'; ctx.font = '13px "Segoe UI"'; ctx.textAlign = 'center';
  ctx.fillText(`Plagas tratadas: ${inv.plagasTratadas}/${plagas.length}   ·   Semillas ganadas: ${inv.semillasGanadas}   ·   Récord: ${mejorCalidad()}%`, ANCHO / 2, 366);

  let rango;
  if (cal >= 90) rango = 'Taza de Excelencia — café de competencia';
  else if (cal >= 70) rango = 'Cosecha de especialidad — café de verdad';
  else if (cal >= 40) rango = 'Café pasable — la práctica hace al maestro';
  else rango = 'Cosecha fallida — se perdieron demasiadas cerezas… otra vuelta a la vereda';
  textoSombra(rango, ANCHO / 2, 410, '700 16px Georgia, serif', '#ffd94a');
  const pulso = Math.sin(tiempo * 3.2) * 0.5 + 0.5;
  ctx.globalAlpha = 0.55 + 0.45 * pulso;
  textoSombra('El abuelo: «' + (inv.derrota ? PISTAS_ABUELO.P09 : PISTAS_ABUELO.P10) + '»', ANCHO / 2, 444, 'italic 600 14px Georgia, serif', '#e8dcc0');
  textoSombra(inv.derrota ? '— Pulsa ENTER para repetir la vereda —' : '— Pulsa ENTER para jugar otra temporada —', ANCHO / 2, 484, '700 16px "Segoe UI"', '#f5e8c8');
  ctx.globalAlpha = 1;
}

// ---------- bucle principal ----------
let ultimo = 0;
function bucle(ts) {
  const dt = Math.min(0.033, (ts - ultimo) / 1000 || 0.016);
  ultimo = ts;
  tiempo += dt;
  if (bannerNivelT > 0) bannerNivelT -= dt;
  if (estado !== ultimoEstadoUi) {
    ultimoEstadoUi = estado;
    document.body.classList.toggle('en-titulo', estado === 'titulo');
    document.body.classList.toggle('en-fin', estado === 'fin');
  }
  actualizarMensajes(dt);

  ctx.clearRect(0, 0, ANCHO, ALTO);

  if (estado === 'titulo') {
    dibujarTitulo();
    dibujarViñeta();
    dibujarFade();
    if (consumir('1')) { nivelIdx = 0; cargarNivel(0); }
    if (consumir('2')) { if (nivelDesbloqueado(1)) { nivelIdx = 1; cargarNivel(1); } else sfx.error(); }
    if (consumir('3')) { if (nivelDesbloqueado(2)) { nivelIdx = 2; cargarNivel(2); } else sfx.error(); }
    if (consumir('enter')) { reiniciar(); estado = 'jugando'; fade = 1; bannerNivelT = 3; resetMensaje('¡A cosechar!'); }
    requestAnimationFrame(bucle);
    return;
  }

  if (estado === 'fin') {
    actualizarConfeti(dt);
    dibujarFin();
    dibujarViñeta();
    dibujarFade();
    if (consumir('enter')) { const repetir = inv.derrota; reiniciar(); estado = repetir ? 'jugando' : 'titulo'; }
    requestAnimationFrame(bucle);
    return;
  }

  if (!pausaBitacora) {
    actualizarTarabita(dt);
    actualizarJugador(dt);
    if (coop && jugador2) actualizarJugador(dt, jugador2, { izq: teclas['a'], der: teclas['d'], salto: teclas['w'] });
    actualizarCerezas(dt);
    actualizarPlagas(dt);
    actualizarCrisis(dt);
    actualizarHojas(dt);
    actualizarMatas(dt);
    recogerCerezas();
    if (coop && jugador2) recogerCerezas(jugador2);
    actualizarParticulas(dt);
    if (!REDUCED_MOTION && Math.random() < dt * 1.6 && particulas.length < 90) {
      particulas.push({ x: camX + Math.random() * ANCHO, y: 80 + Math.random() * 360, vx: 6 + Math.random() * 10, vy: -3 - Math.random() * 5, t: 0, vida: 3 + Math.random() * 2, color: '#ffe9a8', r: 1 + Math.random() * 1.4, gravedad: -2 });
    }
    if (nivelActual.lluvia > 0 && Math.random() < nivelActual.lluvia * 0.9 && particulas.length < 170) {
      const inten = Math.min(1, (0.35 + tiempo / 240) * nivelActual.lluvia * (crisis.activa ? 1.8 : 1));
      if (musica.lluviaGain) musica.lluviaGain.gain.setTargetAtTime(0.03 + 0.09 * inten, audio().currentTime, 0.4);
      const nGotas = inten > 0.6 ? 2 : 1;
      for (let i = 0; i < nGotas; i++) particulas.push({ x: camX + Math.random() * ANCHO, y: -8, vx: -70 - Math.random() * 30, vy: 520 + Math.random() * 120, t: 0, vida: 1.1, color: 'rgba(174,194,224,0.8)', r: 1.3, gravedad: 0 });
    }
    actualizarTextos(dt);
    revisarPistas();
    if (window.sincronizarHudHtml) window.sincronizarHudHtml();
    if (consumir('s')) sembrar();
    if (consumir('c')) inspeccionar();
    if (consumir('1')) usarHerramienta(1);
    if (consumir('2')) usarHerramienta(2);
    if (consumir('3')) usarHerramienta(3);
    if (coop && jugador2) {
      if (consumir('g')) sembrar(jugador2);
      if (consumir('h')) inspeccionar();
      if (consumir('4')) usarHerramienta(1);
      if (consumir('5')) usarHerramienta(2);
      if (consumir('6')) usarHerramienta(3);
    }
    if (consumir('enter')) depositarOTerminar();
    const centroX = (coop && jugador2) ? (jugador.x + jugador2.x) / 2 : jugador.x;
    const camObjetivo = Math.max(0, Math.min(ANCHO_NIVEL - ANCHO, centroX - 380 + jugador.dir * 70));
    camX += (camObjetivo - camX) * Math.min(1, 5 * dt);
  }

  dibujarFondo();
  dibujarSuelo();
  dibujarPlataformas();
  dibujarTarabita();
  for (const b of arbustosCereza) dibujarArbusto(b);
  dibujarCerezas();
  dibujarHojasCaidas();
  dibujarMatas();
  dibujarTolva();
  dibujarTolvaCampo();
  dibujarPlagas();
  dibujarJugador();
  if (coop && jugador2) dibujarJugador(jugador2);
  dibujarParticulas();
  dibujarTextos();
  dibujarPrimerPlano();
  dibujarIndicadores();
  dibujarHUD();
  dibujarBannerNivel();
  dibujarViñeta();
  dibujarFade();

  requestAnimationFrame(bucle);
}

reiniciar();
// hook de depuración visual: ?escena=juego&x=700 salta la portada y posiciona al jugador
try {
  const qs = (typeof window !== 'undefined' && window.location && window.location.search) || '';
  const params = new URLSearchParams(qs);
  const nv = Number(params.get('nivel') || 0);
  if (nv >= 1 && nv <= 3) { cargarNivel(nv - 1); reiniciar(); }
  if (params.get('coop') === '1') { coop = true; activarCoop(); }
  if (params.get('escena') === 'juego') estado = 'jugando';
  const px = Number(params.get('x') || 0);
  if (px) { jugador.x = Math.max(20, Math.min(ANCHO_NIVEL - 20, px)); camX = Math.max(0, Math.min(ANCHO_NIVEL - ANCHO, jugador.x - 380)); }
} catch (e) { /* entorno sin location */ }

// autotest web (?autotest=1): chequeos de datos/progreso sin pisar el guardado real
try {
  const qpAuto = new URLSearchParams(window.location.search);
  if (qpAuto.has('autotest')) {
    const resultados = [];
    const ok = (cond, nombre) => resultados.push((cond ? 'OK ' : 'FAIL ') + nombre);
    const conteos = NIVELES.map((nv) => nv.arbustos.reduce((s, a) => s + a.n, 0));
    ok(conteos[0] === 20 && conteos[1] === 24 && conteos[2] === 30, 'cerezas por vereda 20/24/30: ' + conteos.join('/'));
    ok(NIVELES[0].plagas.length === 4 && NIVELES[1].plagas.length === 5 && NIVELES[2].plagas.length === 7, 'plagas por vereda 4/5/7');
    ok(NIVELES.every((nv) => nv.plagas.filter((p) => p.jefe).length === 1), 'un jefe por vereda');
    ok(!!NIVELES[1].tarabita && !!NIVELES[2].tarabita && !NIVELES[0].tarabita, 'tarabita en V2/V3');
    const bakProg = localStorage.getItem('cafetal_progreso_v1');
    localStorage.setItem('cafetal_progreso_v1', JSON.stringify({ mejor: [75, 85, 0], bitacora: [true, true, false] }));
    ok(nivelDesbloqueado(1) && nivelDesbloqueado(2), 'desbloqueos V2/V3 con 75/85+bitacora');
    localStorage.setItem('cafetal_progreso_v1', JSON.stringify({ mejor: [0, 0, 0] }));
    ok(!nivelDesbloqueado(1) && !nivelDesbloqueado(2), 'bloqueo sin progreso');
    if (bakProg === null) localStorage.removeItem('cafetal_progreso_v1'); else localStorage.setItem('cafetal_progreso_v1', bakProg);
    const bakFinca = localStorage.getItem('cafetal_finca_v1');
    localStorage.setItem('cafetal_finca_v1', JSON.stringify({ puntos: 100, mejoras: { semilla: 1, costal: 1, velocidad: 1 } }));
    cargarNivel(0); reiniciar();
    ok(capacidadNivel === 12 && inv.semillas === 3, 'finca aplica costal+2 y semilla+1');
    if (bakFinca === null) localStorage.removeItem('cafetal_finca_v1'); else localStorage.setItem('cafetal_finca_v1', bakFinca);
    cargarFinca(); cargarNivel(0); reiniciar();
    const divAuto = document.createElement('div');
    divAuto.id = 'autotest-resultado';
    divAuto.style.cssText = 'color:#8ee08a;font:700 15px monospace;padding:14px 20px;background:#10180f;';
    divAuto.textContent = 'AUTOTEST WEB ' + (resultados.some((r) => r.indexOf('FAIL') === 0) ? 'FAIL' : 'PASS') + ' :: ' + resultados.join(' | ');
    document.body.appendChild(divAuto);
    console.log(divAuto.textContent);
  }
} catch (e) { console.log('AUTOTEST WEB ERROR', e && e.message); }

requestAnimationFrame(bucle);
