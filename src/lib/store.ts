import { useSyncExternalStore } from 'react';
import { cfg, COLORES, DEFAULT_SETTINGS, type Settings } from './config';
import { aplicarCatalogo, type Ad, type AdRequest, type Category, type District, type PayMethod, type Report, type RequestStatus, type Status } from './data';
import { url } from './format';
import type { CatFilter } from './search';
import { texto, type Textos } from './textos';

export type { Settings };

export interface SearchAlert {
  id: string;
  q: string;
  cat: CatFilter;
  district: string;
  createdAt: number;
  /** Última vez que el visitante revisó la alerta */
  seenAt: number;
}

export interface Payment {
  id: string;
  adId: string;
  concept: string;
  method: PayMethod;
  amount: number;
  at: number;
  op: string;
}

export interface Activity {
  at: number;
  text: string;
  kind: string;
}

/** Lo que entrega el servidor. Sin sesión de administrador, las listas privadas llegan vacías */
interface Datos {
  admin: string | null;
  settings: Settings;
  texts: Textos;
  categories: Category[];
  districts: District[];
  ads: Ad[];
  requests: AdRequest[];
  reports: Report[];
  payments: Payment[];
  activity: Activity[];
  hasDemo: boolean;
}

/** Lo que se guarda solo en el navegador del visitante */
interface Visitante {
  favs: string[];
  recent: string[];
  alerts: SearchAlert[];
}

export interface State extends Datos, Visitante {
  ready: boolean;
  error: string;
}

const API = url('/api/index.php');
const KEY_VISITANTE = 'faro:visitante';
/** Copia de textos y ajustes, para que no parpadee el texto original al cargar */
const KEY_CACHE = 'faro:sitio';

const VISITANTE: Visitante = { favs: [], recent: [], alerts: [] };
const INICIAL: State = {
  ready: false, error: '', admin: null, settings: DEFAULT_SETTINGS, texts: {}, categories: [], districts: [],
  ads: [], requests: [], reports: [], payments: [], activity: [], hasDemo: false, ...VISITANTE,
};

const listeners = new Set<() => void>();
const enNavegador = typeof window !== 'undefined';
let state: State = INICIAL;

function leer<T extends object>(key: string, base: T): T {
  try {
    return { ...base, ...(JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<T>) };
  } catch {
    return base;
  }
}

export const getState = () => state;

function commit(ch: Partial<State>) {
  state = { ...state, ...ch };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** El selector debe devolver una parte del estado tal cual (sin crear arrays nuevos) */
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state), () => sel(INICIAL));
}

/** Textos editables: const t = useT(); t('hero.titulo') */
export function useT() {
  const texts = useStore((s) => s.texts);
  const settings = useStore((s) => s.settings);
  return (k: string, extra?: Record<string, string>) => texto(texts, settings, k, extra);
}

export function toast(msg: string) {
  window.dispatchEvent(new CustomEvent('pregon:toast', { detail: msg }));
}

/* ---------- Comunicación con el servidor ---------- */

/** Pinta el sitio con los colores y el icono elegidos en Ajustes */
function pintar(s: Settings) {
  for (const [k, v] of COLORES) document.documentElement.style.setProperty(v, s[k]);
  if (s.logo) document.querySelector('link[rel=icon]')?.setAttribute('href', s.logo);
}

function aplicar(d: Datos) {
  pintar(d.settings);
  aplicarCatalogo(d.categories, d.districts);
  Object.assign(cfg, d.settings);
  try {
    localStorage.setItem(KEY_CACHE, JSON.stringify({ settings: d.settings, texts: d.texts }));
  } catch { /* sin espacio: solo es una copia */ }
  commit({ ...d, ready: true, error: '' });
}

const SIN_RED = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
/** Evita que una lectura lenta pise los datos de una acción más reciente */
let turno = 0;

export async function cargar() {
  const t = ++turno;
  try {
    const r = await fetch(API, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    const d = await r.json();
    if (t !== turno) return;
    if (!r.ok) commit({ error: d.error ?? SIN_RED });
    else aplicar(d as Datos);
  } catch {
    if (t === turno) commit({ error: SIN_RED });
  }
}

type Respuesta = { ok: true; id?: string; datos?: Datos } | { ok: false; error: string };

async function enviar(accion: string, datos: object): Promise<Respuesta> {
  try {
    const r = await fetch(`${API}?r=${accion}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Faro': '1' },
      body: JSON.stringify(datos),
      keepalive: accion === 'contar',
    });
    const d = (await r.json()) as Respuesta;
    if (d.ok && d.datos) {
      turno++;
      aplicar(d.datos);
    }
    if (r.status === 401 && accion !== 'entrar') commit({ admin: null });
    return d;
  } catch {
    return { ok: false, error: SIN_RED };
  }
}

/** Acción del panel: guarda, actualiza la pantalla y avisa el resultado */
async function accion(nombre: string, datos: object, listo = ''): Promise<boolean> {
  const r = await enviar(nombre, datos);
  if (!r.ok) toast(r.error);
  else if (listo) toast(listo);
  return r.ok;
}

/* ---------- Sesión de administrador ---------- */

export const isAdmin = () => state.admin !== null;

/** Devuelve el mensaje de error, o '' si ingresó */
export async function login(user: string, pass: string): Promise<string> {
  const r = await enviar('entrar', { user, pass });
  if (!r.ok) return r.error;
  await cargar();
  return isAdmin() ? '' : 'No se pudo iniciar la sesión. Revisa que tu navegador acepte cookies.';
}

export async function logout() {
  if (await accion('salir', {})) await cargar();
}

export async function saveAccount(d: { user: string; actual: string; nueva: string }) {
  const ok = await accion('cuenta', d, 'Datos de acceso guardados');
  if (ok) await cargar();
  return ok;
}

/* ---------- Anuncios ---------- */

export const getAd = (id: string) => state.ads.find((a) => a.id === id);

export interface AdInput {
  id?: string;
  requestId?: string;
  cat: string;
  title: string;
  price: number | null;
  currency: string;
  priceSuffix: string;
  priceNote: string;
  desc: string;
  tags: string[];
  photos: string[];
  district: string;
  lat: number;
  lng: number;
  exact: boolean;
  name: string;
  phone: string;
  verified: boolean;
  /** Solo al editar un anuncio ya publicado */
  expiresAt?: number;
  /** Solo al publicar */
  pay?: PayMethod | 'pendiente';
  op?: string;
  boost?: boolean;
}

/** Crea o edita. El cobro y la solicitud se registran en el mismo paso. Devuelve el código o null */
export async function saveAd(ad: AdInput): Promise<string | null> {
  const r = await enviar('anuncio.guardar', ad);
  if (!r.ok) toast(r.error);
  return r.ok ? r.id! : null;
}

export const setAdStatus = (id: string, status: Exclude<Status, 'pend'>, msg: string) => accion('anuncio.estado', { id, status }, msg);
export const renewAd = (id: string, method: PayMethod) => accion('anuncio.renovar', { id, method }, `Renovado por ${cfg.adDays} días`);
export const boostAd = (id: string, method: PayMethod) => accion('anuncio.destacar', { id, on: true, method }, 'Ahora sale destacado');
export const unboostAd = (id: string) => accion('anuncio.destacar', { id, on: false }, 'Ya no es destacado');
export const deleteAd = (id: string) => accion('anuncio.eliminar', { id }, 'Anuncio eliminado');

/* ---------- Solicitudes, reportes y pagos ---------- */

export async function addRequest(r: Pick<AdRequest, 'name' | 'phone' | 'cat' | 'title' | 'desc' | 'price' | 'district' | 'photos'> & { web: string }) {
  const x = await enviar('solicitud', r);
  if (!x.ok) toast(x.error);
  return x.ok ? x.id! : null;
}

export const setRequestStatus = (id: string, status: RequestStatus, note?: string, msg = '') =>
  accion('solicitud.estado', { id, status, ...(note === undefined ? {} : { note }) }, msg);
export const deleteRequest = (id: string) => accion('solicitud.eliminar', { id }, 'Solicitud eliminada');

export const addReport = (id: string, reason: string, detail: string) =>
  accion('reporte', { id, reason, detail }, texto(state.texts, state.settings, 'det.gracias'));
export const resolveReport = (id: string, msg: string) => accion('reporte.resolver', { id }, msg);
export const deleteReport = (id: string) => accion('reporte.eliminar', { id }, 'Reporte eliminado');

export const addPayment = (p: { concept: string; method: PayMethod; amount: number; op: string }) => accion('pago.agregar', p, 'Pago registrado');
export const deletePayment = (id: string) => accion('pago.eliminar', { id }, 'Pago eliminado');

/* ---------- Configuración ---------- */

export const saveSettings = (s: Settings) => accion('ajustes', s, 'Ajustes guardados');
export const saveTexts = (textos: Textos) => accion('textos', { textos }, 'Textos guardados');
export const saveCategories = (lista: Category[]) => accion('categorias', { lista }, 'Categorías guardadas');
export const saveDistricts = (lista: District[]) => accion('distritos', { lista }, 'Distritos guardados');
export const deleteDemo = () => accion('demo.eliminar', {}, 'Datos de ejemplo eliminados');

/* ---------- Visitantes (solo en este navegador) ---------- */

function visitante(ch: Partial<Visitante>) {
  const v: Visitante = { favs: state.favs, recent: state.recent, alerts: state.alerts, ...ch };
  try {
    localStorage.setItem(KEY_VISITANTE, JSON.stringify(v));
  } catch { /* navegación privada: queda solo en memoria */ }
  commit(v);
}

export const toggleFav = (id: string) =>
  visitante({ favs: state.favs.includes(id) ? state.favs.filter((f) => f !== id) : [id, ...state.favs] });

export function trackView(id: string) {
  visitante({ recent: [id, ...state.recent.filter((r) => r !== id)].slice(0, 8) });
  if (!isAdmin()) void enviar('contar', { id, tipo: 'vista' });
}

export function trackWa(id: string) {
  if (!isAdmin()) void enviar('contar', { id, tipo: 'wa' });
}

export function addAlert(a: Pick<SearchAlert, 'q' | 'cat' | 'district'>) {
  const now = Date.now();
  visitante({ alerts: [{ ...a, id: now.toString(36), createdAt: now, seenAt: now }, ...state.alerts] });
}

export const removeAlert = (id: string) => visitante({ alerts: state.alerts.filter((a) => a.id !== id) });
export const markAlertSeen = (id: string) =>
  visitante({ alerts: state.alerts.map((a) => (a.id === id ? { ...a, seenAt: Date.now() } : a)) });

/* ---------- Arranque ---------- */

if (enNavegador) {
  const cache = leer<{ settings?: Settings; texts?: Textos }>(KEY_CACHE, {});
  state = {
    ...INICIAL,
    ...leer(KEY_VISITANTE, VISITANTE),
    settings: { ...DEFAULT_SETTINGS, ...cache.settings },
    texts: cache.texts ?? {},
  };
  Object.assign(cfg, state.settings);
  pintar(state.settings);
  localStorage.removeItem('pregon:v3'); // datos de la antigua demo
  window.addEventListener('storage', (e) => {
    if (e.key === KEY_VISITANTE) commit(leer(KEY_VISITANTE, VISITANTE));
  });
  void cargar();
}
