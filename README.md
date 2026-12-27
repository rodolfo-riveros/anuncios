# Faro Central — Clasificados del Valle

Página de anuncios clasificados para el Valle Sagrado (Urubamba, Cusco – Perú). Los clientes envían su solicitud y el propietario la revisa, coordina el pago por WhatsApp y la publica desde un panel privado. Las personas desaparecidas y mascotas perdidas son siempre gratis.

| | |
|---|---|
| Página | [Astro 7](https://astro.build) + [React 19](https://react.dev), TypeScript, Leaflet |
| Servidor | PHP 8.0+ (`pdo_mysql`, `gd`), sin librerías externas |
| Base de datos | MySQL 5.7+ o MariaDB 10.3+ |

## Qué se administra en `/admin`

- **Solicitudes, anuncios, pagos y reportes**: publicar, editar, renovar, destacar, pausar, cerrar y eliminar.
- **WhatsApp**: el número que recibe a quienes quieren publicar (único canal de contacto y pago) y los mensajes que envías a tus clientes. Cambia el número de ejemplo antes de abrir el sitio.
- **Textos**: títulos, botones, pasos, consejos, términos, menú y descripción para Google.
- **Categorías y distritos**: crear, ordenar, ocultar y eliminar.
- **Ajustes**: nombre, logo, colores, precios, días de publicación, promoción, tipo de cambio, usuario y contraseña.

## Correr en tu computadora (XAMPP)

1. Pon el proyecto en `C:\xampp\htdocs\anuncios` y enciende **Apache** y **MySQL**.
2. En phpMyAdmin crea la base `faro_central` con cotejamiento `utf8mb4_unicode_ci`.
3. Copia `public/api/faro-config.example.php` a la raíz del proyecto como `faro-config.php`, complétalo e inventa una `clave_instalacion`.
4. `npm install` y `npm run dev`.
5. Abre `http://localhost:4321/api/instalar.php`, crea tu usuario y, si quieres, carga los anuncios de ejemplo.

La página queda en `http://localhost:4321` y el panel en `http://localhost:4321/admin`.
Si la carpeta tiene otro nombre, define `API_ORIGIN` (por ejemplo `http://localhost/otra/public`) antes de `npm run dev`.

## Subir a producción

Necesitas un hosting con **PHP 8 y MySQL** (cualquier plan con cPanel) y el sitio en la raíz de un dominio o subdominio. **Netlify y Vercel no sirven**: no ejecutan PHP ni tienen MySQL.

1. `npm run build` genera la carpeta `dist/`.
2. En el hosting crea una base de datos MySQL y un usuario con todos los permisos sobre ella.
3. Sube **el contenido** de `dist/` a `public_html/`, incluidos los archivos ocultos `.htaccess`.
4. Crea `faro-config.php` **un nivel arriba** de `public_html/`, con los datos de esa base y una `clave_instalacion` nueva. Hay un modelo en `dist/api/faro-config.example.php`.
5. Activa el certificado SSL (https) y abre `https://tudominio.com/api/instalar.php`.
6. Crea tu usuario. El instalador se bloquea solo al terminar.

Para **actualizar**, repite los pasos 1 y 3. No borres `public_html/uploads/`: ahí están las fotos de los anuncios.

**Con despliegue automático desde GitHub** (Hostinger): cada push a `main` publica el sitio y **vacía `public_html/`**. Define `carpeta_fotos` en `faro-config.php` para guardar las fotos fuera de esa carpeta.

**Respaldo:** exporta la base desde phpMyAdmin y descarga `uploads/` (o `carpeta_fotos`). Con eso se recupera todo.

Si el servidor usa Nginx en lugar de Apache, los `.htaccess` no funcionan: hay que impedir a mano la ejecución de PHP en `/uploads/` y el acceso a los `.sql` y `.json` de `/api/`.

## Estructura

```
public/api/       API en PHP: index.php (entrada), datos.php (lectura), acciones.php (escritura),
                  lib.php (conexión, sesión, fotos), instalar.php, esquema.sql
public/uploads/   Fotos subidas (no van a git)
src/lib/store.ts  Estado y comunicación con la API
src/lib/textos.ts Textos editables y sus valores originales
src/components/   Página pública · components/admin/ panel
```
