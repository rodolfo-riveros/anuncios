import { useEffect, useRef, useState } from 'react';
import type { Category, District } from '../../lib/data';
import { deleteDemo, getState, saveAccount, saveCategories, saveDistricts, saveSettings, saveTexts, toast, useStore } from '../../lib/store';
import { COLORES, DEFAULT_SETTINGS, PHONE_EJEMPLO } from '../../lib/config';
import { waLink } from '../../lib/format';
import { BASE, GRUPOS, GRUPO_WA, type Texto, type Textos } from '../../lib/textos';
import Icon, { CAT_ICONS } from '../Icon';
import LogoMark from '../LogoMark';
import { Head, Modal } from './ui';

/** Avisa antes de cerrar la pestaña si hay cambios sin guardar */
function useSinGuardar(hay: boolean) {
  useEffect(() => {
    if (!hay) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [hay]);
}

/** Barra fija con el botón de guardar */
function Guardar({ hay, onSave, onUndo }: { hay: boolean; onSave: () => Promise<unknown>; onUndo: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="savebar">
      <span style={{ flex: '1 1 160px', fontWeight: 700 }}>{hay ? 'Tienes cambios sin guardar' : 'Todo está guardado'}</span>
      {hay && <button type="button" className="btn-w" onClick={onUndo} disabled={busy}>Descartar</button>}
      <button type="button" className="btn-y" disabled={!hay || busy} onClick={async () => { setBusy(true); await onSave(); setBusy(false); }}>
        {busy ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </div>
  );
}

/* ---------------- Textos ---------------- */

/** Cambios sobre los textos originales */
function conTexto(o: Textos, k: string, v: string) {
  const n = { ...o };
  if (v === BASE[k]) delete n[k];
  else n[k] = v;
  return n;
}

function Campo({ t, f, set }: { t: Texto; f: Textos; set: (k: string, v: string) => void }) {
  const v = f[t.k] ?? t.base;
  return (
    <div className="fld">
      <label htmlFor={t.k}>
        {t.label}
        {t.tipo === 'lista' && <small> {t.par ? 'Uno por línea: Título | Descripción' : 'Uno por línea'}</small>}
      </label>
      {t.tipo ? (
        <textarea id={t.k} className="inp" rows={Math.min(12, Math.max(3, Math.ceil(v.length / 85) + v.split('\n').length - 1))} style={{ minHeight: 0 }} maxLength={5000} value={v} onChange={(e) => set(t.k, e.target.value)} />
      ) : (
        <input id={t.k} className="inp" maxLength={200} value={v} onChange={(e) => set(t.k, e.target.value)} />
      )}
      {t.k in f && <button type="button" className="pill-x" style={{ alignSelf: 'flex-start' }} onClick={() => set(t.k, t.base)}>Volver al texto original</button>}
    </div>
  );
}

export function Texts() {
  const saved = useStore((s) => s.texts);
  const [f, setF] = useState<Textos>(saved);
  const hay = JSON.stringify(f) !== JSON.stringify(saved);
  useSinGuardar(hay);

  const set = (k: string, v: string) => setF((o) => conTexto(o, k, v));

  return (
    <>
      <Head kicker="LO QUE LEEN TUS VISITANTES" title="Textos" />
      <p style={{ fontSize: 16, lineHeight: 1.5, maxWidth: '75ch' }}>
        Puedes usar <code>{'{negocio}'}</code>, <code>{'{precio}'}</code>, <code>{'{destacado}'}</code>, <code>{'{dias}'}</code>, <code>{'{whatsapp}'}</code> y{' '}
        <code>{'{fin_promo}'}</code>: se reemplazan solos con lo que pongas en Ajustes. Los textos “en promoción” se ven mientras la promoción esté activa.
      </p>
      {GRUPOS.filter((g) => g.titulo !== GRUPO_WA).map((g, i) => (
        <details key={g.titulo} className="box grupo" open={i === 0}>
          <summary>
            {g.titulo}
            <span className="mono">{g.textos.filter((t) => t.k in f).length || ''}</span>
          </summary>
          {g.nota && <p style={{ fontSize: 14, color: 'var(--muted)' }}>{g.nota}</p>}
          {g.textos.map((t) => <Campo key={t.k} t={t} f={f} set={set} />)}
        </details>
      ))}
      <Guardar hay={hay} onSave={() => saveTexts(f)} onUndo={() => setF(saved)} />
    </>
  );
}

/* ---------------- WhatsApp ---------------- */

/** Número al que llegan todas las solicitudes, y los mensajes que se envían desde el panel */
export function WhatsApp() {
  const settings = useStore((s) => s.settings);
  const texts = useStore((s) => s.texts);
  const [phone, setPhone] = useState(settings.ownerPhone);
  const [f, setF] = useState<Textos>(texts);
  const grupo = GRUPOS.find((g) => g.titulo === GRUPO_WA)!;
  const hayTextos = JSON.stringify(f) !== JSON.stringify(texts);
  const hay = phone !== settings.ownerPhone || hayTextos;
  const ok = /^9\d{8}$/.test(phone);
  useSinGuardar(hay);
  return (
    <>
      <Head kicker="ÚNICO CANAL PARA PUBLICAR Y PAGAR" title="WhatsApp" />
      <section className="box">
        <h2 style={{ fontSize: 20 }}>Tu número</h2>
        <p style={{ fontSize: 16, lineHeight: 1.5 }}>Aquí llegan todas las personas que quieren publicar un anuncio. El cambio se aplica en todo el sitio al guardar.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'end' }}>
          <label className="fld" style={{ flex: '1 1 220px', maxWidth: 320 }}>
            Celular con WhatsApp
            <input className={`inp ${ok ? '' : 'bad'}`} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').replace(/^51(?=9\d{8})/, '').slice(0, 9))} placeholder="9XX XXX XXX" />
          </label>
          {ok && <a className="btn-w" href={waLink(phone, 'Prueba desde el panel')} target="_blank" rel="noopener"><Icon name="wa" size={20} />Probar</a>}
        </div>
        {!ok && <span className="err" role="alert">Debe tener 9 dígitos y empezar en 9.</span>}
        {phone === PHONE_EJEMPLO && <span className="err" role="alert">Este es un número de ejemplo. Escribe el tuyo.</span>}
      </section>
      <section className="box">
        <h2 style={{ fontSize: 20 }}>Mensajes que envías a tus clientes</h2>
        <p style={{ fontSize: 14, color: 'var(--muted)' }}>{grupo.nota}</p>
        {grupo.textos.map((t) => <Campo key={t.k} t={t} f={f} set={(k, v) => setF((o) => conTexto(o, k, v))} />)}
      </section>
      <Guardar hay={hay} onUndo={() => { setPhone(settings.ownerPhone); setF(texts); }} onSave={async () => {
        if (!ok) return toast('Revisa el número de WhatsApp');
        if (phone !== settings.ownerPhone && !(await saveSettings({ ...settings, ownerPhone: phone }))) return;
        if (hayTextos) await saveTexts(f);
      }} />
    </>
  );
}

/* ---------------- Categorías y distritos ---------------- */

function mover<T>(l: T[], i: number, d: number) {
  const n = [...l];
  const [x] = n.splice(i, 1);
  n.splice(i + d, 0, x!);
  return n;
}

function Orden({ i, n, nombre, onMove, onDelete }: { i: number; n: number; nombre: string; onMove: (d: number) => void; onDelete: () => void }) {
  return (
    <span style={{ display: 'flex', gap: 6 }}>
      <button type="button" className="act" disabled={i === 0} onClick={() => onMove(-1)} aria-label={`Subir ${nombre}`} title="Subir"><Icon name="left" size={16} style={{ transform: 'rotate(90deg)' }} /></button>
      <button type="button" className="act" disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`Bajar ${nombre}`} title="Bajar"><Icon name="right" size={16} style={{ transform: 'rotate(90deg)' }} /></button>
      <button type="button" className="act danger" onClick={onDelete} aria-label={`Eliminar ${nombre}`} title="Eliminar"><Icon name="trash" size={16} /></button>
    </span>
  );
}

const NUEVA: Category = { key: '', name: '', short: '', code: '', kicker: '', tag: '', icon: 'star', priceLabel: 'Precio', priceNote: 'A tratar', free: false, monthly: false, active: true };

export function Categories() {
  const saved = useStore((s) => s.categories);
  const [l, setL] = useState(saved);
  const hay = JSON.stringify(l) !== JSON.stringify(saved);
  useSinGuardar(hay);
  const set = (i: number, ch: Partial<Category>) => setL(l.map((c, j) => (j === i ? { ...c, ...ch } : c)));
  const campo = (i: number, c: Category, k: 'name' | 'short' | 'code' | 'kicker' | 'tag' | 'priceLabel' | 'priceNote', label: string, max: number, ayuda = '') => (
    <label className="fld" style={{ flex: '1 1 190px' }}>
      {label}
      <input className="inp" value={c[k]} maxLength={max} placeholder={ayuda} onChange={(e) => set(i, { [k]: e.target.value })} />
    </label>
  );

  return (
    <>
      <Head kicker="CÓMO SE ORDENAN LOS ANUNCIOS" title="Categorías">
        <button type="button" className="btn-w" onClick={() => setL([...l, { ...NUEVA }])}><Icon name="plus" size={20} stroke={3} />Agregar categoría</button>
      </Head>
      {l.map((c, i) => (
        <details key={c.key || `n${i}`} className="box grupo" open={!c.key}>
          <summary>
            <Icon name={c.icon} size={22} />
            {c.name || 'Categoría nueva'}
            {c.free && <span className="badge" style={{ background: 'var(--y)' }}>GRATIS</span>}
            {!c.active && <span className="badge b-vencido">OCULTA</span>}
          </summary>
          <div className="campos">
            {campo(i, c, 'name', 'Nombre', 60)}
            {campo(i, c, 'short', 'Nombre corto', 40, 'EJ. TERRENOS')}
            {campo(i, c, 'code', 'Código', 5, 'TER')}
            {campo(i, c, 'tag', 'Palabra en la cinta superior', 30, 'TERRENO')}
            {campo(i, c, 'kicker', 'Frase si no hay foto', 60, 'SE NECESITA')}
            {campo(i, c, 'priceLabel', 'Nombre del precio', 40, 'Precio, Sueldo…')}
            {campo(i, c, 'priceNote', 'Texto si no hay monto', 40, 'A tratar')}
          </div>
          <div className="fld">
            Icono
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} role="group" aria-label="Icono">
              {CAT_ICONS.map((ic) => (
                <button key={ic} type="button" className={`act ${c.icon === ic ? 'y' : ''}`} aria-pressed={c.icon === ic} aria-label={ic} title={ic} onClick={() => set(i, { icon: ic })}><Icon name={ic} size={20} /></button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 24px', alignItems: 'center' }}>
            <label className="ck"><input type="checkbox" checked={c.active} onChange={(e) => set(i, { active: e.target.checked })} />Visible en el sitio</label>
            <label className="ck"><input type="checkbox" checked={c.free} onChange={(e) => set(i, { free: e.target.checked })} />Siempre gratis (ayuda social)</label>
            <label className="ck"><input type="checkbox" checked={c.monthly} onChange={(e) => set(i, { monthly: e.target.checked })} />El precio suele ser mensual</label>
            <span style={{ flex: 1 }} />
            <Orden i={i} n={l.length} nombre={c.name} onMove={(d) => setL(mover(l, i, d))} onDelete={() => setL(l.filter((_, j) => j !== i))} />
          </div>
        </details>
      ))}
      <Guardar hay={hay} onUndo={() => setL(saved)} onSave={async () => { if (await saveCategories(l)) setL(getState().categories); }} />
    </>
  );
}

export function Districts() {
  const saved = useStore((s) => s.districts);
  const [l, setL] = useState(saved);
  const hay = JSON.stringify(l) !== JSON.stringify(saved);
  useSinGuardar(hay);
  const set = (i: number, ch: Partial<District>) => setL(l.map((c, j) => (j === i ? { ...c, ...ch } : c)));
  const num = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? (v as unknown as number) : Number(v));
  return (
    <>
      <Head kicker="DÓNDE ESTÁN LOS ANUNCIOS" title="Distritos">
        <button type="button" className="btn-w" onClick={() => setL([...l, { id: 0, name: '', lat: -13.3048, lng: -72.1158, active: true }])}><Icon name="plus" size={20} stroke={3} />Agregar distrito</button>
      </Head>
      <p style={{ fontSize: 16 }}>La latitud y longitud son el punto donde empieza el mapa. En Google Maps, haz clic derecho sobre la plaza y copia los dos números.</p>
      <section className="box" style={{ padding: 24, gap: 14 }}>
        {l.map((d, i) => (
          <div key={d.id || `n${i}`} className="distrito">
            <input className="inp" style={{ flex: '2 1 180px' }} value={d.name} maxLength={60} placeholder="Nombre" aria-label="Nombre del distrito" onChange={(e) => set(i, { name: e.target.value })} />
            <input className="inp" style={{ flex: '1 1 110px' }} value={d.lat} aria-label={`Latitud de ${d.name}`} onChange={(e) => set(i, { lat: num(e.target.value) })} />
            <input className="inp" style={{ flex: '1 1 110px' }} value={d.lng} aria-label={`Longitud de ${d.name}`} onChange={(e) => set(i, { lng: num(e.target.value) })} />
            <label className="ck"><input type="checkbox" checked={d.active} onChange={(e) => set(i, { active: e.target.checked })} />Visible</label>
            <Orden i={i} n={l.length} nombre={d.name} onMove={(x) => setL(mover(l, i, x))} onDelete={() => setL(l.filter((_, j) => j !== i))} />
          </div>
        ))}
      </section>
      <Guardar hay={hay} onUndo={() => setL(saved)} onSave={async () => { if (await saveDistricts(l)) setL(getState().districts); }} />
    </>
  );
}

/* ---------------- Ajustes ---------------- */

/** Reduce el logo a PNG (conserva la transparencia) */
async function logoPng(file: File): Promise<string> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const w0 = img.naturalWidth || 256;
    const h0 = img.naturalHeight || 256;
    const k = Math.min(1, 256 / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * k));
    c.height = Math.max(1, Math.round(h0 * k));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(src);
  }
}

export function Settings() {
  const saved = useStore((st) => st.settings);
  const hasDemo = useStore((st) => st.hasDemo);
  const [f, setF] = useState(saved);
  const [demo, setDemo] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const hay = JSON.stringify(f) !== JSON.stringify(saved);
  useSinGuardar(hay);
  const num = (k: 'adPrice' | 'topPrice' | 'adDays' | 'usdRate', label: string, min: number, step: number) => (
    <label className="fld" style={{ flex: '1 1 180px' }}>
      {label}
      <input className="inp" type="number" min={min} step={step} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value === '' ? ('' as unknown as number) : Number(e.target.value) })} />
    </label>
  );

  return (
    <>
      <Head kicker="CONFIGURACIÓN DEL SITIO" title="Ajustes" />
      <section className="box">
        <h2 style={{ fontSize: 20 }}>Datos del negocio</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span style={{ width: 88, height: 88, padding: 10, background: 'var(--ink)', color: '#fff', flex: 'none' }}>
            {f.logo === saved.logo ? <LogoMark /> : f.logo ? <img src={f.logo} alt="Logo nuevo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span className="mono" style={{ fontSize: 11 }}>LOGO ORIGINAL</span>}
          </span>
          <button type="button" className="btn-w" onClick={() => logoRef.current?.click()}><Icon name="upload" size={18} />Cambiar logo</button>
          {f.logo && <button type="button" className="pill-x" onClick={() => setF({ ...f, logo: '' })}>Usar el original</button>}
          <input ref={logoRef} type="file" accept="image/*" hidden onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            try { const logo = await logoPng(file); setF((o) => ({ ...o, logo })); } catch { toast('No se pudo leer la imagen'); }
          }} />
        </div>
        <label className="fld">Nombre que ven los clientes<input className="inp" value={f.ownerName} maxLength={60} onChange={(e) => setF({ ...f, ownerName: e.target.value })} /></label>
      </section>

      <section className="box">
        <h2 style={{ fontSize: 20 }}>Colores</h2>
        <div className="campos">
          {COLORES.map(([k, , label]) => (
            <label key={k} className="fld">{label}<input className="inp" type="color" style={{ padding: 4 }} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
          ))}
        </div>
        {COLORES.some(([k]) => f[k] !== DEFAULT_SETTINGS[k]) && (
          <button type="button" className="pill-x" style={{ alignSelf: 'flex-start' }} onClick={() => setF({ ...f, ...Object.fromEntries(COLORES.map(([k]) => [k, DEFAULT_SETTINGS[k]])) })}>Volver a los colores originales</button>
        )}
      </section>

      <section className="box">
        <h2 style={{ fontSize: 20 }}>Precios y duración</h2>
        <div className="campos">
          {num('adPrice', 'Precio por anuncio (S/)', 0, 0.5)}
          {num('topPrice', 'Precio del destacado (S/)', 0, 0.5)}
          {num('adDays', 'Días publicado', 1, 1)}
          {num('usdRate', 'Soles por dólar', 0.1, 0.01)}
        </div>
        <label className="ck"><input type="checkbox" checked={f.promoOn} onChange={(e) => setF({ ...f, promoOn: e.target.checked })} />Promoción: todos los anuncios son gratis</label>
        {f.promoOn && (
          <label className="fld" style={{ maxWidth: 260 }}>Último día de la promoción<input className="inp" type="date" value={f.promoEnd} onChange={(e) => e.target.value && setF({ ...f, promoEnd: e.target.value })} /></label>
        )}
      </section>
      <Guardar hay={hay} onUndo={() => setF(saved)} onSave={async () => { if (await saveSettings(f)) setF(getState().settings); }} />

      <Cuenta />

      {hasDemo && (
        <section className="box" style={{ borderStyle: 'dashed' }}>
          <h2 style={{ fontSize: 20 }}>Datos de ejemplo</h2>
          <p style={{ fontSize: 15 }}>Bórralos antes de abrir el sitio al público. Tus anuncios reales no se tocan.</p>
          <button type="button" className="btn-w" style={{ alignSelf: 'flex-start' }} onClick={() => setDemo(true)}><Icon name="trash" size={18} />Eliminar datos de ejemplo</button>
        </section>
      )}
      {demo && (
        <Modal title="¿Eliminar los datos de ejemplo?" onClose={() => setDemo(false)}>
          <p style={{ fontSize: 16 }}>Se borran para siempre los anuncios, solicitudes, reportes y pagos de ejemplo. Los anuncios de ejemplo que hayas editado se conservan.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button type="button" className="btn-w" onClick={() => setDemo(false)} autoFocus>Cancelar</button>
            <button type="button" className="btn-k" onClick={() => { setDemo(false); void deleteDemo(); }}>Eliminar</button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Cuenta() {
  const admin = useStore((s) => s.admin) ?? '';
  const [user, setUser] = useState(admin);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repite, setRepite] = useState('');
  const error = nueva && nueva.length < 10 ? 'Usa al menos 10 caracteres.' : nueva !== repite ? 'Las contraseñas no son iguales.' : '';
  return (
    <form className="box" onSubmit={async (e) => {
      e.preventDefault();
      if (error || !actual) return;
      if (await saveAccount({ user: user.trim(), actual, nueva })) { setActual(''); setNueva(''); setRepite(''); }
    }}>
      <h2 style={{ fontSize: 20 }}>Acceso al panel</h2>
      <div className="campos">
        <label className="fld">Usuario<input className="inp" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" /></label>
        <label className="fld">Contraseña actual<input className="inp" type="password" value={actual} onChange={(e) => setActual(e.target.value)} autoComplete="current-password" /></label>
        <label className="fld">Contraseña nueva<input className="inp" type="password" value={nueva} onChange={(e) => setNueva(e.target.value)} autoComplete="new-password" placeholder="Vacío = no cambiar" /></label>
        <label className="fld">Repite la nueva<input className="inp" type="password" value={repite} onChange={(e) => setRepite(e.target.value)} autoComplete="new-password" /></label>
      </div>
      {error && <span className="err" role="alert">{error}</span>}
      <button type="submit" className="btn-w" disabled={!actual || Boolean(error)} style={{ alignSelf: 'flex-start' }}>Cambiar acceso</button>
    </form>
  );
}
