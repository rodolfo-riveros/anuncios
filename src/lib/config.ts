/**
 * Ajustes del sitio. Se administran en Panel → Ajustes y se guardan en MySQL;
 * aquí solo están los valores que se usan mientras la página carga.
 */
export interface Settings {
  ownerName: string;
  ownerPhone: string;
  adPrice: number;
  topPrice: number;
  /** Días que dura publicado un anuncio */
  adDays: number;
  /** Promoción: mientras esté activa todos los anuncios son gratis */
  promoOn: boolean;
  /** Último día de la promoción (AAAA-MM-DD) */
  promoEnd: string;
  /** Soles por dólar, para ordenar y filtrar por precio */
  usdRate: number;
  /** Ruta del logo subido; vacío = faro original */
  logo: string;
  /** Colores en #rrggbb */
  colorInk: string;
  colorBlue: string;
  colorY: string;
  colorBg: string;
}

/** Variable CSS que cambia cada color */
export const COLORES = [
  ['colorInk', '--ink', 'Principal (cabecera, bordes y texto)'],
  ['colorBlue', '--blue', 'Secundario (secciones y botones oscuros)'],
  ['colorY', '--y', 'Acento (botones y destacados)'],
  ['colorBg', '--bg', 'Fondo de la página'],
] as const;

export const DEFAULT_SETTINGS: Settings = {
  ownerName: 'Faro Central',
  ownerPhone: '984000555',
  adPrice: 5,
  topPrice: 3,
  adDays: 7,
  promoOn: true,
  promoEnd: '2027-03-15',
  usdRate: 3.75,
  logo: '',
  colorInk: '#001d3d',
  colorBlue: '#003566',
  colorY: '#ffc300',
  colorBg: '#eef3f9',
};

/** Número de ejemplo con el que se instala: el panel avisa mientras no se cambie */
export const PHONE_EJEMPLO = DEFAULT_SETTINGS.ownerPhone;

/** Ajustes vigentes: store.ts los reemplaza al recibir los datos del servidor */
export const cfg: Settings = { ...DEFAULT_SETTINGS };

const promoEndDate = (s: Settings) => {
  const [y, m, d] = s.promoEnd.split('-').map(Number);
  return new Date(y!, m! - 1, d!, 23, 59, 59);
};
export const promoActive = (s: Settings = cfg) => s.promoOn && Date.now() <= promoEndDate(s).getTime();
export const promoEndLabel = (s: Settings = cfg) =>
  promoEndDate(s).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
