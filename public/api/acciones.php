<?php
declare(strict_types=1);

/* Escritura. Cada función recibe los datos ya decodificados y devuelve campos extra para la respuesta. */

function filaAnuncio(array $d): array
{
    $a = q('SELECT * FROM anuncios WHERE id = ?', [idDe($d['id'] ?? null)])->fetch();
    if (!$a) throw new ErrorApi('Ese anuncio ya no existe.', 404);
    return $a;
}

function filaSolicitud(mixed $id): array
{
    $s = q('SELECT * FROM solicitudes WHERE id = ?', [idDe($id)])->fetch();
    if (!$s) throw new ErrorApi('Esa solicitud ya no existe.', 404);
    return $s;
}

function filaCategoria(mixed $clave, bool $soloActiva = false): array
{
    $c = is_string($clave) ? q('SELECT * FROM categorias WHERE clave = ?', [$clave])->fetch() : false;
    if (!$c || ($soloActiva && !$c['activo'])) throw new ErrorApi('Elige una categoría válida.');
    return $c;
}

function idDistrito(mixed $nombre, bool $soloActivo = false): int
{
    $r = is_string($nombre) ? q('SELECT id, activo FROM distritos WHERE nombre = ?', [$nombre])->fetch() : false;
    if (!$r || ($soloActivo && !$r['activo'])) throw new ErrorApi('Elige un distrito válido.');
    return (int) $r['id'];
}

function insertarPago(?int $anuncio, string $concepto, string $metodo, float $monto, string $op = ''): void
{
    q('INSERT INTO pagos (anuncio_id, concepto, metodo, monto, operacion, creado) VALUES (?, ?, ?, ?, ?, ?)',
        [$anuncio, recortar($concepto, 110), $metodo, $metodo === 'gratis' ? 0 : $monto, $op, fecha()]);
}

function fotosDe(string $tabla, string $col, int $id): array
{
    return q("SELECT url FROM $tabla WHERE $col = ?", [$id])->fetchAll(PDO::FETCH_COLUMN);
}

/** Ayuda social y promoción: no se cobra, aunque el panel envíe otro método */
function metodoCobro(array $anuncio, string $metodo, array $aj): string
{
    return promoActiva($aj) || filaCategoria($anuncio['categoria'])['gratis'] ? 'gratis' : $metodo;
}

/* ================= Público ================= */

function accSolicitud(array $d): array
{
    if (!empty($d['web'])) return ['id' => 'SOL-0000']; // campo trampa: solo lo llenan los robots
    $cat = filaCategoria($d['cat'] ?? null, true);
    $dist = idDistrito($d['district'] ?? null, true);
    $v = [
        texto($d, 'name', 2, 80, 'Tu nombre'), celular($d), $cat['clave'], $dist,
        texto($d, 'title', 8, 80, 'El título'), texto($d, 'desc', 15, 1500, 'La descripción'), texto($d, 'price', 0, 60, 'El precio'), fecha(),
    ];
    limitar('solicitud', 10, 60);
    // tope general, por si el abuso llega desde muchas conexiones a la vez
    if ((int) q('SELECT COUNT(*) FROM solicitudes WHERE creado > ?', [date('Y-m-d H:i:s', time() - 3600)])->fetchColumn() >= 100) {
        throw new ErrorApi('Estamos recibiendo muchas solicitudes. Escríbenos directo por WhatsApp.', 429);
    }
    $id = transaccion(function () use ($d, $v) {
        $fotos = procesarFotos($d['photos'] ?? [], 5);
        q('INSERT INTO solicitudes (nombre, celular, categoria, distrito_id, titulo, descripcion, precio, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', $v);
        $id = (int) db()->lastInsertId();
        foreach ($fotos as $i => $u) q('INSERT INTO solicitud_fotos (solicitud_id, orden, url) VALUES (?, ?, ?)', [$id, $i, $u]);
        registrar("Nueva solicitud de {$v[0]}: “{$v[4]}”", 'req');
        return $id;
    });
    return ['id' => codigo(PREFIJO_SOL, $id, 4)];
}

function accReporte(array $d): array
{
    $a = filaAnuncio($d);
    $motivo = texto($d, 'reason', 1, 120, 'El motivo');
    $detalle = texto($d, 'detail', 0, 1000, 'El detalle');
    limitar('reporte', 10, 60);
    q('INSERT INTO reportes (anuncio_id, motivo, detalle, creado) VALUES (?, ?, ?, ?)', [$a['id'], $motivo, $detalle, fecha()]);
    registrar("Nuevo reporte sobre “{$a['titulo']}”: $motivo", 'rep');
    return [];
}

/** Vista o clic a WhatsApp. Se cuenta una vez cada 30 minutos por visitante; el administrador no cuenta. */
function accContar(array $d): array
{
    $tipo = opcion($d['tipo'] ?? null, ['vista', 'wa'], 'El tipo');
    $id = idDe($d['id'] ?? null);
    if (admin() || !$id || intentos("$tipo:$id", 30)) return [];
    if (!q("SELECT 1 FROM anuncios WHERE id = ? AND estado = 'activo' AND vence > ?", [$id, fecha()])->fetchColumn()) return [];
    anotarIntento("$tipo:$id");
    if ($tipo === 'wa') {
        q('UPDATE anuncios SET contactos = contactos + 1 WHERE id = ?', [$id]);
    } else {
        q('UPDATE anuncios SET vistas = vistas + 1 WHERE id = ?', [$id]);
        q('INSERT INTO anuncio_vistas (anuncio_id, fecha, vistas) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE vistas = vistas + 1', [$id, date('Y-m-d')]);
    }
    return [];
}

function accEntrar(array $d): array
{
    if (intentos('ingreso', 15) >= 8) throw new ErrorApi('Demasiados intentos. Espera 15 minutos y vuelve a probar.', 429);
    $usuario = is_string($d['user'] ?? null) ? trim($d['user']) : '';
    $clave = is_string($d['pass'] ?? null) ? $d['pass'] : '';
    $u = q('SELECT * FROM usuarios WHERE usuario = ?', [$usuario])->fetch();
    // también se comprueba un hash cuando el usuario no existe, para no revelarlo por el tiempo de respuesta
    $hash = $u['clave_hash'] ?? password_hash('x', PASSWORD_DEFAULT);
    if (!password_verify($clave, $hash) || !$u) {
        anotarIntento('ingreso');
        throw new ErrorApi('Usuario o contraseña incorrectos.', 401);
    }
    iniciarSesion((int) $u['id']);
    return [];
}

function accSalir(): array
{
    if (!empty($_COOKIE['faro_admin'])) {
        abrirSesion();
        $_SESSION = [];
        session_destroy();
        setcookie('faro_admin', '', ['expires' => 1, 'path' => '/', 'httponly' => true, 'samesite' => 'Strict', 'secure' => esHttps()]);
    }
    return [];
}

/* ================= Anuncios ================= */

function accAnuncioGuardar(array $d): array
{
    $aj = ajustes();
    $previo = !empty($d['id']) ? filaAnuncio($d) : null;
    $sol = !empty($d['requestId']) ? filaSolicitud($d['requestId']) : null;
    $cat = filaCategoria($d['cat'] ?? null);
    $moneda = opcion($d['currency'] ?? null, ['PEN', 'USD', 'NONE'], 'La moneda');
    $etiquetas = [];
    foreach (is_array($d['tags'] ?? null) ? array_slice($d['tags'], 0, 8) : [] as $t) {
        if (is_string($t) && trim($t) !== '') $etiquetas[] = recortar(trim($t), 40);
    }
    $campos = [
        'categoria' => $cat['clave'],
        'distrito_id' => idDistrito($d['district'] ?? null),
        'titulo' => texto($d, 'title', 8, 80, 'El título'),
        'descripcion' => texto($d, 'desc', 20, 1500, 'La descripción'),
        'moneda' => $moneda,
        'precio' => $moneda === 'NONE' ? null : numero($d, 'price', 0.01, 999999999, 'El precio'),
        'precio_sufijo' => $moneda === 'NONE' ? '' : texto($d, 'priceSuffix', 0, 40, 'El texto del precio'),
        'precio_nota' => $moneda === 'NONE' ? (texto($d, 'priceNote', 0, 40, 'El texto del precio') ?: $cat['nota_precio']) : '',
        'etiquetas' => json_encode($etiquetas, JSON_UNESCAPED_UNICODE),
        'lat' => numero($d, 'lat', -90, 90, 'La ubicación'),
        'lng' => numero($d, 'lng', -180, 180, 'La ubicación'),
        'exacto' => (int) !empty($d['exact']),
        'cliente_nombre' => texto($d, 'name', 2, 80, 'El nombre del anunciante'),
        'cliente_celular' => celular($d),
        'cliente_verificado' => (int) !empty($d['verified']),
        'demo' => 0,
    ];

    $gratis = $cat['gratis'] || promoActiva($aj);
    $cobrar = !$previo || $previo['estado'] === 'pend';
    $pend = false;
    $metodo = 'gratis';
    $destacar = false;
    if ($cobrar) {
        $pago = opcion($d['pay'] ?? null, [...METODOS, 'pendiente'], 'El método de pago');
        $pend = $pago === 'pendiente';
        $metodo = $gratis || $pend ? 'gratis' : $pago;
        $destacar = !empty($d['boost']) && !$pend;
        $campos['estado'] = $pend ? 'pend' : 'activo';
        if (!$previo || !$pend) {
            $campos['creado'] = fecha();
            $campos['vence'] = fecha((time() + $aj['adDays'] * 86400) * 1000);
        }
        if ($destacar) $campos['destacado'] = 1;
    } elseif (isset($d['expiresAt'])) {
        $campos['vence'] = fecha(numero($d, 'expiresAt', 946684800000, 4102444800000, 'La fecha de vencimiento'));
    }
    if (!$previo) $campos['cliente_desde'] = (int) date('Y');
    $op = preg_replace('/\D/', '', is_scalar($d['op'] ?? null) ? (string) $d['op'] : '');

    $antes = $previo ? fotosDe('anuncio_fotos', 'anuncio_id', (int) $previo['id']) : [];
    $id = transaccion(function () use ($d, $aj, $previo, $sol, $campos, $cobrar, $pend, $metodo, $destacar, $op, $antes) {
        $permitidas = array_merge($antes, $sol ? fotosDe('solicitud_fotos', 'solicitud_id', (int) $sol['id']) : []);
        $fotos = procesarFotos($d['photos'] ?? [], 10, $permitidas);
        if ($previo) {
            $id = (int) $previo['id'];
            q('UPDATE anuncios SET ' . implode(', ', array_map(fn ($k) => "$k = ?", array_keys($campos))) . ' WHERE id = ?', [...array_values($campos), $id]);
        } else {
            q('INSERT INTO anuncios (' . implode(', ', array_keys($campos)) . ') VALUES (' . implode(', ', array_fill(0, count($campos), '?')) . ')', array_values($campos));
            $id = (int) db()->lastInsertId();
        }
        $etq = q('SELECT url, etiqueta FROM anuncio_fotos WHERE anuncio_id = ?', [$id])->fetchAll(PDO::FETCH_KEY_PAIR);
        q('DELETE FROM anuncio_fotos WHERE anuncio_id = ?', [$id]);
        foreach ($fotos as $i => $u) {
            q('INSERT INTO anuncio_fotos (anuncio_id, orden, url, etiqueta) VALUES (?, ?, ?, ?)', [$id, $i, $u, $etq[$u] ?? 'Foto ' . ($i + 1)]);
        }
        if ($cobrar && !$pend) {
            insertarPago($id, $campos['titulo'], $metodo, (float) $aj['adPrice'], substr($op, 0, 12));
            if ($destacar && $metodo !== 'gratis') insertarPago($id, 'Destacado · ' . $campos['titulo'], $metodo, (float) $aj['topPrice']);
        }
        if ($sol) q("UPDATE solicitudes SET estado = 'publicada', anuncio_id = ? WHERE id = ?", [$id, $sol['id']]);
        registrar(($pend ? 'Guardaste como pendiente' : ($cobrar ? 'Publicaste' : 'Editaste')) . " “{$campos['titulo']}”", 'pub');
        return $id;
    });
    limpiarFotos($antes);
    return ['id' => codigo(PREFIJO_AD, $id)];
}

function accAnuncioEstado(array $d): array
{
    $a = filaAnuncio($d);
    $estado = opcion($d['status'] ?? null, ['activo', 'vendido', 'pausado'], 'El estado');
    if ($a['estado'] === 'pend') throw new ErrorApi('Primero registra el pago de este anuncio.');
    q('UPDATE anuncios SET estado = ?, destacado = IF(? = \'vendido\', 0, destacado) WHERE id = ?', [$estado, $estado, $a['id']]);
    registrar(['activo' => 'Reactivaste', 'vendido' => 'Cerraste', 'pausado' => 'Pausaste'][$estado] . " “{$a['titulo']}”", 'admin');
    return [];
}

function accAnuncioRenovar(array $d): array
{
    $a = filaAnuncio($d);
    $aj = ajustes();
    $metodo = metodoCobro($a, opcion($d['method'] ?? null, METODOS, 'El método de pago'), $aj);
    $vence = max(time(), strtotime($a['vence'])) + $aj['adDays'] * 86400;
    transaccion(function () use ($a, $metodo, $aj, $vence) {
        q("UPDATE anuncios SET estado = 'activo', vence = ? WHERE id = ?", [fecha($vence * 1000), $a['id']]);
        insertarPago((int) $a['id'], 'Renovación · ' . $a['titulo'], $metodo, (float) $aj['adPrice']);
        registrar("Renovaste “{$a['titulo']}” por {$aj['adDays']} días", 'pay');
    });
    return [];
}

function accAnuncioDestacar(array $d): array
{
    $a = filaAnuncio($d);
    if (empty($d['on'])) {
        q('UPDATE anuncios SET destacado = 0 WHERE id = ?', [$a['id']]);
        registrar("Quitaste el destacado de “{$a['titulo']}”", 'admin');
        return [];
    }
    $aj = ajustes();
    $metodo = metodoCobro($a, opcion($d['method'] ?? null, METODOS, 'El método de pago'), $aj);
    transaccion(function () use ($a, $metodo, $aj) {
        q('UPDATE anuncios SET destacado = 1 WHERE id = ?', [$a['id']]);
        insertarPago((int) $a['id'], 'Destacado · ' . $a['titulo'], $metodo, (float) $aj['topPrice']);
        registrar("Destacaste “{$a['titulo']}”", 'pay');
    });
    return [];
}

function accAnuncioEliminar(array $d): array
{
    $a = filaAnuncio($d);
    $fotos = fotosDe('anuncio_fotos', 'anuncio_id', (int) $a['id']);
    q('DELETE FROM anuncios WHERE id = ?', [$a['id']]);
    registrar('Eliminaste el anuncio ' . codigo(PREFIJO_AD, $a['id']) . " “{$a['titulo']}”", 'admin');
    limpiarFotos($fotos);
    return [];
}

/* ================= Solicitudes, reportes y pagos ================= */

function accSolicitudEstado(array $d): array
{
    $s = filaSolicitud($d['id'] ?? null);
    $estado = opcion($d['status'] ?? null, ['nueva', 'contactado', 'publicada', 'rechazada'], 'El estado');
    $nota = array_key_exists('note', $d) ? texto($d, 'note', 0, 500, 'La nota') : $s['nota'];
    q('UPDATE solicitudes SET estado = ?, nota = ? WHERE id = ?', [$estado, $nota, $s['id']]);
    return [];
}

function accSolicitudEliminar(array $d): array
{
    $s = filaSolicitud($d['id'] ?? null);
    $fotos = fotosDe('solicitud_fotos', 'solicitud_id', (int) $s['id']);
    q('DELETE FROM solicitudes WHERE id = ?', [$s['id']]);
    registrar("Eliminaste la solicitud de {$s['nombre']}", 'admin');
    limpiarFotos($fotos);
    return [];
}

function accReporteResolver(array $d): array
{
    q('UPDATE reportes SET resuelto = 1 WHERE id = ?', [idDe($d['id'] ?? null)]);
    return [];
}

function accReporteEliminar(array $d): array
{
    q('DELETE FROM reportes WHERE id = ?', [idDe($d['id'] ?? null)]);
    return [];
}

function accPagoAgregar(array $d): array
{
    $concepto = texto($d, 'concept', 3, 100, 'El concepto');
    $monto = numero($d, 'amount', 0, 99999, 'El monto');
    $metodo = opcion($d['method'] ?? null, METODOS, 'El método de pago');
    $op = preg_replace('/\D/', '', is_scalar($d['op'] ?? null) ? (string) $d['op'] : '');
    insertarPago(null, $concepto, $metodo, $monto, substr($op, 0, 12));
    registrar("Registraste un pago de S/ $monto ($concepto)", 'pay');
    return [];
}

function accPagoEliminar(array $d): array
{
    $p = q('SELECT * FROM pagos WHERE id = ?', [idDe($d['id'] ?? null)])->fetch();
    if (!$p) throw new ErrorApi('Ese pago ya no existe.', 404);
    q('DELETE FROM pagos WHERE id = ?', [$p['id']]);
    registrar("Eliminaste el pago de S/ {$p['monto']} ({$p['concepto']})", 'pay');
    return [];
}

/* ================= Configuración del sitio ================= */

function accAjustes(array $d): array
{
    $aj = ajustes();
    $fin = texto($d, 'promoEnd', 10, 10, 'La fecha de la promoción');
    $f = DateTime::createFromFormat('!Y-m-d', $fin);
    if (!$f || $f->format('Y-m-d') !== $fin) throw new ErrorApi('La fecha de la promoción no es válida.');
    $nuevo = [
        'ownerName' => texto($d, 'ownerName', 2, 60, 'El nombre'),
        'ownerPhone' => celular($d, 'ownerPhone'),
        'adPrice' => numero($d, 'adPrice', 0, 9999, 'El precio por anuncio'),
        'topPrice' => numero($d, 'topPrice', 0, 9999, 'El precio del destacado'),
        'adDays' => (int) numero($d, 'adDays', 1, 365, 'La duración'),
        'promoOn' => !empty($d['promoOn']),
        'promoEnd' => $fin,
        'usdRate' => numero($d, 'usdRate', 0.1, 100, 'El tipo de cambio'),
        'logo' => $aj['logo'],
    ];
    foreach (['colorInk', 'colorBlue', 'colorY', 'colorBg'] as $k) {
        // van dentro de un <style>: solo se acepta #rrggbb
        if (!is_string($d[$k] ?? null) || !preg_match('/^#[0-9a-f]{6}$/iD', $d[$k])) throw new ErrorApi('Uno de los colores no es válido.');
        $nuevo[$k] = strtolower($d[$k]);
    }
    $logo = is_string($d['logo'] ?? null) ? $d['logo'] : '';
    if ($logo === '') $nuevo['logo'] = '';
    elseif ($logo === $aj['logo']) $nuevo['logo'] = $logo;
    elseif (str_starts_with($logo, 'data:')) $nuevo['logo'] = guardarFoto($logo, true);
    guardarAjuste('sitio', $nuevo);
    if ($aj['logo'] !== $nuevo['logo']) borrarArchivo($aj['logo']);
    return [];
}

function accTextos(array $d): array
{
    $out = [];
    foreach (is_array($d['textos'] ?? null) ? $d['textos'] : [] as $k => $v) {
        if (!is_string($k) || !preg_match('/^[a-z0-9_.]{1,50}$/', $k) || !is_string($v)) continue;
        $out[$k] = texto($d['textos'], $k, 0, 5000, 'El texto');
    }
    if (count($out) > 200) throw new ErrorApi('Demasiados textos.');
    guardarAjuste('textos', $out);
    return [];
}

/** Recibe la lista completa: crea, actualiza, ordena y elimina lo que ya no está */
function accCategorias(array $d): array
{
    $lista = is_array($d['lista'] ?? null) ? array_values($d['lista']) : [];
    if (!$lista || count($lista) > 40) throw new ErrorApi('Debe haber entre 1 y 40 categorías.');
    transaccion(function () use ($lista) {
        $previas = q('SELECT clave FROM categorias')->fetchAll(PDO::FETCH_COLUMN);
        $quedan = [];
        foreach ($lista as $i => $c) {
            if (!is_array($c)) throw new ErrorApi('Categoría no válida.');
            $nombre = texto($c, 'name', 2, 60, 'El nombre de la categoría');
            $clave = is_string($c['key'] ?? null) ? $c['key'] : '';
            if (!in_array($clave, $previas, true)) {
                $ascii = strtr($nombre, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n', 'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ú' => 'u', 'Ñ' => 'n']);
                $base = substr(trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($ascii)), '-'), 0, 30) ?: 'categoria';
                // "todo" y "social" los usan los filtros de la portada
                for ($clave = $base, $n = 2; in_array($clave, [...$previas, ...$quedan, 'todo', 'social'], true); $n++) $clave = "$base-$n";
            }
            if (in_array($clave, $quedan, true)) throw new ErrorApi('Hay una categoría repetida.');
            $quedan[] = $clave;
            $corto = texto($c, 'short', 0, 40, 'El nombre corto') ?: $nombre;
            q('INSERT INTO categorias (clave, nombre, corto, codigo, lema, etiqueta, icono, nombre_precio, nota_precio, gratis, mensual, activo, orden)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), corto = VALUES(corto), codigo = VALUES(codigo), lema = VALUES(lema), etiqueta = VALUES(etiqueta),
                 icono = VALUES(icono), nombre_precio = VALUES(nombre_precio), nota_precio = VALUES(nota_precio), gratis = VALUES(gratis),
                 mensual = VALUES(mensual), activo = VALUES(activo), orden = VALUES(orden)', [
                $clave, $nombre, $corto,
                texto($c, 'code', 0, 5, 'El código') ?: strtoupper(substr($clave, 0, 3)),
                texto($c, 'kicker', 0, 60, 'El lema'),
                texto($c, 'tag', 0, 30, 'La etiqueta') ?: recortar($corto, 30),
                preg_match('/^[a-z]{1,30}$/', (string) ($c['icon'] ?? '')) ? $c['icon'] : 'star',
                texto($c, 'priceLabel', 0, 40, 'El nombre del precio') ?: 'Precio',
                texto($c, 'priceNote', 0, 40, 'El texto sin precio') ?: 'A tratar',
                (int) !empty($c['free']), (int) !empty($c['monthly']), (int) !empty($c['active']), $i,
            ]);
        }
        foreach (array_diff($previas, $quedan) as $clave) {
            $usos = (int) q('SELECT (SELECT COUNT(*) FROM anuncios WHERE categoria = ?) + (SELECT COUNT(*) FROM solicitudes WHERE categoria = ?)', [$clave, $clave])->fetchColumn();
            if ($usos) throw new ErrorApi("No se puede eliminar “{$clave}”: tiene $usos anuncios o solicitudes. Ocúltala en lugar de eliminarla.");
            q('DELETE FROM categorias WHERE clave = ?', [$clave]);
        }
    });
    return [];
}

function accDistritos(array $d): array
{
    $lista = is_array($d['lista'] ?? null) ? array_values($d['lista']) : [];
    if (!$lista || count($lista) > 100) throw new ErrorApi('Debe haber entre 1 y 100 distritos.');
    transaccion(function () use ($lista) {
        $previos = q('SELECT id, nombre FROM distritos')->fetchAll(PDO::FETCH_KEY_PAIR);
        $quedan = [];
        $nombres = [];
        $filas = [];
        foreach ($lista as $i => $x) {
            if (!is_array($x)) throw new ErrorApi('Distrito no válido.');
            $nombre = texto($x, 'name', 2, 60, 'El nombre del distrito');
            $id = (int) ($x['id'] ?? 0);
            if (!isset($previos[$id])) $id = 0;
            if (isset($nombres[$nombre]) || ($id && in_array($id, $quedan, true))) throw new ErrorApi("El distrito “{$nombre}” está repetido.");
            $nombres[$nombre] = true;
            if ($id) $quedan[] = $id;
            $filas[] = [$id, [$nombre, numero($x, 'lat', -90, 90, "La latitud de $nombre"), numero($x, 'lng', -180, 180, "La longitud de $nombre"), (int) !empty($x['active']), $i]];
        }
        foreach (array_diff(array_keys($previos), $quedan) as $id) {
            $usos = (int) q('SELECT (SELECT COUNT(*) FROM anuncios WHERE distrito_id = ?) + (SELECT COUNT(*) FROM solicitudes WHERE distrito_id = ?)', [$id, $id])->fetchColumn();
            if ($usos) throw new ErrorApi("No se puede eliminar “{$previos[$id]}”: tiene $usos anuncios o solicitudes. Ocúltalo en lugar de eliminarlo.");
            q('DELETE FROM distritos WHERE id = ?', [$id]);
        }
        // nombre temporal, para poder intercambiar nombres sin chocar con la llave única
        foreach ($quedan as $id) q('UPDATE distritos SET nombre = ? WHERE id = ?', ["~$id~", $id]);
        foreach ($filas as [$id, $v]) {
            if ($id) q('UPDATE distritos SET nombre = ?, lat = ?, lng = ?, activo = ?, orden = ? WHERE id = ?', [...$v, $id]);
            else q('INSERT INTO distritos (nombre, lat, lng, activo, orden) VALUES (?, ?, ?, ?, ?)', $v);
        }
    });
    return [];
}

function accCuenta(array $d): array
{
    $u = q('SELECT * FROM usuarios WHERE id = ?', [admin()['id']])->fetch();
    if (intentos('cuenta', 15) >= 8) throw new ErrorApi('Demasiados intentos. Espera 15 minutos.', 429);
    if (!is_string($d['actual'] ?? null) || !password_verify($d['actual'], $u['clave_hash'])) {
        anotarIntento('cuenta');
        throw new ErrorApi('La contraseña actual no es correcta.');
    }
    $usuario = texto($d, 'user', 3, 60, 'El usuario');
    $nueva = is_string($d['nueva'] ?? null) ? $d['nueva'] : '';
    if ($nueva !== '' && strlen($nueva) < 10) throw new ErrorApi('La contraseña nueva debe tener al menos 10 caracteres.');
    if (strlen($nueva) > 72) throw new ErrorApi('La contraseña nueva es demasiado larga.');
    $hash = $nueva === '' ? $u['clave_hash'] : password_hash($nueva, PASSWORD_DEFAULT);
    $version = (int) $u['version_sesion'] + 1;
    q('UPDATE usuarios SET usuario = ?, clave_hash = ?, version_sesion = ? WHERE id = ?', [$usuario, $hash, $version, $u['id']]);
    iniciarSesion((int) $u['id']);
    return [];
}

function accDemoEliminar(): array
{
    transaccion(function () {
        foreach (['reportes', 'pagos'] as $t) q("DELETE FROM $t WHERE demo = 1 OR anuncio_id IN (SELECT id FROM anuncios WHERE demo = 1)");
        foreach (['solicitudes', 'anuncios', 'actividad'] as $t) q("DELETE FROM $t WHERE demo = 1");
        registrar('Eliminaste los datos de ejemplo', 'admin');
    });
    return [];
}
