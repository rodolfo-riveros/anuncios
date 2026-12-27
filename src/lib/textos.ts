import { promoActive, promoEndLabel, type Settings } from './config';

/**
 * Todos los textos editables del sitio (Panel → Textos).
 * Aquí está el texto original; en MySQL solo se guardan los que el administrador cambió.
 *
 * tipo 'lista' = un elemento por línea. Con `par`, cada línea es "Título | Descripción".
 * Las claves terminadas en _promo reemplazan a la normal mientras dure la promoción.
 */
export interface Texto {
  k: string;
  label: string;
  base: string;
  tipo?: 'largo' | 'lista';
  par?: boolean;
}

/** Este grupo se edita en Panel → WhatsApp */
export const GRUPO_WA = 'Mensajes de WhatsApp a tus clientes';

export const GRUPOS: { titulo: string; nota?: string; textos: Texto[] }[] = [
  {
    titulo: 'Marca y menú',
    textos: [
      { k: 'marca.nombre', label: 'Nombre junto al logo', base: 'FARO CENTRAL' },
      { k: 'marca.lema', label: 'Lema bajo el nombre', base: 'LA LUZ QUE MUEVE EL MERCADO' },
      { k: 'menu.explorar', label: 'Menú: explorar', base: 'Explorar' },
      { k: 'menu.como', label: 'Menú: cómo funciona', base: 'Cómo funciona' },
      { k: 'menu.anunciate', label: 'Menú: anúnciate', base: 'Anúnciate' },
      { k: 'menu.boton', label: 'Botón amarillo', base: 'Anúnciate · S/ {precio}' },
      { k: 'menu.boton_promo', label: 'Botón amarillo (en promoción)', base: 'Anúnciate gratis' },
    ],
  },
  {
    titulo: 'Portada',
    textos: [
      { k: 'seo.titulo', label: 'Título de la pestaña del navegador', base: 'Faro Central — La luz que mueve el mercado' },
      { k: 'seo.descripcion', label: 'Descripción para Google y al compartir el enlace', tipo: 'largo', base: 'Lo que se vende, se busca y se ofrece en el Valle Sagrado. Publica tu anuncio con fotos, mapa y contacto directo por WhatsApp. Personas y mascotas perdidas, siempre gratis.' },
      { k: 'hero.lema', label: 'Frase sobre el título', base: 'La luz que mueve el mercado' },
      { k: 'hero.zona', label: 'Zona', base: 'URUBAMBA · VALLE SAGRADO · CUSCO' },
      { k: 'hero.titulo', label: 'Título principal', base: 'Lo que se vende, se busca y se ofrece en el Valle.' },
      { k: 'hero.buscar', label: 'Ejemplo dentro del buscador', base: 'Terreno en Yucay, perro perdido, mesero…' },
      { k: 'promo.titulo', label: 'Cuadro de precio: título', base: 'TU ANUNCIO AQUÍ' },
      { k: 'promo.titulo_promo', label: 'Cuadro de precio: título (en promoción)', base: 'LANZAMIENTO · GRATIS HASTA EL {fin_promo}' },
      { k: 'promo.lista', label: 'Cuadro de precio: ventajas', tipo: 'lista', base: 'Hasta 10 fotos en galería\nUbicación en el mapa\nTe escriben directo a tu WhatsApp\nPersonas y mascotas perdidas: ¡siempre gratis!' },
      { k: 'promo.lista_promo', label: 'Cuadro de precio: ventajas (en promoción)', tipo: 'lista', base: 'Los primeros 3 meses todo es gratis\nUbicación en el mapa\nTe escriben directo a tu WhatsApp\nPersonas y mascotas perdidas: ¡siempre gratis!' },
      { k: 'promo.boton', label: 'Cuadro de precio: botón', base: 'Quiero anunciar' },
    ],
  },
  {
    titulo: 'Cómo funciona',
    textos: [
      { k: 'como.titulo', label: 'Título', base: 'Anúnciate en 3 pasos.' },
      { k: 'como.resaltado', label: 'Título: parte en amarillo', base: 'Sin comisiones.' },
      { k: 'como.pasos', label: 'Pasos', tipo: 'lista', par: true, base: 'Envíanos tu anuncio | Llena el formulario y se abre WhatsApp con tu solicitud lista para enviar.\nCoordinamos contigo | Te escribimos para confirmar los detalles y la ubicación en el mapa.\nLo publicamos por S/ {precio} | Coordinas el pago por WhatsApp y tu anuncio queda publicado {dias} días. Sale en menos de 2 horas.' },
      { k: 'como.pasos_promo', label: 'Pasos (en promoción)', tipo: 'lista', par: true, base: 'Envíanos tu anuncio | Llena el formulario y se abre WhatsApp con tu solicitud lista para enviar.\nCoordinamos contigo | Te escribimos para confirmar los detalles y la ubicación en el mapa.\nLo publicamos: gratis en el lanzamiento | Los primeros 3 meses todos los anuncios son gratis. Luego S/ {precio} por {dias} días, coordinando el pago por WhatsApp. Sale en menos de 2 horas.' },
      { k: 'como.nota', label: 'Nota junto al botón', base: '¿Persona o mascota perdida? Publicar es siempre gratis.' },
    ],
  },
  {
    titulo: 'Página Anúnciate',
    textos: [
      { k: 'anun.kicker', label: 'Texto sobre el título', base: 'ANÚNCIATE EN FARO CENTRAL' },
      { k: 'anun.titulo', label: 'Título', base: 'Tú nos cuentas, nosotros lo publicamos.' },
      { k: 'anun.intro', label: 'Introducción', tipo: 'largo', base: 'Llena tus datos y envíanos la solicitud por WhatsApp. Revisamos tu anuncio, coordinamos contigo por ese mismo chat y lo publicamos en menos de 2 horas. Así cuidamos que no haya estafas ni anuncios falsos.' },
      { k: 'anun.permiso', label: 'Autorización que marca el cliente', tipo: 'largo', base: 'Acepto que {negocio} me contacte por WhatsApp para publicar mi anuncio y muestre mi número en él.' },
      { k: 'anun.ventajas', label: 'Qué incluye', tipo: 'lista', base: 'Hasta 10 fotos y mapa\nBotón directo a tu WhatsApp\nDestacado: +S/ {destacado}\nPersonas y mascotas perdidas: siempre gratis' },
      { k: 'anun.pasos', label: 'Cómo funciona', tipo: 'lista', base: 'Llenas tus datos y envías la solicitud por WhatsApp.\nCoordinamos el pago por ese mismo chat.\nPublicamos tu anuncio y te enviamos el enlace.' },
      { k: 'anun.pasos_promo', label: 'Cómo funciona (en promoción)', tipo: 'lista', base: 'Llenas tus datos y envías la solicitud por WhatsApp.\nConfirmamos los detalles por ese mismo chat.\nPublicamos tu anuncio gratis y te enviamos el enlace.' },
      { k: 'anun.form', label: 'Título del formulario', base: 'Datos de tu anuncio' },
      { k: 'anun.datos', label: 'Título: datos de contacto', base: 'Tus datos de contacto' },
      { k: 'anun.boton', label: 'Botón principal', base: 'Enviar por WhatsApp' },
      { k: 'anun.ayuda', label: 'Botón de ayuda', base: 'Tengo una duda' },
      { k: 'anun.ayuda_mensaje', label: 'Mensaje del botón de ayuda', base: 'Hola, quiero publicar un anuncio en {negocio}. ¿Me pueden ayudar?' },
      { k: 'anun.mensaje', label: 'Mensaje con la solicitud', tipo: 'largo', base: 'Hola, soy {cliente}. Quiero publicar este anuncio en {negocio}:\n\n*{titulo}*\n{categoria} · {distrito}\nPrecio: {monto}\n{descripcion}\n\nSolicitud {codigo}. ¿Cómo hago el pago?' },
      { k: 'anun.mensaje_gratis', label: 'Mensaje con la solicitud (si es gratis)', tipo: 'largo', base: 'Hola, soy {cliente}. Quiero publicar este anuncio en {negocio}:\n\n*{titulo}*\n{categoria} · {distrito}\nPrecio: {monto}\n{descripcion}\n\nSolicitud {codigo}.' },
      { k: 'anun.listo', label: 'Al enviar: título', base: 'Falta un paso: envíalo por WhatsApp' },
      { k: 'anun.listo_texto', label: 'Al enviar: texto', tipo: 'largo', base: 'Guardamos tus datos y fotos. Si WhatsApp no se abrió solo, toca el botón verde y envía el mensaje: por ese chat confirmamos todo.' },
      { k: 'anun.social', label: 'Cuadro de precio: ayuda social', base: 'AYUDA SOCIAL · SIEMPRE GRATIS' },
      { k: 'anun.precio', label: 'Cuadro de precio: normal', base: 'PRECIO ÚNICO' },
      { k: 'anun.como', label: 'Título: cómo funciona', base: 'CÓMO FUNCIONA' },
      { k: 'anun.horario', label: 'Horario de atención', base: 'Atención: lunes a sábado de 8 am a 8 pm · WhatsApp {whatsapp}' },
    ],
  },
  {
    titulo: 'Detalle del anuncio',
    textos: [
      { k: 'det.wa', label: 'Botón de WhatsApp', base: 'Escribir por WhatsApp' },
      { k: 'det.llamar', label: 'Botón de llamar', base: 'Llamar' },
      { k: 'det.compartir', label: 'Botón de compartir', base: 'Compartir anuncio' },
      { k: 'det.mensaje', label: 'Mensaje que el comprador envía al anunciante', tipo: 'largo', base: 'Hola {cliente}, vi tu anuncio en {negocio}: "{titulo}" ({monto}). ¿Sigue disponible? {enlace}' },
      { k: 'det.descripcion', label: 'Título: descripción', base: 'Descripción' },
      { k: 'det.ubicacion', label: 'Título: ubicación', base: 'Ubicación' },
      { k: 'det.mapa', label: 'Botón del mapa', base: 'Abrir en Google Maps' },
      { k: 'det.exacto', label: 'Mapa: punto exacto', base: 'PUNTO EXACTO' },
      { k: 'det.aprox', label: 'Mapa: zona aproximada', base: 'ZONA APROXIMADA' },
      { k: 'det.verificado', label: 'Contacto verificado', base: 'Contacto verificado por {negocio}' },
      { k: 'det.revisado', label: 'Anuncio revisado', base: 'Anuncio revisado por {negocio}' },
      { k: 'det.comunitario', label: 'Anuncio de ayuda social', base: 'Anuncio comunitario gratuito' },
      { k: 'det.cerrado', label: 'Aviso: anuncio cerrado', base: 'Este anuncio ya fue cerrado por su autor.' },
      { k: 'det.vencido', label: 'Aviso: anuncio vencido', base: 'Este anuncio ya no está vigente.' },
      { k: 'det.noexiste', label: 'Aviso: no existe', base: 'Este anuncio no existe o fue eliminado.' },
      { k: 'det.parecidos', label: 'Título: parecidos', base: 'Parecidos en el Valle' },
      { k: 'det.reportar', label: 'Botón de reportar', base: 'Reportar anuncio' },
      { k: 'det.gracias', label: 'Mensaje tras reportar', base: 'Gracias. Revisaremos el anuncio en menos de 24 h.' },
      { k: 'det.consejos', label: 'Enlace a consejos', base: 'Más consejos de seguridad' },
      { k: 'det.seguro_titulo', label: 'Cuadro de seguridad: título', base: 'Trata seguro' },
      { k: 'det.seguro', label: 'Cuadro de seguridad: texto', tipo: 'largo', base: 'Visita el lugar antes de pagar. Nunca envíes adelantos por Yape a desconocidos. Pide ver los documentos originales.' },
      { k: 'det.motivos', label: 'Motivos para reportar', tipo: 'lista', base: 'Es una estafa o pide adelantos\nInformación falsa o engañosa\nYa se vendió / no está disponible\nContenido ofensivo\nOtro motivo' },
    ],
  },
  {
    titulo: 'Ventana de ayuda social',
    textos: [
      { k: 'social.kicker', label: 'Texto sobre el título', base: 'AYUDA SOCIAL · COMPARTE Y AYUDA' },
      { k: 'social.titulo', label: 'Título', base: '¿Los has visto?' },
      { k: 'social.info', label: 'Botón: tengo información', base: 'Tengo información' },
      { k: 'social.mensaje', label: 'Mensaje de quien tiene información', tipo: 'largo', base: 'Hola, vi en {negocio} el aviso "{titulo}". Tengo información que puede ayudar.' },
      { k: 'social.todos', label: 'Botón: ver todos', base: 'Ver todos' },
      { k: 'social.reportar', label: 'Botón: reportar', base: 'Reportar una pérdida · Gratis' },
      { k: 'social.texto', label: 'Mensaje', base: 'Un dato tuyo puede ayudar a una familia.' },
    ],
  },
  {
    titulo: 'Seguridad y términos',
    textos: [
      { k: 'seg.kicker', label: 'Texto sobre el título', base: 'TRATA SEGURO' },
      { k: 'seg.titulo', label: 'Título', base: 'Compra y vende sin sustos.' },
      { k: 'seg.consejos', label: 'Consejos', tipo: 'lista', par: true, base: 'Visita antes de pagar | Mira el terreno, el vehículo o el cuarto en persona. Ve acompañado y de día.\nNunca envíes adelantos | Desconfía si te piden un Yape o Plin "para separar". Paga solo al recibir.\nRevisa los documentos | Pide la partida registral en SUNARP, la tarjeta de propiedad o el contrato original.\nHabla por WhatsApp | Mantén la conversación en un solo lugar para tener constancia de lo acordado.\nSi suena demasiado bueno… | Precios muy por debajo del mercado suelen ser estafas. Repórtalo con un clic.\nMascotas perdidas | No pagues recompensas por adelantado. Pide una foto o video actual del animal.' },
      { k: 'seg.terminos_titulo', label: 'Título de los términos', base: 'Términos de uso' },
      { k: 'seg.volver', label: 'Botón para volver', base: 'Volver a los anuncios' },
      { k: 'seg.terminos', label: 'Términos de uso', tipo: 'largo', base: '{negocio} es un tablón de anuncios: no participamos en las ventas ni cobramos comisión. Cada anunciante es responsable de lo que publica. Retiramos anuncios reportados que sean engañosos, ofensivos o ilegales. El pago de S/ {precio} cubre {dias} días de publicación (personas desaparecidas y mascotas perdidas siempre gratis) y no es reembolsable una vez publicado el anuncio.' },
      { k: 'seg.terminos_promo', label: 'Términos de uso (en promoción)', tipo: 'largo', base: '{negocio} es un tablón de anuncios: no participamos en las ventas ni cobramos comisión. Cada anunciante es responsable de lo que publica. Retiramos anuncios reportados que sean engañosos, ofensivos o ilegales. El pago de S/ {precio} cubre {dias} días de publicación (gratis hasta el {fin_promo}; personas desaparecidas y mascotas perdidas siempre gratis) y no es reembolsable una vez publicado el anuncio.' },
    ],
  },
  {
    titulo: 'Buscador y lista de anuncios',
    textos: [
      { k: 'exp.buscar', label: 'Botón buscar', base: 'Buscar' },
      { k: 'exp.lugar', label: 'Opción: todos los lugares', base: 'Toda la provincia' },
      { k: 'exp.tip', label: 'Ayuda del teclado', base: 'Tip: presiona / para buscar desde cualquier parte.' },
      { k: 'exp.dias', label: 'Duración junto al precio', base: 'por {dias} días' },
      { k: 'exp.todo', label: 'Categoría: todo', base: 'Todo' },
      { k: 'exp.social', label: 'Categoría: ayuda social', base: 'Ayuda social' },
      { k: 'exp.recientes', label: 'Título: vistos recientemente', base: 'VISTOS RECIENTEMENTE' },
      { k: 'exp.nuevo', label: 'Cinta: nuevo', base: 'NUEVO' },
      { k: 'exp.titulo', label: 'Título de la lista', base: 'Todos los anuncios' },
      { k: 'exp.titulo_social', label: 'Título de ayuda social', base: 'Ayuda social: personas y mascotas perdidas' },
      { k: 'exp.filtros', label: 'Botón filtros', base: 'Filtros' },
      { k: 'exp.fotos', label: 'Filtro: con fotos', base: 'Solo con fotos' },
      { k: 'exp.limpiar', label: 'Botón limpiar', base: 'Limpiar' },
      { k: 'exp.avisame', label: 'Botón de alerta', base: 'Avísame de nuevos' },
      { k: 'exp.alerta', label: 'Botón de alerta activa', base: 'Alerta activa' },
      { k: 'exp.vacio', label: 'Sin resultados', base: 'No encontramos anuncios con esos filtros.' },
      { k: 'exp.ver', label: 'Botón ver todos', base: 'Ver todos' },
      { k: 'exp.publica', label: 'Botón publicar', base: 'Publica lo que buscas' },
      { k: 'exp.mas', label: 'Botón ver más', base: 'Ver más anuncios' },
      { k: 'exp.destacado', label: 'Sello de destacado', base: '★ DESTACADO' },
    ],
  },
  {
    titulo: 'Guardados y menú del celular',
    textos: [
      { k: 'gua.titulo', label: 'Título', base: 'Lo que te interesa' },
      { k: 'gua.guardados', label: 'Pestaña guardados', base: 'Guardados' },
      { k: 'gua.alertas', label: 'Pestaña alertas', base: 'Alertas' },
      { k: 'gua.nota', label: 'Nota', base: 'Se guardan solo en este dispositivo, no necesitas cuenta.' },
      { k: 'gua.vacio', label: 'Sin guardados', base: 'Aún no guardas anuncios. Toca el corazón en cualquier anuncio para tenerlo a mano.' },
      { k: 'gua.explorar', label: 'Botón explorar', base: 'Explorar anuncios' },
      { k: 'gua.gone', label: 'Título: no disponibles', base: 'YA NO DISPONIBLES' },
      { k: 'gua.ayuda', label: 'Ayuda de alertas', base: 'Haz una búsqueda en la portada y toca “Avísame de nuevos”. Aquí verás cuántos anuncios nuevos coinciden.' },
      { k: 'gua.sinalertas', label: 'Sin alertas', base: 'No tienes alertas todavía.' },
      { k: 'gua.crear', label: 'Botón crear alerta', base: 'Crear una alerta' },
      { k: 'nav.inicio', label: 'Menú del celular: inicio', base: 'Inicio' },
      { k: 'nav.buscar', label: 'Menú del celular: buscar', base: 'Buscar' },
    ],
  },
  {
    titulo: 'Página no encontrada',
    textos: [
      { k: 'e404.titulo', label: 'Título', base: 'Esta página se perdió.' },
      { k: 'e404.texto', label: 'Texto', base: 'La página que buscas no existe o fue retirada.' },
      { k: 'e404.boton', label: 'Botón', base: 'Ver anuncios' },
    ],
  },
  {
    titulo: 'Pie de página',
    textos: [
      { k: 'pie.frase', label: 'Frase', base: '“La luz que mueve el mercado”' },
      { k: 'pie.consejos', label: 'Enlace: consejos', base: 'Consejos de seguridad' },
      { k: 'pie.terminos', label: 'Enlace: términos', base: 'Términos' },
      { k: 'pie.contacto', label: 'Enlace: contacto por WhatsApp', base: 'Contacto por WhatsApp' },
      { k: 'pie.mensaje', label: 'Mensaje al tocar Contacto', base: 'Hola, quiero información sobre {negocio}.' },
      { k: 'pie.lugar', label: 'Lugar', base: 'Hecho en Urubamba, Cusco' },
    ],
  },
  {
    titulo: GRUPO_WA,
    nota: 'Aquí también puedes usar {cliente}, {titulo} y {codigo}. En “anuncio publicado”: {enlace} y {vence}. En “por vencer”: {estado}.',
    textos: [
      { k: 'wa.social', label: 'Solicitud de ayuda social', tipo: 'largo', base: 'Hola {cliente}, somos {negocio}. Recibimos tu solicitud {codigo} ("{titulo}"). Los anuncios de personas desaparecidas y mascotas perdidas son gratis (ayuda social), lo publicamos en unos minutos. ¡Ojalá aparezca pronto!' },
      { k: 'wa.gratis', label: 'Solicitud en promoción', tipo: 'largo', base: 'Hola {cliente}, somos {negocio}. Recibimos tu solicitud {codigo} ("{titulo}"). Por nuestro lanzamiento tu anuncio es GRATIS por {dias} días (promoción válida hasta el {fin_promo}). Lo publicamos en unos minutos.' },
      { k: 'wa.cobro', label: 'Solicitud con cobro', tipo: 'largo', base: 'Hola {cliente}, somos {negocio}. Recibimos tu solicitud {codigo} ("{titulo}"). Para publicarlo por {dias} días el costo es S/ {precio}. Respóndenos por aquí y te indicamos cómo pagar. ¿Deseas también destacarlo por S/ {destacado} más?' },
      { k: 'wa.publicado', label: 'Anuncio publicado', tipo: 'largo', base: 'Hola {cliente}, ¡tu anuncio ya está publicado en {negocio}! 🎉\n"{titulo}"\n{enlace}\nEstará visible hasta el {vence}.' },
      { k: 'wa.vence', label: 'Anuncio por vencer', tipo: 'largo', base: 'Hola {cliente}, tu anuncio "{titulo}" en {negocio} {estado}. ¿Deseas renovarlo por S/ {precio} y {dias} días más?' },
      { k: 'wa.vence_promo', label: 'Anuncio por vencer (en promoción)', tipo: 'largo', base: 'Hola {cliente}, tu anuncio "{titulo}" en {negocio} {estado}. ¿Deseas renovarlo gratis por {dias} días más?' },
    ],
  },
];

export const BASE: Record<string, string> = Object.fromEntries(GRUPOS.flatMap((g) => g.textos).map((t) => [t.k, t.base]));

export type Textos = Record<string, string>;

/** Texto final: elige la versión de promoción si corresponde y reemplaza las {variables} */
export function texto(textos: Textos, s: Settings, k: string, extra: Record<string, string> = {}): string {
  const clave = `${k}_promo` in BASE && promoActive(s) ? `${k}_promo` : k;
  const vars: Record<string, string> = {
    negocio: s.ownerName,
    precio: String(s.adPrice),
    destacado: String(s.topPrice),
    dias: String(s.adDays),
    whatsapp: s.ownerPhone.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3'),
    fin_promo: promoEndLabel(s),
    ...extra,
  };
  return (textos[clave] ?? BASE[clave] ?? '').replace(/\{(\w+)\}/g, (m, v: string) => vars[v] ?? m);
}

export const lineas = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);
/** "Título | Descripción" por línea */
export const pares = (s: string) =>
  lineas(s).map((l) => {
    const i = l.indexOf('|');
    return i < 0 ? ([l, ''] as const) : ([l.slice(0, i).trim(), l.slice(i + 1).trim()] as const);
  });
