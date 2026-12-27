<?php
declare(strict_types=1);

/**
 * Instalador: crea las tablas y el administrador. Funciona una sola vez
 * (se bloquea cuando ya existe un usuario) y pide la clave de faro-config.php.
 */

require __DIR__ . '/lib.php';

function yaInstalado(): bool
{
    try {
        return (bool) q('SELECT COUNT(*) FROM usuarios')->fetchColumn();
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? 0) === 1146) return false;
        throw $e;
    }
}

function insertar(string $tabla, array $fila): void
{
    q("INSERT INTO $tabla (" . implode(', ', array_keys($fila)) . ') VALUES (' . implode(', ', array_fill(0, count($fila), '?')) . ')', array_values($fila));
}

function leerJson(string $archivo): array
{
    return json_decode((string) file_get_contents(__DIR__ . "/$archivo"), true, 32, JSON_THROW_ON_ERROR);
}

function cargarBase(): void
{
    if (q('SELECT COUNT(*) FROM categorias')->fetchColumn()) return;
    $b = leerJson('base.json');
    foreach ($b['categorias'] as $i => $c) insertar('categorias', $c + ['orden' => $i]);
    foreach ($b['distritos'] as $i => $d) insertar('distritos', $d + ['orden' => $i]);
}

function cargarDemo(): void
{
    $d = leerJson('demo.json');
    $dist = q('SELECT nombre, id FROM distritos')->fetchAll(PDO::FETCH_KEY_PAIR);
    $hace = fn (int $s) => date('Y-m-d H:i:s', time() - $s);
    foreach ($d['anuncios'] as $a) {
        insertar('anuncios', [
            'id' => $a['id'], 'categoria' => $a['cat'], 'distrito_id' => $dist[$a['distrito']], 'titulo' => $a['titulo'], 'descripcion' => $a['desc'],
            'precio' => $a['precio'], 'moneda' => $a['moneda'], 'precio_sufijo' => $a['sufijo'], 'precio_nota' => $a['nota'],
            'etiquetas' => json_encode($a['tags'], JSON_UNESCAPED_UNICODE), 'lat' => $a['lat'], 'lng' => $a['lng'], 'exacto' => $a['exacto'],
            'estado' => $a['estado'], 'destacado' => $a['top'], 'cliente_nombre' => $a['cliente'], 'cliente_celular' => $a['celular'],
            'cliente_desde' => $a['desde'], 'cliente_verificado' => 1, 'vistas' => $a['vistas'], 'contactos' => $a['wa'],
            'creado' => $hace($a['hace']), 'vence' => $hace(-$a['vence']), 'demo' => 1,
        ]);
        foreach ($a['fotos'] as $i => [$u, $t]) insertar('anuncio_fotos', ['anuncio_id' => $a['id'], 'orden' => $i, 'url' => $u, 'etiqueta' => $t]);
        for ($i = 0; $i < 7; $i++) {
            $t = time() - $i * 86400;
            insertar('anuncio_vistas', ['anuncio_id' => $a['id'], 'fecha' => date('Y-m-d', $t), 'vistas' => $a['semana'][(int) date('N', $t) - 1]]);
        }
    }
    foreach ($d['solicitudes'] as $s) {
        insertar('solicitudes', [
            'id' => $s['id'], 'nombre' => $s['nombre'], 'celular' => $s['celular'], 'categoria' => $s['cat'], 'distrito_id' => $dist[$s['distrito']],
            'titulo' => $s['titulo'], 'descripcion' => $s['desc'], 'precio' => $s['precio'], 'estado' => $s['estado'], 'nota' => $s['nota'],
            'anuncio_id' => $s['anuncio'], 'creado' => $hace($s['hace']), 'demo' => 1,
        ]);
        foreach ($s['fotos'] as $i => $u) insertar('solicitud_fotos', ['solicitud_id' => $s['id'], 'orden' => $i, 'url' => $u]);
    }
    foreach ($d['reportes'] as $r) insertar('reportes', ['anuncio_id' => $r['anuncio'], 'motivo' => $r['motivo'], 'detalle' => $r['detalle'], 'resuelto' => $r['resuelto'], 'creado' => $hace($r['hace']), 'demo' => 1]);
    foreach ($d['pagos'] as $p) insertar('pagos', ['anuncio_id' => $p['anuncio'], 'concepto' => $p['concepto'], 'metodo' => $p['metodo'], 'monto' => $p['monto'], 'operacion' => $p['op'], 'creado' => $hace($p['hace']), 'demo' => 1]);
}

$error = '';
$estado = 'form';
try {
    $c = config();
    if (strlen((string) ($c['clave_instalacion'] ?? '')) < 12) {
        throw new ErrorApi('En faro-config.php escribe una "clave_instalacion" de al menos 12 caracteres.', 503);
    }
    if (yaInstalado()) {
        $estado = 'bloqueado';
        http_response_code(403);
    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
        crearTablas(); // incluye la tabla de intentos
        if (intentos('instalar', 15) >= 8) throw new ErrorApi('Demasiados intentos. Espera 15 minutos.', 429);
        if (!hash_equals($c['clave_instalacion'], (string) ($_POST['llave'] ?? ''))) {
            anotarIntento('instalar');
            throw new ErrorApi('La clave de instalación no coincide con la de faro-config.php.', 403);
        }
        $usuario = texto($_POST, 'usuario', 3, 60, 'El usuario');
        $clave = (string) ($_POST['clave'] ?? '');
        if (strlen($clave) < 10 || strlen($clave) > 72) throw new ErrorApi('La contraseña debe tener entre 10 y 72 caracteres.');
        if ($clave !== (string) ($_POST['clave2'] ?? '')) throw new ErrorApi('Las contraseñas no son iguales.');

        transaccion(function () use ($usuario, $clave) {
            cargarBase();
            if (!empty($_POST['demo'])) cargarDemo();
            insertar('usuarios', ['usuario' => $usuario, 'clave_hash' => password_hash($clave, PASSWORD_DEFAULT), 'creado' => fecha()]);
            registrar('Instalaste el sitio', 'admin');
        });
        $estado = 'listo';
    }
} catch (ErrorApi $e) {
    http_response_code($e->http);
    $error = $e->getMessage();
} catch (Throwable $e) {
    http_response_code(500);
    error_log('[faro] instalar: ' . $e);
    $error = 'No se pudo completar la instalación. Revisa el registro de errores de PHP.';
}

function crearTablas(): void
{
    $sql = preg_replace('/^--.*$/m', '', (string) file_get_contents(__DIR__ . '/esquema.sql'));
    foreach (array_filter(array_map('trim', explode(";\n", $sql . "\n"))) as $s) db()->exec(rtrim($s, ';'));
    // los códigos públicos empiezan en PG-00401
    if (!q('SELECT COUNT(*) FROM anuncios')->fetchColumn()) db()->exec('ALTER TABLE anuncios AUTO_INCREMENT = 401');
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
$v = fn (string $k) => htmlspecialchars(is_string($_POST[$k] ?? null) ? $_POST[$k] : '', ENT_QUOTES);
?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Instalar Faro Central</title>
  <style>
    body{margin:0;background:#eef3f9;color:#001d3d;font:16px/1.5 system-ui,sans-serif;display:flex;justify-content:center;padding:48px 16px}
    main{width:min(480px,100%);box-sizing:border-box;background:#fff;border:3px solid #001d3d;box-shadow:8px 8px 0 #001d3d;padding:28px;align-self:flex-start}
    h1{margin:0 0 8px;font-size:32px;line-height:1.05} label{display:block;font-weight:700;margin-top:16px} small{font-weight:400;color:#3b4b60;display:block}
    input:not([type=checkbox]){width:100%;box-sizing:border-box;min-height:48px;border:3px solid #001d3d;padding:0 12px;font:inherit;margin-top:6px}
    button,.b{display:inline-block;margin-top:24px;min-height:52px;line-height:52px;padding:0 24px;border:3px solid #001d3d;background:#ffc300;color:#001d3d;font:800 17px system-ui;line-height:46px;text-decoration:none;cursor:pointer}
    .e{background:#ffe1d6;border:2px solid #001d3d;padding:10px 14px;font-weight:700}
  </style>
</head>
<body><main>
<?php if ($error): ?><p class="e" role="alert"><?= htmlspecialchars($error) ?></p><?php endif ?>
<?php if ($estado === 'listo'): ?>
  <h1>¡Listo!</h1>
  <p>Se crearon las tablas y tu usuario. Esta página ya quedó bloqueada.</p>
  <a class="b" href="/admin">Ir al panel</a>
<?php elseif ($estado === 'bloqueado'): ?>
  <h1>Ya está instalado</h1>
  <p>El sitio ya tiene un administrador, así que esta página está bloqueada.</p>
  <a class="b" href="/admin">Ir al panel</a>
<?php else: ?>
  <h1>Instalar Faro Central</h1>
  <p>Crea las tablas en MySQL y tu usuario de administrador.</p>
  <form method="post" autocomplete="off">
    <label>Clave de instalación<small>La que escribiste en faro-config.php</small><input type="password" name="llave" required></label>
    <label>Tu usuario<input name="usuario" value="<?= $v('usuario') ?>" minlength="3" maxlength="60" required></label>
    <label>Contraseña<small>Mínimo 10 caracteres</small><input type="password" name="clave" minlength="10" maxlength="72" autocomplete="new-password" required></label>
    <label>Repite la contraseña<input type="password" name="clave2" minlength="10" maxlength="72" autocomplete="new-password" required></label>
    <label><input type="checkbox" name="demo" value="1"> Cargar anuncios de ejemplo<small>Luego los borras con un clic en Panel → Ajustes.</small></label>
    <button>Instalar</button>
  </form>
<?php endif ?>
</main></body></html>
