-- Faro Central · estructura de la base de datos (MySQL 5.7+ / MariaDB 10.3+)
-- La crea sola la página /api/instalar.php. También se puede importar en phpMyAdmin.

CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(60) NOT NULL UNIQUE,
  clave_hash VARCHAR(255) NOT NULL,
  version_sesion INT UNSIGNED NOT NULL DEFAULT 1,
  creado DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ajustes (
  clave VARCHAR(60) NOT NULL PRIMARY KEY,
  valor MEDIUMTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categorias (
  clave VARCHAR(40) NOT NULL PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL,
  corto VARCHAR(40) NOT NULL,
  codigo VARCHAR(5) NOT NULL,
  lema VARCHAR(60) NOT NULL DEFAULT '',
  etiqueta VARCHAR(30) NOT NULL DEFAULT '',
  icono VARCHAR(30) NOT NULL DEFAULT 'star',
  nombre_precio VARCHAR(40) NOT NULL DEFAULT 'Precio',
  nota_precio VARCHAR(40) NOT NULL DEFAULT 'A tratar',
  gratis TINYINT(1) NOT NULL DEFAULT 0,
  mensual TINYINT(1) NOT NULL DEFAULT 0,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  orden INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS distritos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL UNIQUE,
  lat DECIMAL(9,6) NOT NULL,
  lng DECIMAL(9,6) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  orden INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- El código público es PG-00001, PG-00002… (se arma con el id)
CREATE TABLE IF NOT EXISTS anuncios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  categoria VARCHAR(40) NOT NULL,
  distrito_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  descripcion TEXT NOT NULL,
  precio DECIMAL(12,2) NULL,
  moneda ENUM('PEN','USD','NONE') NOT NULL DEFAULT 'NONE',
  precio_sufijo VARCHAR(40) NOT NULL DEFAULT '',
  precio_nota VARCHAR(40) NOT NULL DEFAULT '',
  etiquetas TEXT NOT NULL,
  lat DECIMAL(9,6) NOT NULL,
  lng DECIMAL(9,6) NOT NULL,
  exacto TINYINT(1) NOT NULL DEFAULT 0,
  estado ENUM('activo','pend','vendido','pausado') NOT NULL DEFAULT 'activo',
  destacado TINYINT(1) NOT NULL DEFAULT 0,
  cliente_nombre VARCHAR(80) NOT NULL,
  cliente_celular VARCHAR(20) NOT NULL,
  cliente_desde SMALLINT UNSIGNED NOT NULL,
  cliente_verificado TINYINT(1) NOT NULL DEFAULT 0,
  vistas INT UNSIGNED NOT NULL DEFAULT 0,
  contactos INT UNSIGNED NOT NULL DEFAULT 0,
  creado DATETIME NOT NULL,
  vence DATETIME NOT NULL,
  demo TINYINT(1) NOT NULL DEFAULT 0,
  KEY idx_publico (estado, vence),
  CONSTRAINT fk_anuncio_categoria FOREIGN KEY (categoria) REFERENCES categorias (clave) ON UPDATE CASCADE,
  CONSTRAINT fk_anuncio_distrito FOREIGN KEY (distrito_id) REFERENCES distritos (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS anuncio_fotos (
  anuncio_id INT UNSIGNED NOT NULL,
  orden TINYINT UNSIGNED NOT NULL,
  url VARCHAR(500) NOT NULL,
  etiqueta VARCHAR(80) NOT NULL DEFAULT '',
  PRIMARY KEY (anuncio_id, orden),
  CONSTRAINT fk_foto_anuncio FOREIGN KEY (anuncio_id) REFERENCES anuncios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS anuncio_vistas (
  anuncio_id INT UNSIGNED NOT NULL,
  fecha DATE NOT NULL,
  vistas INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (anuncio_id, fecha),
  CONSTRAINT fk_vista_anuncio FOREIGN KEY (anuncio_id) REFERENCES anuncios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS solicitudes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL,
  celular VARCHAR(20) NOT NULL,
  categoria VARCHAR(40) NOT NULL,
  distrito_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  descripcion TEXT NOT NULL,
  precio VARCHAR(60) NOT NULL DEFAULT '',
  estado ENUM('nueva','contactado','publicada','rechazada') NOT NULL DEFAULT 'nueva',
  nota VARCHAR(500) NOT NULL DEFAULT '',
  anuncio_id INT UNSIGNED NULL,
  creado DATETIME NOT NULL,
  demo TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_solicitud_categoria FOREIGN KEY (categoria) REFERENCES categorias (clave) ON UPDATE CASCADE,
  CONSTRAINT fk_solicitud_distrito FOREIGN KEY (distrito_id) REFERENCES distritos (id),
  CONSTRAINT fk_solicitud_anuncio FOREIGN KEY (anuncio_id) REFERENCES anuncios (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS solicitud_fotos (
  solicitud_id INT UNSIGNED NOT NULL,
  orden TINYINT UNSIGNED NOT NULL,
  url VARCHAR(500) NOT NULL,
  PRIMARY KEY (solicitud_id, orden),
  CONSTRAINT fk_foto_solicitud FOREIGN KEY (solicitud_id) REFERENCES solicitudes (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reportes y pagos guardan el id del anuncio sin llave foránea:
-- el historial se conserva aunque el anuncio se elimine.
CREATE TABLE IF NOT EXISTS reportes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  anuncio_id INT UNSIGNED NOT NULL,
  motivo VARCHAR(120) NOT NULL,
  detalle VARCHAR(1000) NOT NULL DEFAULT '',
  resuelto TINYINT(1) NOT NULL DEFAULT 0,
  creado DATETIME NOT NULL,
  demo TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pagos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  anuncio_id INT UNSIGNED NULL,
  concepto VARCHAR(120) NOT NULL,
  metodo ENUM('yape','plin','tarjeta','efectivo','gratis') NOT NULL,
  monto DECIMAL(10,2) NOT NULL DEFAULT 0,
  operacion VARCHAR(30) NOT NULL DEFAULT '',
  creado DATETIME NOT NULL,
  demo TINYINT(1) NOT NULL DEFAULT 0,
  KEY idx_pago_fecha (creado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS actividad (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  texto VARCHAR(255) NOT NULL,
  tipo VARCHAR(10) NOT NULL,
  creado DATETIME NOT NULL,
  demo TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Límite de intentos (ingreso al panel, formularios públicos, conteo de vistas)
CREATE TABLE IF NOT EXISTS intentos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  clave CHAR(64) NOT NULL,
  creado DATETIME NOT NULL,
  KEY idx_intento (clave, creado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
