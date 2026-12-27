import { useRef, useState } from 'react';
import { CAT, activeCategories, activeDistricts, type CatKey } from '../lib/data';
import { isFreeNow, isSocial, url, waLink } from '../lib/format';
import { compressImage } from '../lib/images';
import { addRequest, toast, useStore, useT } from '../lib/store';
import { lineas } from '../lib/textos';
import conDatos from './conDatos';
import Icon from './Icon';

const MAX = 5;

interface Form {
  name: string;
  phone: string;
  cat: CatKey;
  title: string;
  desc: string;
  price: string;
  district: string;
  photos: string[];
  ok: boolean;
  /** Campo trampa para robots: las personas no lo ven */
  web: string;
}

const vacio = (): Form => ({
  name: '', phone: '', cat: activeCategories()[0]?.key ?? '', title: '', desc: '', price: '',
  district: activeDistricts()[0]?.name ?? '', photos: [], ok: false, web: '',
});

export default conDatos(Anunciate);

function Anunciate() {
  const t = useT();
  const settings = useStore((s) => s.settings);
  const [f, setF] = useState<Form>(vacio);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ id: string; form: Form } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (ch: Partial<Form>) => {
    setF((o) => ({ ...o, ...ch }));
    setErrors((e) => {
      const n = { ...e };
      for (const k of Object.keys(ch)) delete n[k as keyof Form];
      return n;
    });
  };
  const social = isSocial(f.cat);
  const free = isFreeNow(f.cat);
  const priceLabel = CAT[f.cat]?.priceLabel ?? 'Precio';

  const addFiles = async (files: FileList) => {
    const list = Array.from(files).filter((x) => x.type.startsWith('image/')).slice(0, MAX - f.photos.length);
    if (!list.length) return toast(`Máximo ${MAX} fotos`);
    setBusy(true);
    try {
      const out = await Promise.all(list.map((x) => compressImage(x, 900, 0.68)));
      setF((o) => ({ ...o, photos: [...o.photos, ...out].slice(0, MAX) }));
    } catch {
      toast('No se pudo leer una de las fotos');
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: typeof errors = {};
    if (f.name.trim().length < 2) err.name = 'Escribe tu nombre.';
    if (!/^9\d{8}$/.test(f.phone.replace(/\D/g, ''))) err.phone = 'Celular de 9 dígitos que empiece en 9.';
    if (f.title.trim().length < 8) err.title = 'Un título de al menos 8 letras.';
    if (f.desc.trim().length < 15) err.desc = 'Cuéntanos un poco más.';
    if (!f.ok) err.ok = 'Necesitamos tu autorización para contactarte.';
    if (Object.keys(err).length) {
      setErrors(err);
      return;
    }
    // la ventana se abre con el clic; si se abriera después de guardar, el navegador la bloquearía
    const wa = window.open('', '_blank');
    if (wa) wa.opener = null;
    setBusy(true);
    const id = await addRequest({
      name: f.name.trim(), phone: f.phone.replace(/\D/g, ''), cat: f.cat, title: f.title.trim(), desc: f.desc.trim(),
      price: f.price.trim(), district: f.district, photos: f.photos, web: f.web,
    });
    setBusy(false);
    if (!id) {
      wa?.close();
      return;
    }
    wa?.location.replace(waSolicitud(f, id));
    setSent({ id, form: f });
    setF(vacio());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const waSolicitud = (form: Form, id: string) =>
    waLink(settings.ownerPhone, t(isFreeNow(form.cat) ? 'anun.mensaje_gratis' : 'anun.mensaje', {
      cliente: form.name.trim(), titulo: form.title.trim(), categoria: CAT[form.cat]?.name ?? '', distrito: form.district,
      monto: form.price.trim() || CAT[form.cat]?.priceNote || '—', descripcion: form.desc.trim().slice(0, 600), codigo: id,
    }));
  const err = (k: keyof Form) => (errors[k] ? <span className="err" role="alert">{errors[k]}</span> : null);

  return (
    <div className="wrap" style={{ paddingTop: 40, paddingBottom: 64, display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 820 }}>
        <p className="kicker">{t('anun.kicker')}</p>
        <h1 className="h-xl rise" style={{ fontSize: 'clamp(40px, 5.5vw, 76px)' }}>{t('anun.titulo')}</h1>
        <p style={{ fontSize: 19, lineHeight: 1.5 }}>
          {t('anun.intro')}
        </p>
      </div>

      <div className="wrap2">
        <section className="box stepbox" style={{ boxShadow: '8px 8px 0 var(--ink)', padding: 32, gap: 22, minWidth: 0 }} key={sent ? 'ok' : 'form'}>
          {sent ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 18 }}>
              <span className="pop" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 88, height: 88, background: 'var(--y)', border: '3px solid var(--ink)', boxShadow: '5px 5px 0 var(--ink)' }}>
                <Icon name="check" size={48} stroke={3.4} />
              </span>
              <h2 style={{ fontSize: 40, letterSpacing: '-0.03em', lineHeight: 1 }}>{t('anun.listo')}</h2>
              <p className="mono" style={{ fontSize: 15, fontWeight: 700 }}>N.º {sent.id}</p>
              <p style={{ fontSize: 18, lineHeight: 1.5, maxWidth: '54ch' }}>
                {t('anun.listo_texto')}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <a href={waSolicitud(sent.form, sent.id)} target="_blank" rel="noopener" className="cbtn wa" style={{ background: 'var(--wa)', padding: '0 22px' }}>
                  <Icon name="wa" size={22} />{t('anun.boton')}
                </a>
                <button type="button" className="btn-w" onClick={() => setSent(null)}>Enviar otro anuncio</button>
                <a href={url('/')} className="btn-w">Ver anuncios</a>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 22 }} noValidate>
              <h2 style={{ fontSize: 28 }}>{t('anun.form')}</h2>
              <div className="grid-cats">
                {activeCategories().map((c) => (
                  <button key={c.key} type="button" className={`tile ${f.cat === c.key ? 'on' : ''}`} style={{ minHeight: 88, gap: 8 }} aria-pressed={f.cat === c.key} onClick={() => set({ cat: c.key })}>
                    <Icon name={c.icon} size={22} stroke={2.2} />
                    <span style={{ fontSize: 15 }}>{c.name}</span>
                  </button>
                ))}
              </div>
              <label className="fld">
                Título
                <input className={`inp ${errors.title ? 'bad' : ''}`} value={f.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} placeholder="Ej. Vendo terreno de 300 m² en Urubamba" />
                {err('title')}
              </label>
              <label className="fld">
                Descripción
                <textarea className={`inp ${errors.desc ? 'bad' : ''}`} value={f.desc} maxLength={1500} onChange={(e) => set({ desc: e.target.value })} placeholder="Medidas, estado, qué incluye, horarios…" />
                {err('desc')}
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                <label className="fld" style={{ flex: '1 1 200px' }}>
                  {priceLabel}{social ? ' (opcional)' : ''}
                  <input className="inp" value={f.price} onChange={(e) => set({ price: e.target.value })} maxLength={60} placeholder={social ? 'Ej. 200' : 'Ej. 120000 o "a tratar"'} />
                </label>
                <label className="fld" style={{ flex: '1 1 200px' }}>
                  Distrito
                  <select className="inp" value={f.district} onChange={(e) => set({ district: e.target.value })}>
                    {activeDistricts().map((d) => <option key={d.name}>{d.name}</option>)}
                  </select>
                </label>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span style={{ fontWeight: 800, fontSize: 15 }}>Fotos <span style={{ fontWeight: 500, color: 'var(--muted)' }}>(opcional, hasta {MAX})</span></span>
                <div className="photos">
                  {f.photos.map((p, i) => (
                    <div key={i} className="ph pslot">
                      <img src={p} alt={`Foto ${i + 1}`} />
                      <div className="ops">
                        <button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => setF((o) => ({ ...o, photos: o.photos.filter((_, j) => j !== i) }))}><Icon name="x" size={14} stroke={3} /></button>
                      </div>
                    </div>
                  ))}
                  {f.photos.length < MAX && (
                    <button type="button" className="upl" disabled={busy} onClick={() => fileRef.current?.click()}>
                      <Icon name="upload" size={26} stroke={2.6} />{busy ? 'Procesando…' : 'Agregar fotos'}
                    </button>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
              </div>

              <h2 style={{ fontSize: 24, marginTop: 8 }}>{t('anun.datos')}</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                <label className="fld" style={{ flex: '1 1 220px' }}>
                  Nombre
                  <input className={`inp ${errors.name ? 'bad' : ''}`} value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" />
                  {err('name')}
                </label>
                <label className="fld" style={{ flex: '1 1 220px' }}>
                  WhatsApp
                  <input className={`inp ${errors.phone ? 'bad' : ''}`} inputMode="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="9XX XXX XXX" autoComplete="tel" />
                  {err('phone')}
                </label>
              </div>
              <label className="ck" style={{ alignItems: 'flex-start' }}>
                <input type="checkbox" checked={f.ok} onChange={(e) => set({ ok: e.target.checked })} />
                <span>{t('anun.permiso')}</span>
              </label>
              {err('ok')}
              <input type="text" name="web" value={f.web} onChange={(e) => set({ web: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr" />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, borderTop: '3px solid var(--ink)', paddingTop: 22, justifyContent: 'space-between' }}>
                <a href={waLink(settings.ownerPhone, t('anun.ayuda_mensaje'))} target="_blank" rel="noopener" className="btn-w"><Icon name="wa" size={20} />{t('anun.ayuda')}</a>
                <button type="submit" className="btn-y" disabled={busy}><Icon name="wa" size={20} />{busy ? 'Un momento…' : t('anun.boton')}</button>
              </div>
            </form>
          )}
        </section>

        <aside className="sticky" style={{ display: 'flex', flexDirection: 'column', gap: 24, minWidth: 0 }}>
          <div className="promo" style={{ gap: 14 }}>
            <p className="mono" style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.08em' }}>{social ? t('anun.social') : free ? t('promo.titulo').toUpperCase() : t('anun.precio')}</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span className="stamp" style={{ fontSize: 88, fontWeight: 900, lineHeight: 0.85, letterSpacing: '-0.05em' }}>S/{free ? 0 : settings.adPrice}</span>
              <span style={{ fontSize: 18, fontWeight: 800 }}>{t('exp.dias')}</span>
            </div>
            <ul className="checks" style={{ fontSize: 16 }}>
              {lineas(t('anun.ventajas')).map((l) => <li key={l}><Icon name="check" size={20} stroke={3} />{l}</li>)}
            </ul>
          </div>
          <div style={{ background: 'var(--ink)', color: '#fff', border: '3px solid var(--ink)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--y)' }}>{t('anun.como')}</p>
            {lineas(t('anun.pasos')).map((l, i) => (
              <div key={l} style={{ display: 'flex', gap: 14, alignItems: 'baseline' }}>
                <span className="mono" style={{ fontSize: 28, fontWeight: 700, color: 'var(--y)' }}>{String(i + 1).padStart(2, '0')}</span>
                <span style={{ fontSize: 16, lineHeight: 1.4 }}>{l}</span>
              </div>
            ))}
          </div>
          <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
            {t('anun.horario')}
          </p>
        </aside>
      </div>
    </div>
  );
}
