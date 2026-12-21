import { useEffect, useMemo, useRef, useState } from 'react';
import { CAT, type Ad } from '../lib/data';
import { isPublic, timeAgo, url, waLink } from '../lib/format';
import { useStore } from '../lib/store';
import { Photo } from './AdCard';
import Icon from './Icon';

/** Evento para abrir el modal desde cualquier botón (ver HeaderActions) */
export const OPEN_SOCIAL = 'faro:ayuda-social';
const SEEN = 'faro:ayuda-social-vista';

type Tab = 'todo' | 'personas' | 'mascotas';

/**
 * Ventana emergente de ayuda social: personas desaparecidas y mascotas perdidas.
 * Se abre sola una vez por sesión y se puede volver a abrir desde la cabecera.
 */
export default function AyudaSocial() {
  const ads = useStore((s) => s.ads);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('todo');
  const closeRef = useRef<HTMLButtonElement>(null);

  const list = useMemo(() => {
    const now = Date.now();
    return ads
      .filter((a) => CAT[a.cat].free && isPublic(a, now))
      .sort((a, b) => (a.cat === b.cat ? b.createdAt - a.createdAt : a.cat === 'personas' ? -1 : 1));
  }, [ads]);
  const shown = tab === 'todo' ? list : list.filter((a) => a.cat === tab);
  const nPer = list.filter((a) => a.cat === 'personas').length;

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_SOCIAL, show);
    let t: number | undefined;
    if (!sessionStorage.getItem(SEEN)) t = window.setTimeout(show, 1200);
    return () => {
      window.removeEventListener(OPEN_SOCIAL, show);
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  if (!open || list.length === 0) return null;

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <section className="modal social" role="dialog" aria-modal="true" aria-labelledby="social-h">
        <header className="social-hd">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <p className="mono" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', color: 'var(--y)' }}>
              AYUDA SOCIAL · COMPARTE Y AYUDA
            </p>
            <h2 id="social-h">¿Los has visto?</h2>
            <p style={{ fontSize: 15, color: '#d5deea' }}>
              {nPer > 0 ? `${nPer} persona${nPer === 1 ? '' : 's'} y ` : ''}
              {list.length - nPer} mascota{list.length - nPer === 1 ? '' : 's'} perdida{list.length - nPer === 1 ? '' : 's'} en el Valle. Un dato tuyo puede ayudar a una familia.
            </p>
          </div>
          <button ref={closeRef} type="button" className="social-x" aria-label="Cerrar" onClick={() => setOpen(false)}>
            <Icon name="x" size={22} stroke={3} />
          </button>
        </header>

        <div className="social-tabs" role="tablist" aria-label="Filtrar">
          {([['todo', 'Todos', list.length], ['personas', 'Personas', nPer], ['mascotas', 'Mascotas', list.length - nPer]] as const).map(([k, l, n]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>
              {k !== 'todo' && <Icon name={k} size={18} />}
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
            Ver todos
          </a>
          <a href={url('/anunciate')} className="btn-y" style={{ minHeight: 48, fontSize: 15 }}>
            Reportar una pérdida · Gratis
          </a>
        </footer>
      </section>
    </div>
  );
}

function Item({ ad }: { ad: Ad }) {
  const person = ad.cat === 'personas';
  return (
    <li className={`social-item ${person ? 'per' : ''}`}>
      {ad.photos.length ? (
        <Photo ad={ad} className="social-ph" />
      ) : (
        <div className="social-ph ph" aria-hidden="true">
          <Icon name={ad.cat} size={40} stroke={2} />
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
        <span className="badge" style={{ alignSelf: 'flex-start', background: person ? 'var(--y)' : '#fff' }}>
          {person ? 'SE BUSCA' : 'MASCOTA'}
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
            href={waLink(ad.seller.phone, `Hola, vi en Faro Central el aviso "${ad.title}". Tengo información que puede ayudar.`)}
          >
            <Icon name="chat" size={16} />Tengo información
          </a>
        </div>
      </div>
    </li>
  );
}
