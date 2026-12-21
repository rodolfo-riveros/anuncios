/**
 * Credenciales de PRUEBA del administrador (solo para la demo).
 *
 * ⚠ Esta comprobación ocurre en el navegador, así que NO es segura:
 * cualquiera que lea el código puede verla. Antes de publicar el sitio
 * hay que mover el login a un servidor (Supabase Auth, PHP con sesiones, etc.).
 */
export const DEMO_ADMIN = {
  user: 'admin',
  pass: 'pregon2026',
};

/** Datos por defecto del propietario (se pueden cambiar en Admin → Ajustes) */
export const DEFAULT_OWNER = {
  name: 'Faro Central',
  phone: '984000555',
};

/**
 * Lanzamiento: durante los primeros 3 meses TODOS los anuncios son gratis.
 * Después se cobra el precio normal (S/ 5 por 7 días). Las personas
 * desaparecidas y las mascotas perdidas son siempre gratis (ayuda social).
 */
export const LAUNCH_DATE = new Date(2026, 11, 15); // 15 dic 2026
export const PROMO_END = new Date(2027, 2, 15); // 15 mar 2027 (3 meses)
export const promoActive = (now = Date.now()) => now < PROMO_END.getTime();
