import type { ComponentType } from 'react';
import { cargar, useStore } from '../lib/store';
import Icon from './Icon';

/** Muestra el componente recién cuando llegaron los datos del servidor */
export default function conDatos<P extends object>(C: ComponentType<P>) {
  return function ConDatos(props: P) {
    const ready = useStore((s) => s.ready);
    const error = useStore((s) => s.error);
    if (ready) return <C {...props} />;
    return (
      <div className="wrap" style={{ padding: '80px 32px', minHeight: '60vh' }}>
        {error ? (
          <div className="empty" role="alert">
            <Icon name="flag" size={40} />
            {error}
            <button type="button" className="btn-y" onClick={() => void cargar()}>Reintentar</button>
          </div>
        ) : (
          <p className="kicker">CARGANDO…</p>
        )}
      </div>
    );
  };
}
