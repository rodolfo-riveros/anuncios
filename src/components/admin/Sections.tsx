import { useEffect, useMemo, useState } from 'react';
import { CAT, CATEGORIES, PAY_NAME, type Ad, type CatKey, type PayMethod, type RequestStatus } from '../../lib/data';
import { daysLeft, fmtDate, fmtNum, fmtPrice, isFreeNow, isSocial, liveStatus, norm, shortName, timeAgo, url, waLink, type LiveStatus } from '../../lib/format';
import {
  addPayment, boostAd, deleteAd, deletePayment, deleteReport, deleteRequest, renewAd, resolveReport, setAdStatus, setRequestStatus, unboostAd, useStore, useT,
} from '../../lib/store';
import { Photo } from '../AdCard';
import Icon from '../Icon';
import type { Nav } from './Admin';
import { Confirm, Head, Modal, PayModal } from './ui';

/* ---------------- Solicitudes ---------------- */

const REQ_TABS: [RequestStatus, string][] = [['nueva', 'Nuevas'], ['contactado', 'Contactados'], ['publicada', 'Publicadas'], ['rechazada', 'Rechazadas']];

export function Requests({ go }: Nav) {
  const requests = useStore((s) => s.requests);
  const t = useT();
  const [borrar, setBorrar] = useState<string | null>(null);
  const focus = useMemo(() => new URLSearchParams(location.search).get('ver'), []);
  const [tab, setTab] = useState<RequestStatus>(() => requests.find((r) => r.id === focus)?.status ?? 'nueva');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [zoom, setZoom] = useState<string | null>(null);
  const list = requests.filter((r) => r.status === tab);

  useEffect(() => {
    if (focus) document.getElementById(focus)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  return (
    <>
      <Head kicker="DESDE EL FORMULARIO “ANÚNCIATE”" title="Solicitudes" />
      <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '4px 6px 8px 0' }} role="tablist">
        {REQ_TABS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>
            {l}<span className="n">{requests.filter((r) => r.status === k).length}</span>
          </button>
        ))}
      </div>

      {list.length === 0 && <div className="empty">No hay solicitudes en esta lista.</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {list.map((r, i) => {
          const free = isFreeNow(r.cat);
          const msg = t(isSocial(r.cat) ? 'wa.social' : free ? 'wa.gratis' : 'wa.cobro', { cliente: shortName(r.name), titulo: r.title, codigo: r.id });
          return (
            <article key={r.id} id={r.id} className="box" style={{ padding: 22, gap: 14, boxShadow: r.id === focus ? '6px 6px 0 var(--y), 6px 6px 0 3px var(--ink)' : '5px 5px 0 var(--ink)', animation: `fadeUp .4s ${i * 50}ms both` }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span className="badge b-activo">{r.id}</span>
                <span className="badge" style={{ background: '#fff' }}>{CAT[r.cat]!.short}</span>
                {free && <span className="badge" style={{ background: 'var(--y)' }}>GRATIS</span>}
                <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{timeAgo(r.createdAt).toUpperCase()} · {r.district.toUpperCase()}</span>
              </div>
              <h3 style={{ fontSize: 22, fontWeight: 900 }}>{r.title}</h3>
              <p style={{ fontSize: 16, lineHeight: 1.5 }}>{r.desc}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 22px', fontSize: 15 }}>
                <span><b>Precio:</b> {r.price || '—'}</span>
                <span><b>Cliente:</b> {r.name}</span>
                <span><b>WhatsApp:</b> <span className="mono">{r.phone}</span></span>
              </div>
              {r.photos.length > 0 && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {r.photos.map((p, k) => (
                    <button key={k} type="button" className="ph thumb" style={{ width: 110, height: 80 }} onClick={() => setZoom(p)} aria-label={`Ver foto ${k + 1}`}>
                      <img src={p} alt="" />
                    </button>
                  ))}
                </div>
              )}
              {r.note && <p style={{ fontSize: 14, padding: '8px 12px', background: '#fffbe0', border: '2px solid var(--ink)' }}><b>Nota:</b> {r.note}</p>}
              {(r.status === 'nueva' || r.status === 'contactado') && (
                <input className="inp" style={{ minHeight: 44, fontSize: 15 }} maxLength={500} placeholder="Nota interna y Enter (ej. pagará mañana)" value={notes[r.id] ?? ''}
                  onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter' && notes[r.id]) { void setRequestStatus(r.id, r.status, notes[r.id], 'Nota guardada').then((ok) => ok && setNotes((n) => ({ ...n, [r.id]: '' }))); } }} />
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <a className="act" style={{ background: 'var(--wa)' }} href={waLink(r.phone, msg)} target="_blank" rel="noopener"
                  onClick={() => r.status === 'nueva' && void setRequestStatus(r.id, 'contactado')}>
                  <Icon name="wa" size={16} />Escribir al cliente
                </a>
                {r.status === 'nueva' && <button type="button" className="act" onClick={() => void setRequestStatus(r.id, 'contactado', undefined, 'Marcada como contactada')}>Marcar contactado</button>}
                {(r.status === 'nueva' || r.status === 'contactado') && (
                  <>
                    <button type="button" className="act k" onClick={() => go('editar', { sol: r.id })}>Crear y publicar anuncio</button>
                    <button type="button" className="act danger" onClick={() => void setRequestStatus(r.id, 'rechazada', notes[r.id] || undefined, 'Solicitud rechazada')}>Rechazar</button>
                  </>
                )}
                {r.status === 'publicada' && r.adId && <a className="act k" href={url(`/anuncio?id=${r.adId}`)} target="_blank" rel="noopener">Ver anuncio {r.adId}</a>}
                {r.status === 'rechazada' && <button type="button" className="act" onClick={() => void setRequestStatus(r.id, 'nueva')}>Volver a nuevas</button>}
                <button type="button" className="act danger" aria-label={`Eliminar solicitud ${r.id}`} title="Eliminar" onClick={() => setBorrar(r.id)}><Icon name="trash" size={16} /></button>
              </div>
            </article>
          );
        })}
      </div>
      {borrar && (
        <Confirm title="¿Eliminar esta solicitud?" text={`${borrar} se borrará para siempre, con sus fotos. Si ya se publicó, el anuncio se conserva.`} onClose={() => setBorrar(null)} onConfirm={() => void deleteRequest(borrar)} />
      )}
      {zoom && (
        <div className="lightbox" onClick={() => setZoom(null)} role="dialog" aria-label="Foto">
          <img src={zoom} alt="" style={{ maxWidth: '100%', maxHeight: '85vh', border: '3px solid var(--y)' }} />
        </div>
      )}
    </>
  );
}

/* ---------------- Anuncios ---------------- */

const LBL: Record<LiveStatus, string> = { activo: 'ACTIVO', vence: 'POR VENCER', vencido: 'VENCIDO', pend: 'PENDIENTE DE PAGO', vendido: 'CERRADO', pausado: 'PAUSADO' };
const TABS: [LiveStatus | 'todos', string][] = [['todos', 'Todos'], ['activo', 'Activos'], ['vence', 'Por vencer'], ['vencido', 'Vencidos'], ['pend', 'Pendientes'], ['pausado', 'Pausados'], ['vendido', 'Cerrados']];

export function AdsAdmin({ go }: Nav) {
  const ads = useStore((s) => s.ads);
  const settings = useStore((s) => s.settings);
  const [tab, setTab] = useState<LiveStatus | 'todos'>(() => (new URLSearchParams(location.search).get('estado') as LiveStatus) || 'todos');
  const [cat, setCat] = useState<CatKey | ''>('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'recientes' | 'vistas' | 'vence'>('recientes');
  const [confirm, setConfirm] = useState<Ad | null>(null);
  const [payFor, setPayFor] = useState<{ ad: Ad; kind: 'renew' | 'boost' } | null>(null);
  const now = Date.now();

  const withSt = useMemo(() => ads.map((a) => ({ a, st: liveStatus(a, now) })), [ads]);
  const list = withSt
    .filter((x) => tab === 'todos' || x.st === tab)
    .filter((x) => !cat || x.a.cat === cat)
    .filter((x) => !q || norm(`${x.a.id} ${x.a.title} ${x.a.seller.name} ${x.a.seller.phone} ${x.a.district}`).includes(norm(q)))
    .sort((x, y) => (sort === 'vistas' ? y.a.views - x.a.views : sort === 'vence' ? x.a.expiresAt - y.a.expiresAt : y.a.createdAt - x.a.createdAt));

  return (
    <>
      <Head kicker={`${ads.length} ANUNCIOS EN TOTAL`} title="Anuncios">
        <button type="button" className="btn-y" onClick={() => go('editar')}><Icon name="plus" size={20} stroke={3} />Publicar anuncio</button>
      </Head>

      <div className="toolbar" style={{ marginBottom: 0 }}>
        <input className="sel" style={{ flex: '1 1 240px' }} placeholder="Buscar por título, ID, cliente o celular…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar anuncios" />
        <select className="sel" value={cat} onChange={(e) => setCat(e.target.value as CatKey | '')} aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
        </select>
        <select className="sel" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Ordenar">
          <option value="recientes">Más recientes</option>
          <option value="vistas">Más vistos</option>
          <option value="vence">Vencen antes</option>
        </select>
      </div>
      <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '4px 6px 8px 0' }} role="tablist" aria-label="Filtrar por estado">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>
            {l}<span className="n">{k === 'todos' ? ads.length : withSt.filter((x) => x.st === k).length}</span>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {list.map(({ a, st }, i) => {
          const isLive = st === 'activo' || st === 'vence';
          const d = Math.max(0, daysLeft(a, now));
          const free = isSocial(a.cat);
          return (
            <article key={a.id} className="row" style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
              <Photo ad={a} label={CAT[a.cat]!.code} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <span className={`badge b-${st === 'pausado' ? 'vencido' : st}`}>{LBL[st]}</span>
                  {a.top && isLive && <span className="badge" style={{ background: 'var(--y)' }}>★ DESTACADO</span>}
                  {free && <span className="badge" style={{ background: '#fff' }}>GRATIS</span>}
                  <span className="mono" style={{ fontSize: 11, color: '#666' }}>{a.id} · {CAT[a.cat]!.short}</span>
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.2 }}>
                  <a href={url(`/anuncio?id=${a.id}`)} target="_blank" rel="noopener">{a.title}</a>
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 16px', fontSize: 13, color: '#333' }}>
                  <b>{fmtPrice(a)}</b>
                  <span>{a.seller.name} · <span className="mono">{a.seller.phone}</span></span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span className="bar" style={{ width: 100 }}><span className="fill" style={{ width: `${isLive ? Math.min(100, Math.round((d / settings.adDays) * 100)) : 0}%` }} /></span>
                    <b>{st === 'pend' ? 'Sin publicar' : st === 'vendido' ? 'Cerrado' : st === 'pausado' ? 'Oculto' : isLive ? `${d} día${d === 1 ? '' : 's'}` : 'Venció'}</b>
                  </span>
                  <span className="mono" style={{ fontWeight: 700 }}>{fmtNum(a.views)} vistas · {fmtNum(a.wa)} WA</span>
                </div>
              </div>
              <div className="acts" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end', maxWidth: 360 }}>
                {st === 'pend' && <button type="button" className="act k" onClick={() => go('editar', { id: a.id })}>Registrar pago</button>}
                {(st === 'vence' || st === 'vencido') && <button type="button" className="act k" onClick={() => setPayFor({ ad: a, kind: 'renew' })}>Renovar</button>}
                {isLive && !a.top && !free && <button type="button" className="act y" onClick={() => setPayFor({ ad: a, kind: 'boost' })}>Destacar</button>}
                {isLive && a.top && <button type="button" className="act" onClick={() => void unboostAd(a.id)}>Quitar ★</button>}
                <button type="button" className="act" onClick={() => go('editar', { id: a.id })}>Editar</button>
                {isLive && <button type="button" className="act" onClick={() => void setAdStatus(a.id, 'vendido', free ? '¡Qué bien! Marcado como encontrado' : 'Marcado como vendido')}>{free ? 'Encontrado' : 'Vendido'}</button>}
                {isLive && <button type="button" className="act" onClick={() => void setAdStatus(a.id, 'pausado', 'Anuncio pausado (oculto)')}>Pausar</button>}
                {(st === 'pausado' || st === 'vendido') && <button type="button" className="act" onClick={() => void setAdStatus(a.id, 'activo', 'Anuncio reactivado')}>Reactivar</button>}
                <a className="act" href={waLink(a.seller.phone, `Hola ${a.seller.name.split(' ')[0]}, te escribimos de ${settings.ownerName} sobre tu anuncio "${a.title}".`)} target="_blank" rel="noopener" aria-label="WhatsApp al cliente" title="WhatsApp al cliente"><Icon name="wa" size={16} /></a>
                <button type="button" className="act danger" aria-label={`Eliminar ${a.title}`} title="Eliminar" onClick={() => setConfirm(a)}><Icon name="trash" size={16} /></button>
              </div>
              {st === 'vendido' && <span className="sold" aria-hidden="true">{free ? '¡ENCONTRADO!' : '¡VENDIDO!'}</span>}
            </article>
          );
        })}
        {list.length === 0 && <div className="empty">No hay anuncios con esos filtros.</div>}
      </div>

      {confirm && (
        <Modal onClose={() => setConfirm(null)} title="¿Eliminar este anuncio?">
          <p style={{ fontSize: 16 }}>“{confirm.title}” ({confirm.id}) se borrará para siempre. Si solo quieres ocultarlo, usa “Pausar”.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button type="button" className="btn-w" onClick={() => setConfirm(null)} autoFocus>Cancelar</button>
            <button type="button" className="btn-k" onClick={() => { void deleteAd(confirm.id); setConfirm(null); }}>Eliminar</button>
          </div>
        </Modal>
      )}
      {payFor && (
        <PayModal
          title={payFor.kind === 'renew' ? `Renovar ${settings.adDays} días` : 'Destacar anuncio'}
          amount={payFor.kind === 'renew' ? settings.adPrice : settings.topPrice}
          free={isFreeNow(payFor.ad.cat)}
          onClose={() => setPayFor(null)}
          onConfirm={(m) => {
            if (payFor.kind === 'renew') void renewAd(payFor.ad.id, m);
            else void boostAd(payFor.ad.id, m);
            setPayFor(null);
          }}
        />
      )}
    </>
  );
}

/* ---------------- Pagos ---------------- */

/** Excel ejecuta las celdas que empiezan con = + - @: se neutralizan porque el texto puede venir de un cliente */
const celda = (s: string) => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);

export function Payments() {
  const payments = useStore((s) => s.payments);
  const months = useMemo(() => {
    const set = new Map<string, string>();
    for (const p of payments) {
      const d = new Date(p.at);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      set.set(k, d.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }));
    }
    return [...set.entries()];
  }, [payments]);
  const [month, setMonth] = useState(months[0]?.[0] ?? '');
  const [nuevo, setNuevo] = useState(false);
  const [borrar, setBorrar] = useState<string | null>(null);
  const list = payments.filter((p) => {
    const d = new Date(p.at);
    return !month || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === month;
  });
  const total = list.reduce((s, p) => s + p.amount, 0);
  const byMethod = (['yape', 'plin', 'efectivo', 'tarjeta', 'gratis'] as PayMethod[]).map((m) => ({ m, n: list.filter((p) => p.method === m).length, s: list.filter((p) => p.method === m).reduce((a, p) => a + p.amount, 0) }));
  const max = Math.max(1, ...byMethod.map((b) => b.s));

  const exportCsv = () => {
    const rows = [['fecha', 'anuncio', 'concepto', 'metodo', 'monto', 'operacion'], ...list.map((p) => [new Date(p.at).toISOString().slice(0, 16).replace('T', ' '), p.adId, p.concept, PAY_NAME[p.method], p.amount.toFixed(2), p.op ?? ''])];
    const csv = rows.map((r) => r.map((c) => `"${celda(String(c)).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `faro-pagos-${month || 'todo'}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <Head kicker={`TOTAL · S/ ${total.toFixed(2)} · ${list.length} PAGOS`} title="Pagos">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select className="sel" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Mes">
            {months.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            <option value="">Todo el historial</option>
          </select>
          <button type="button" className="act k" style={{ minHeight: 46 }} onClick={() => setNuevo(true)}><Icon name="plus" size={16} />Registrar pago</button>
          <button type="button" className="act" style={{ minHeight: 46 }} onClick={exportCsv}><Icon name="upload" size={16} />Exportar Excel (CSV)</button>
        </div>
      </Head>
      <section className="box" style={{ padding: 24, gap: 12 }}>
        <h2 style={{ fontSize: 20 }}>Por método de pago</h2>
        {byMethod.map((b) => (
          <div key={b.m} style={{ display: 'grid', gridTemplateColumns: '90px 1fr 110px', gap: 12, alignItems: 'center', fontSize: 15 }}>
            <b>{PAY_NAME[b.m]}</b>
            <span style={{ height: 18, border: '2px solid var(--ink)', background: '#fff' }}><span className="fill" style={{ width: `${(b.s / max) * 100}%`, background: b.m === 'yape' ? '#742284' : b.m === 'plin' ? '#00b4c5' : 'var(--ink)' }} /></span>
            <span className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>S/ {b.s.toFixed(2)} · {b.n}</span>
          </div>
        ))}
      </section>
      <section className="box" style={{ padding: 24, gap: 12 }}>
        {list.length === 0 && <p>Sin pagos en este periodo.</p>}
        {list.map((p) => (
          <div key={p.id} className="line" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <b>{p.concept}</b>
              <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                {fmtDate(p.at).toUpperCase()} · {PAY_NAME[p.method].toUpperCase()}{p.op ? ` · OP ${p.op}` : ''}{p.adId && ` · ${p.adId}`}
              </span>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="mono" style={{ fontWeight: 700, fontSize: 18 }}>S/ {p.amount.toFixed(2)}</span>
              <button type="button" className="act danger" aria-label={`Eliminar pago ${p.concept}`} title="Eliminar" onClick={() => setBorrar(p.id)}><Icon name="trash" size={16} /></button>
            </span>
          </div>
        ))}
      </section>
      {nuevo && <NewPayment onClose={() => setNuevo(false)} />}
      {borrar && <Confirm title="¿Eliminar este pago?" text="Se quitará del historial y de los totales. No se puede deshacer." onClose={() => setBorrar(null)} onConfirm={() => void deletePayment(borrar)} />}
    </>
  );
}

/** Ingresos que no vienen de publicar un anuncio (banner, venta en tienda, etc.) */
function NewPayment({ onClose }: { onClose: () => void }) {
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PayMethod>('yape');
  const [op, setOp] = useState('');
  return (
    <Modal title="Registrar pago" onClose={onClose}>
      <form style={{ display: 'flex', flexDirection: 'column', gap: 16 }} onSubmit={async (e) => { e.preventDefault(); if (await addPayment({ concept, method, amount: Number(amount), op })) onClose(); }}>
        <label className="fld">Concepto<input className="inp" value={concept} minLength={3} maxLength={100} required autoFocus onChange={(e) => setConcept(e.target.value)} placeholder="Ej. Publicidad en portada" /></label>
        <label className="fld">Monto (S/)<input className="inp" type="number" min={0} step={0.1} value={amount} required onChange={(e) => setAmount(e.target.value)} /></label>
        <label className="fld">Método
          <select className="inp" value={method} onChange={(e) => setMethod(e.target.value as PayMethod)}>
            {(['yape', 'plin', 'efectivo', 'tarjeta'] as PayMethod[]).map((m) => <option key={m} value={m}>{PAY_NAME[m]}</option>)}
          </select>
        </label>
        <label className="fld">N.º de operación (opcional)<input className="inp" inputMode="numeric" value={op} onChange={(e) => setOp(e.target.value.replace(/\D/g, '').slice(0, 12))} /></label>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button type="button" className="btn-w" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-y">Registrar</button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- Reportes ---------------- */

export function Reports({ go }: Nav) {
  const reports = useStore((s) => s.reports);
  const ads = useStore((s) => s.ads);
  const [showAll, setShowAll] = useState(false);
  const list = reports.filter((r) => showAll || !r.resolved);
  return (
    <>
      <Head kicker="DENUNCIAS DE LOS VISITANTES" title="Reportes">
        <label className="ck"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />Mostrar resueltos</label>
      </Head>
      {list.length === 0 && <div className="empty"><Icon name="shield" size={40} />No hay reportes pendientes.</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {list.map((r) => {
          const ad = ads.find((a) => a.id === r.adId);
          return (
            <article key={r.id} className="box" style={{ padding: 22, gap: 10, opacity: r.resolved ? 0.6 : 1, boxShadow: r.resolved ? 'none' : '5px 5px 0 var(--ink)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span className="badge" style={{ background: r.resolved ? '#fff' : 'var(--orange)' }}>{r.resolved ? 'RESUELTO' : 'ABIERTO'}</span>
                <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{r.adId} · {timeAgo(r.createdAt).toUpperCase()}</span>
              </div>
              <h3 style={{ fontSize: 19, fontWeight: 800 }}>{ad?.title ?? 'Anuncio eliminado'}</h3>
              <p style={{ fontSize: 16 }}><b>{r.reason}.</b> {r.detail}</p>
              {!r.resolved && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {ad && <a className="act" href={url(`/anuncio?id=${ad.id}`)} target="_blank" rel="noopener">Ver anuncio</a>}
                  {ad && ad.status !== 'pausado' && ad.status !== 'pend' && <button type="button" className="act k" onClick={() => void setAdStatus(ad.id, 'pausado', '').then((ok) => ok && resolveReport(r.id, 'Anuncio pausado y reporte resuelto'))}>Pausar anuncio</button>}
                  {ad && <button type="button" className="act" onClick={() => go('editar', { id: ad.id })}>Corregir</button>}
                  <button type="button" className="act" onClick={() => void resolveReport(r.id, 'Reporte descartado')}>Descartar</button>
                </div>
              )}
              {r.resolved && <button type="button" className="act danger" style={{ alignSelf: 'flex-start' }} onClick={() => void deleteReport(r.id)}><Icon name="trash" size={16} />Eliminar</button>}
            </article>
          );
        })}
      </div>
    </>
  );
}
