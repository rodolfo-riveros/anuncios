/** Tipos del dominio y catálogos (categorías y distritos) que llegan del servidor. */

/** Clave de la categoría; se crean y editan en Panel → Categorías */
export type CatKey = string;

export interface Category {
  key: CatKey;
  name: string;
  short: string;
  code: string;
  /** Texto grande para anuncios sin foto (empleos, servicios) */
  kicker: string;
  /** Palabra que sale en la cinta de "recién publicado" */
  tag: string;
  icon: string;
  /** Cómo se llama el precio: Precio, Sueldo, Recompensa… */
  priceLabel: string;
  /** Qué se muestra cuando no hay monto */
  priceNote: string;
  /** Siempre gratis: ayuda social (personas y mascotas perdidas) */
  free: boolean;
  /** El precio suele ser mensual */
  monthly: boolean;
  /** false = oculta en la portada y en los formularios */
  active: boolean;
}

export interface District {
  id: number;
  name: string;
  lat: number;
  lng: number;
  active: boolean;
}

/* Se llenan con aplicarCatalogo() antes de mostrar cualquier componente que los use */
export let CATEGORIES: Category[] = [];
export let DISTRICTS: District[] = [];
export let CAT: Record<CatKey, Category> = {};

export function aplicarCatalogo(categories: Category[], districts: District[]) {
  CATEGORIES = categories;
  DISTRICTS = districts;
  CAT = Object.fromEntries(categories.map((c) => [c.key, c]));
}

export const activeCategories = () => CATEGORIES.filter((c) => c.active);
export const activeDistricts = () => DISTRICTS.filter((d) => d.active);
export const districtByName = (name: string) => DISTRICTS.find((d) => d.name === name) ?? DISTRICTS[0]!;

export type Currency = 'PEN' | 'USD' | 'NONE';
/** pausado = oculto por el administrador (ej. tras un reporte) */
export type Status = 'activo' | 'pend' | 'vendido' | 'pausado';
export type PayMethod = 'yape' | 'plin' | 'tarjeta' | 'efectivo' | 'gratis';

export const PAY_NAME: Record<PayMethod, string> = {
  yape: 'Yape',
  plin: 'Plin',
  tarjeta: 'Tarjeta',
  efectivo: 'Efectivo',
  gratis: 'Cortesía',
};

export interface Ad {
  id: string;
  cat: CatKey;
  title: string;
  /** null = sin precio, se muestra priceNote */
  price: number | null;
  currency: Currency;
  priceSuffix: string;
  priceNote: string;
  desc: string;
  tags: string[];
  district: string;
  /** Sin `exact`, el servidor solo entrega al público una ubicación aproximada */
  lat: number;
  lng: number;
  exact: boolean;
  photos: string[];
  /** Descripción corta de cada foto (texto alternativo) */
  photoLabels: string[];
  createdAt: number;
  expiresAt: number;
  status: Status;
  top: boolean;
  /** Contacto del anunciante. `phone` llega vacío si el anuncio ya no está vigente */
  seller: { name: string; phone: string; since: number; verified: boolean };
  views: number;
  wa: number;
  /** Vistas de los últimos 7 días, por día de la semana (LUN..DOM). Solo en el panel */
  week: number[];
}

export type RequestStatus = 'nueva' | 'contactado' | 'publicada' | 'rechazada';

export interface AdRequest {
  id: string;
  createdAt: number;
  name: string;
  phone: string;
  cat: CatKey;
  title: string;
  desc: string;
  price: string;
  district: string;
  photos: string[];
  status: RequestStatus;
  note: string;
  adId: string | null;
}

export interface Report {
  id: string;
  adId: string;
  reason: string;
  detail: string;
  createdAt: number;
  resolved: boolean;
}

export const DAY = 86_400_000;
export const HOUR = 3_600_000;
export const MIN = 60_000;
