<?php
declare(strict_types=1);

/** Entrega las fotos cuando se guardan fuera de la carpeta pública ("carpeta_fotos" en faro-config.php). */

require __DIR__ . '/lib.php';

$f = is_string($_GET['f'] ?? null) ? $_GET['f'] : '';
try {
    $ruta = preg_match('/^[a-f0-9]{24}\.(jpg|png)$/D', $f) ? carpetaFotos() . "/$f" : '';
} catch (ErrorApi) {
    $ruta = '';
}
if ($ruta === '' || !is_file($ruta)) {
    http_response_code(404);
    header('Cache-Control: no-store');
    exit;
}
header('Content-Type: ' . (str_ends_with($f, '.png') ? 'image/png' : 'image/jpeg'));
header('Content-Length: ' . filesize($ruta));
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=31536000, immutable');
readfile($ruta);
