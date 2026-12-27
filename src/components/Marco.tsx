import { useEffect } from 'react';
import { url, waLink } from '../lib/format';
import { useStore, useT } from '../lib/store';
import { pares } from '../lib/textos';
import Icon from './Icon';
import LogoMark from './LogoMark';

/* Partes fijas de la página con textos editables. Se generan con el texto original
   y se actualizan en el navegador con lo que haya guardado el administrador. */

export function Marca({ size = 52, font = 26 }: { size?: number; font?: number }) {
  const t = useT();
  const negocio = useStore((s) => s.settings.ownerName);
  return (
    <a href={url('/')} className="logo" aria-label={`${negocio}, inicio`}>
      <span className="logo-mark" style={{ width: size, height: size }}><LogoMark /></span>
      <span className="logo-words">
        <span className="logo-txt" style={font === 26 ? undefined : { fontSize: font }}>{t('marca.nombre')}</span>
        <span className="logo-sub">{t('marca.lema')}</span>
      </span>
    </a>
  );
}

export function Menu({ active }: { active: string }) {
  const t = useT();
  const cur = (k: string) => (active === k ? 'page' : undefined);
  return (
    <nav className="navl" aria-label="Principal">
      <a href={url('/')} aria-current={cur('explorar')}>{t('menu.explorar')}</a>
      <a href={url('/#como')}>{t('menu.como')}</a>
      <a href={url('/anunciate')} aria-current={cur('anunciate')}>{t('menu.anunciate')}</a>
    </nav>
  );
}

export function BotonAnunciate() {
  const t = useT();
  return (
    <a href={url('/anunciate')} className="btn-y wobble hide-m">
      <Icon name="plus" size={20} stroke={3} />
      {t('menu.boton')}
    </a>
  );
}

/** Pone el nombre del negocio en el título de la pestaña */
export function Titulo({ portada }: { portada: boolean }) {
  const t = useT();
  const negocio = useStore((s) => s.settings.ownerName);
  const seo = t('seo.titulo');
  useEffect(() => {
    document.title = portada ? seo : document.title.replace('Faro Central', negocio);
  }, [seo, negocio]);
  return null;
}

export function Pie() {
  const t = useT();
  const phone = useStore((s) => s.settings.ownerPhone);
  return (
    <div className="wrap ftr-in">
      <Marca size={40} font={20} />
      <a href={url('/#como')}>{t('menu.como')}</a>
      <a href={url('/seguridad')}>{t('pie.consejos')}</a>
      <a href={url('/seguridad#terminos')}>{t('pie.terminos')}</a>
      <a href={waLink(phone, t('pie.mensaje'))} target="_blank" rel="noopener">{t('pie.contacto')}</a>
      <span style={{ flex: '1 1 20px' }} />
      <span style={{ fontWeight: 800, fontStyle: 'italic', color: 'var(--y)' }}>{t('pie.frase')}</span>
      <span className="mono" style={{ fontSize: 13 }}>{t('pie.lugar')}</span>
      <a href={url('/admin')} className="mono" style={{ fontSize: 12, color: '#9fb3c8' }}>Admin</a>
    </div>
  );
}

/** Barra inferior del celular */
export function MenuMovil({ active }: { active: string }) {
  const t = useT();
  const cur = (k: string) => (active === k ? 'page' : undefined);
  return (
    <nav className="mnav" aria-label="Navegación">
      <a href={url('/')} aria-current={cur('explorar')}><Icon name="home" size={24} />{t('nav.inicio')}</a>
      <a href={url('/?buscar=1')}><Icon name="search" size={24} />{t('nav.buscar')}</a>
      <a href={url('/anunciate')} className="fab" aria-label={t('menu.anunciate')}><Icon name="plus" size={30} stroke={3} /></a>
      <a href={url('/guardados')} aria-current={cur('guardados')}><Icon name="heart" size={24} />{t('gua.guardados')}</a>
      <a href={url('/guardados?s=alertas')}><Icon name="bell" size={24} />{t('gua.alertas')}</a>
    </nav>
  );
}

export function NoEncontrada() {
  const t = useT();
  return (
    <section className="wrap" style={{ paddingTop: 80, paddingBottom: 96, display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'flex-start' }}>
      <span className="stamp" style={{ fontSize: 140, fontWeight: 900, lineHeight: 0.85, letterSpacing: '-0.05em', background: 'var(--y)', border: '3px solid var(--ink)', boxShadow: '8px 8px 0 var(--ink)', padding: '10px 24px' }}>404</span>
      <h1 style={{ fontSize: 48, fontWeight: 900, letterSpacing: '-0.03em' }}>{t('e404.titulo')}</h1>
      <p style={{ fontSize: 18 }}>{t('e404.texto')}</p>
      <a href={url('/')} className="btn-y">{t('e404.boton')}</a>
    </section>
  );
}

export function ComoFunciona() {
  const t = useT();
  const pasos = pares(t('como.pasos'));
  return (
    <div className="wrap" style={{ paddingTop: 64, paddingBottom: 64 }}>
      <h2 style={{ margin: '0 0 36px', fontSize: 'clamp(36px,4vw,56px)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
        {t('como.titulo')} <span style={{ color: 'var(--y)' }}>{t('como.resaltado')}</span>
      </h2>
      <div className="steps">
        {pasos.map(([titulo, desc], i) => (
          <div key={i} className={`step ${i === pasos.length - 1 ? 'y' : ''}`}>
            <span className="num">{String(i + 1).padStart(2, '0')}</span>
            <h3>{titulo}</h3>
            <p>{desc}</p>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 40, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <a href={url('/anunciate')} className="btn-y">{t('promo.boton')}</a>
        <span className="mono" style={{ fontSize: 14, color: '#d6d6d6' }}>{t('como.nota')}</span>
      </div>
    </div>
  );
}

export function Seguridad() {
  const t = useT();
  return (
    <section className="wrap" style={{ paddingTop: 48, paddingBottom: 64, display: 'flex', flexDirection: 'column', gap: 32 }}>
      <p className="kicker">{t('seg.kicker')}</p>
      <h1 className="h-xl rise" style={{ maxWidth: '16ch' }}>{t('seg.titulo')}</h1>
      <div className="steps">
        {pares(t('seg.consejos')).map(([titulo, desc], i) => (
          <div key={i} className="box" style={i === 1 ? { background: 'var(--y)' } : undefined}>
            <span className="mono" style={{ fontSize: 40, fontWeight: 700, lineHeight: 1 }}>{String(i + 1).padStart(2, '0')}</span>
            <h2 style={{ fontSize: 24 }}>{titulo}</h2>
            <p style={{ fontSize: 17, lineHeight: 1.45 }}>{desc}</p>
          </div>
        ))}
      </div>
      <section id="terminos" className="box" style={{ scrollMarginTop: 90 }}>
        <h2>{t('seg.terminos_titulo')}</h2>
        <p style={{ fontSize: 16, lineHeight: 1.55, maxWidth: '75ch', whiteSpace: 'pre-line' }}>{t('seg.terminos')}</p>
      </section>
      <a href={url('/')} className="btn-y" style={{ alignSelf: 'flex-start' }}>{t('seg.volver')}</a>
    </section>
  );
}
