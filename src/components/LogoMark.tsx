import { useStore } from '../lib/store';

/**
 * Logo del sitio: el que se subió en Panel → Ajustes o, si no hay, el isotipo original.
 * El contorno y la torre usan currentColor; las franjas, --lm-stripe.
 */
export default function LogoMark() {
  const logo = useStore((s) => s.settings.logo);
  if (logo) return <img src={logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M18 5h28l14 27-14 27H18L4 32z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M30 18 64 5v17z" fill="#FFC300" />
      <path d="M30 22 64 27v11z" fill="#FFD60A" />
      <path d="M26 9l5 6H21z" fill="currentColor" />
      <rect x="22" y="15" width="8" height="8" fill="currentColor" />
      <rect x="24" y="17" width="4" height="5" fill="#FFC300" />
      <rect x="19" y="23" width="14" height="3" fill="currentColor" />
      <path d="M21 26h10l3 28H18z" fill="currentColor" />
      <path d="M20.4 33.5 31.7 29.5l.5 5-12.4 4.5z" style={{ fill: 'var(--lm-stripe,#001D3D)' }} />
      <path d="M19.3 44.5 32.9 40l.6 5.5-14.9 5z" style={{ fill: 'var(--lm-stripe,#001D3D)' }} />
      <rect x="14" y="54" width="24" height="3.5" fill="currentColor" />
    </svg>
  );
}
