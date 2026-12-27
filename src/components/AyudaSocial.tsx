import { useEffect, useMemo, useRef, useState } from 'react';
import { CAT, CATEGORIES, type Ad } from '../lib/data';
import { isPublic, timeAgo, url, waLink } from '../lib/format';
import { useStore, useT } from '../lib/store';
import { Photo } from './AdCard';
import Icon from './Icon';

/** Evento para abrir el modal desde cualquier botón (ver HeaderActions) */
export const OPEN_SOCIAL = 'faro:ayuda-social';
const SEEN = 'faro:ayuda-social-vista';

/**
 * Ventana emergente de ayuda social: personas desaparecidas y mascotas perdidas.
 * Se abre sola una vez por sesión (salvo en /anunciate) y se puede volver a abrir desde la cabecera.
 */
export default function AyudaSocial() {
  const t = useT();
  const ads = useStore((s) => s.ads);
  const categories = useStore((s) => s.categories);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('todo');
  const closeRef = useRef<HTMLButtonElement>(null);

  const list = useMemo(() => {
    const now = Date.now();
    const orden = (a: Ad) => CATEGORIES.findIndex((c) => c.key === a.cat);
    return ads
      .filter((a) => CAT[a.cat]?.free && isPublic(a, now))
      .sort((a, b) => orden(a) - orden(b) || b.createdAt - a.createdAt);
  }, [ads]);
  const shown = tab === 'todo' ? list : list.filter((a) => a.cat === tab);
  const grupos = categories.filter((c) => c.free && c.active).map((c) => ({ c, n: list.filter((a) => a.cat === c.key).length }));
  const visible = open && list.length > 0;

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_SOCIAL, show);
    let timer: number | undefined;
    // en /anunciate no se abre sola: taparía el formulario y el paso de WhatsApp
    if (!sessionStorage.getItem(SEEN) && !/\/anunciate\/?$/.test(location.pathname)) timer = window.setTimeout(show, 1200);
    return () => {
      window.removeEventListener(OPEN_SOCIAL, show);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    sessionStorage.setItem(SEEN, '1');
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <section className="modal social" role="dialog" aria-modal="true" aria-labelledby="social-h">
        <header className="social-hd">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <p className="mono" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', color: 'var(--y)' }}>
              {t('social.kicker')}
            </p>
            <h2 id="social-h">{t('social.titulo')}</h2>
            <p style={{ fontSize: 15, color: '#d5deea' }}>
              {grupos.filter((g) => g.n).map((g) => `${g.c.name}: ${g.n}`).join(' · ')}. {t('social.texto')}
            </p>
          </div>
          <button ref={closeRef} type="button" className="social-x" aria-label="Cerrar" onClick={() => setOpen(false)}>
            <Icon name="x" size={22} stroke={3} />
          </button>
        </header>

        <div className="social-tabs" role="tablist" aria-label="Filtrar">
          {[['todo', 'Todos', list.length, ''] as const, ...grupos.map((g) => [g.c.key, g.c.name, g.n, g.c.icon] as const)].map(([k, l, n, icon]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>
              {icon && <Icon name={icon} size={18} />}
              {l} <span className="n">{n}</span>
            </button>
          ))}
        </div>

        <ul className="social-list">
          {shown.map((a) => <Item key={a.id} ad={a} />)}
          {shown.length === 0 && <li className="empty" style={{ padding: 24 }}>No hay reportes en esta categoría. ¡Buena noticia!</li>}
        </ul>

        <footer className="social-ft">
          <a href={url('/?cat=social')} className="btn-k" style={{ minHeight: 48, fontSize: 15 }} onClick={() => setOpen(false)}>
            {t('social.todos')}
          </a>
          <a href={url('/anunciate')} className="btn-y" style={{ minHeight: 48, fontSize: 15 }}>
            {t('social.reportar')}
          </a>
        </footer>
      </section>
    </div>
  );
}

function Item({ ad }: { ad: Ad }) {
  const t = useT();
  const c = CAT[ad.cat]!;
  // la primera categoría de ayuda social es la que se resalta
  const person = CATEGORIES.find((x) => x.free)?.key === ad.cat;
  return (
    <li className={`social-item ${person ? 'per' : ''}`}>
      {ad.photos.length ? (
        <Photo ad={ad} className="social-ph" />
      ) : (
        <div className="social-ph ph" aria-hidden="true">
          <Icon name={c.icon} size={40} stroke={2} />
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
        <span className="badge" style={{ alignSelf: 'flex-start', background: person ? 'var(--y)' : '#fff' }}>
          {c.tag.toUpperCase()}
        </span>
        <h3>{ad.title}</h3>
        <p className="meta">
          <span><Icon name="pin" size={14} />{ad.district}</span>
          <span><Icon name="clock" size={14} />{timeAgo(ad.createdAt)}</span>
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          <a className="act k" href={url(`/anuncio?id=${ad.id}`)}>Ver anuncio</a>
          <a
            className="act"
            target="_blank"
            rel="noopener"
            href={waLink(ad.seller.phone, t('social.mensaje', { titulo: ad.title }))}
          >
            <Icon name="chat" size={16} />{t('social.info')}
          </a>
        </div>
      </div>
    </li>
  );
}
