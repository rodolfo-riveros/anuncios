import { createHash } from 'node:crypto';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// En desarrollo, PHP lo atiende Apache de XAMPP. Si la carpeta tiene otro nombre: API_ORIGIN=http://localhost/otra/public
const php = process.env.API_ORIGIN ?? 'http://localhost/anuncios/public';

/**
 * Quita lo que no debe subirse a producción (fotos y configuración de esta computadora)
 * y escribe en .htaccess la política CSP: solo se ejecutan los scripts que generó esta compilación.
 */
const prepararDist = {
  name: 'preparar-dist',
  hooks: {
    /** @param {{ dir: URL }} o */
    'astro:build:done': async ({ dir }) => {
      await rm(new URL('api/faro-config.php', dir), { force: true });
      for (const f of await readdir(new URL('uploads/', dir)).catch(() => [])) {
        if (f !== '.htaccess') await rm(new URL(`uploads/${f}`, dir), { force: true });
      }

      const hashes = new Set();
      for (const f of await readdir(dir, { recursive: true })) {
        if (!f.endsWith('.html')) continue;
        const html = await readFile(new URL(f.replaceAll('\\', '/'), dir), 'utf8');
        for (const [, attrs, js] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
          if (!attrs.includes('src=') && js) hashes.add(`'sha256-${createHash('sha256').update(js).digest('base64')}'`);
        }
      }
      const csp = [
        "default-src 'self'",
        `script-src 'self' ${[...hashes].join(' ')}`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https://images.unsplash.com https://*.tile.openstreetmap.org",
        "font-src 'self' data:",
        "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
      ].join('; ');
      const ht = new URL('.htaccess', dir);
      const txt = await readFile(ht, 'utf8');
      if (!txt.includes('#CSP#')) throw new Error('Falta la marca #CSP# en public/.htaccess');
      await writeFile(ht, txt.replace('#CSP#', `Header setifempty Content-Security-Policy "${csp}"`));
    },
  },
};

export default defineConfig({
  integrations: [react(), prepararDist],
  trailingSlash: 'ignore',
  redirects: {
    '/publicar': '/anunciate',
    '/panel': '/admin',
  },
  vite: {
    server: { proxy: { '/api': php, '/uploads': php } },
  },
});
