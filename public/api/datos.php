<?php
declare(strict_types=1);

/* Lectura: arma todo lo que necesita la página (y el panel, si hay un administrador conectado). */

const AJUSTES_BASE = [
    'ownerName' => 'Faro Central',
    'ownerPhone' => '984000555',
    'adPrice' => 5,
    'topPrice' => 3,
    'adDays' => 7,
    'promoOn' => true,
    'promoEnd' => '2027-03-15',
    'usdRate' => 3.75,
    'logo' => '',
    'colorInk' => '#001d3d',
    'colorBlue' => '#003566',
    'colorY' => '#ffc300',
    'colorBg' => '#eef3f9',
];

function leerAjuste(string $clave, array $base): array
{
    $v = q('SELECT valor FROM ajustes WHERE clave = ?', [$clave])->fetchColumn();
    $v = $v === false ? null : json_decode($v, true);
    return is_array($v) ? array_merge($base, $v) : $base;
}

function guardarAjuste(string $clave, array $valor): void
{
    $j = json_encode($valor, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_FORCE_OBJECT);
    q('INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)', [$clave, $j]);
}

function ajustes(): array
{
    return leerAjuste('sitio', AJUSTES_BASE);
}

function promoActiva(array $aj): bool
{
    return $aj['promoOn'] && time() <= strtotime($aj['promoEnd'] . ' 23:59:59');
}

function categorias(): array
{
    return array_map(fn ($c) => [
        'key' => $c['clave'], 'name' => $c['nombre'], 'short' => $c['corto'], 'code' => $c['codigo'],
        'kicker' => $c['lema'], 'tag' => $c['etiqueta'], 'icon' => $c['icono'],
        'priceLabel' => $c['nombre_precio'], 'priceNote' => $c['nota_precio'],
        'free' => (bool) $c['gratis'], 'monthly' => (bool) $c['mensual'], 'active' => (bool) $c['activo'],
    ], q('SELECT * FROM categorias ORDER BY orden, nombre')->fetchAll());
}

function distritos(): array
{
    return array_map(fn ($d) => [
        'id' => (int) $d['id'], 'name' => $d['nombre'], 'lat' => (float) $d['lat'], 'lng' => (float) $d['lng'], 'active' => (bool) $d['activo'],
    ], q('SELECT * FROM distritos ORDER BY orden, nombre')->fetchAll());
}

function anuncios(bool $admin): array
{
    // el público ve los vigentes y, sin datos de contacto, los cerrados hace poco (para "Ya no disponibles")
    $donde = $admin ? '1 = 1' : "a.estado IN ('activo', 'vendido') AND a.vence > ?";
    $p = $admin ? [] : [date('Y-m-d H:i:s', time() - 60 * 86400)];
    $filas = q("SELECT a.*, d.nombre AS distrito FROM anuncios a JOIN distritos d ON d.id = a.distrito_id WHERE $donde ORDER BY a.creado DESC, a.id DESC", $p)->fetchAll();

    $fotos = [];
    foreach (q('SELECT anuncio_id, url, etiqueta FROM anuncio_fotos ORDER BY anuncio_id, orden') as $f) $fotos[$f['anuncio_id']][] = $f;
    $semana = [];
    if ($admin) {
        foreach (q('SELECT anuncio_id, WEEKDAY(fecha) AS dia, vistas FROM anuncio_vistas WHERE fecha > ?', [date('Y-m-d', time() - 7 * 86400)]) as $v) {
            $semana[$v['anuncio_id']][(int) $v['dia']] = (int) $v['vistas'];
        }
    }

    $ahora = fecha();
    return array_map(function ($a) use ($admin, $fotos, $semana, $ahora) {
        $visible = $admin || ($a['estado'] === 'activo' && $a['vence'] > $ahora);
        $exacto = (bool) $a['exacto'];
        // sin punto exacto, al público solo le llega la zona (cuadrícula de ~400 m), nunca la dirección real
        $aprox = fn ($n) => $admin || $exacto ? (float) $n : round(round((float) $n / 0.004) * 0.004, 6);
        $ff = $fotos[$a['id']] ?? [];
        return [
            'id' => codigo(PREFIJO_AD, $a['id']),
            'cat' => $a['categoria'],
            'title' => $a['titulo'],
            'price' => $a['precio'] === null ? null : (float) $a['precio'],
            'currency' => $a['moneda'],
            'priceSuffix' => $a['precio_sufijo'],
            'priceNote' => $a['precio_nota'],
            'desc' => $a['descripcion'],
            'tags' => json_decode($a['etiquetas'], true) ?: [],
            'district' => $a['distrito'],
            'lat' => $aprox($a['lat']),
            'lng' => $aprox($a['lng']),
            'exact' => $exacto,
            'photos' => array_column($ff, 'url'),
            'photoLabels' => array_column($ff, 'etiqueta'),
            'createdAt' => ms($a['creado']),
            'expiresAt' => ms($a['vence']),
            'status' => $a['estado'],
            'top' => (bool) $a['destacado'],
            'seller' => [
                'name' => $a['cliente_nombre'],
                'phone' => $visible ? $a['cliente_celular'] : '',
                'since' => (int) $a['cliente_desde'],
                'verified' => (bool) $a['cliente_verificado'],
            ],
            'views' => (int) $a['vistas'],
            'wa' => (int) $a['contactos'],
            'week' => array_map(fn ($i) => $semana[$a['id']][$i] ?? 0, range(0, 6)),
        ];
    }, $filas);
}

function solicitudes(): array
{
    $fotos = [];
    foreach (q('SELECT solicitud_id, url FROM solicitud_fotos ORDER BY solicitud_id, orden') as $f) $fotos[$f['solicitud_id']][] = $f['url'];
    return array_map(fn ($s) => [
        'id' => codigo(PREFIJO_SOL, $s['id'], 4),
        'createdAt' => ms($s['creado']),
        'name' => $s['nombre'], 'phone' => $s['celular'], 'cat' => $s['categoria'], 'title' => $s['titulo'],
        'desc' => $s['descripcion'], 'price' => $s['precio'], 'district' => $s['distrito'],
        'photos' => $fotos[$s['id']] ?? [],
        'status' => $s['estado'], 'note' => $s['nota'],
        'adId' => $s['anuncio_id'] ? codigo(PREFIJO_AD, $s['anuncio_id']) : null,
    ], q('SELECT s.*, d.nombre AS distrito FROM solicitudes s JOIN distritos d ON d.id = s.distrito_id ORDER BY s.creado DESC, s.id DESC')->fetchAll());
}

function datosPagina(): array
{
    $u = admin();
    $d = [
        'admin' => $u ? $u['usuario'] : null,
        'settings' => ajustes(),
        'texts' => (object) leerAjuste('textos', []),
        'categories' => categorias(),
        'districts' => distritos(),
        'ads' => anuncios((bool) $u),
        'requests' => [], 'reports' => [], 'payments' => [], 'activity' => [], 'hasDemo' => false,
    ];
    if (!$u) return $d;

    $d['requests'] = solicitudes();
    $d['reports'] = array_map(fn ($r) => [
        'id' => codigo(PREFIJO_REP, $r['id'], 3), 'adId' => codigo(PREFIJO_AD, $r['anuncio_id']),
        'reason' => $r['motivo'], 'detail' => $r['detalle'], 'createdAt' => ms($r['creado']), 'resolved' => (bool) $r['resuelto'],
    ], q('SELECT * FROM reportes ORDER BY creado DESC, id DESC')->fetchAll());
    $d['payments'] = array_map(fn ($p) => [
        'id' => codigo(PREFIJO_PAGO, $p['id'], 4), 'adId' => $p['anuncio_id'] ? codigo(PREFIJO_AD, $p['anuncio_id']) : '',
        'concept' => $p['concepto'], 'method' => $p['metodo'], 'amount' => (float) $p['monto'], 'op' => $p['operacion'], 'at' => ms($p['creado']),
    ], q('SELECT * FROM pagos ORDER BY creado DESC, id DESC')->fetchAll());
    $d['activity'] = array_map(fn ($a) => ['at' => ms($a['creado']), 'text' => $a['texto'], 'kind' => $a['tipo']],
        q('SELECT * FROM actividad ORDER BY creado DESC, id DESC LIMIT 40')->fetchAll());
    $d['hasDemo'] = (bool) q('SELECT EXISTS (SELECT 1 FROM anuncios WHERE demo = 1) OR EXISTS (SELECT 1 FROM solicitudes WHERE demo = 1) OR EXISTS (SELECT 1 FROM pagos WHERE demo = 1)')->fetchColumn();
    return $d;
}
