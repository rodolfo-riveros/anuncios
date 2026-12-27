<?php
declare(strict_types=1);

/**
 * Entrega las páginas públicas con el título, la descripción, la foto y los colores que
 * haya guardado el administrador, para Google y para la vista previa al compartir por WhatsApp.
 * Si la base de datos falla, entrega la página tal como se compiló.
 */

require __DIR__ . '/lib.php';
require __DIR__ . '/datos.php';

const PAGINAS = ['inicio' => 'index.html', 'anuncio' => 'anuncio/index.html', 'anunciate' => 'anunciate/index.html', 'seguridad' => 'seguridad/index.html', 'guardados' => 'guardados/index.html'];

$p = is_string($_GET['p'] ?? null) && isset(PAGINAS[$_GET['p']]) ? $_GET['p'] : 'inicio';
$html = (string) @file_get_contents(dirname(__DIR__) . '/' . PAGINAS[$p]);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
if ($html === '') {
    http_response_code(404);
    exit;
}

try {
    $aj = ajustes();
    $textos = leerAjuste('textos', []);
    $e = fn (string $s) => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $vars = fn (string $s) => strtr($s, ['{negocio}' => $aj['ownerName'], '{precio}' => $aj['adPrice'], '{dias}' => $aj['adDays'], '{destacado}' => $aj['topPrice'], '{whatsapp}' => $aj['ownerPhone'], '{fin_promo}' => $aj['promoEnd']]);
    $host = (string) ($_SERVER['HTTP_HOST'] ?? '');
    $sitio = preg_match('/^[a-z0-9.-]+(:\d+)?$/i', $host) ? (esHttps() ? 'https://' : 'http://') . $host : '';
    $abs = fn (string $u) => str_starts_with($u, '/') ? $sitio . $u : $u;

    preg_match('#<title>(.*?)</title>#s', $html, $m);
    $titulo = str_replace('Faro Central', $aj['ownerName'], html_entity_decode($m[1] ?? '', ENT_QUOTES, 'UTF-8'));
    if ($p === 'inicio' && isset($textos['seo.titulo'])) $titulo = $vars($textos['seo.titulo']);
    $desc = isset($textos['seo.descripcion']) ? $vars($textos['seo.descripcion']) : null;
    $foto = $aj['logo'];

    if ($p === 'anuncio') {
        $a = q("SELECT * FROM anuncios WHERE id = ? AND estado IN ('activo', 'vendido')", [idDe($_GET['id'] ?? null)])->fetch();
        if (!$a) {
            http_response_code(404);
        } else {
            $precio = $a['precio'] === null ? $a['precio_nota'] : ($a['moneda'] === 'USD' ? 'US$ ' : 'S/ ') . number_format((float) $a['precio'], fmod((float) $a['precio'], 1) ? 2 : 0) . ($a['precio_sufijo'] !== '' ? ' ' . $a['precio_sufijo'] : '');
            $titulo = "{$a['titulo']} · $precio — {$aj['ownerName']}";
            $desc = recortar((string) preg_replace('/\s+/u', ' ', $a['descripcion']), 200);
            $foto = (string) (q('SELECT url FROM anuncio_fotos WHERE anuncio_id = ? ORDER BY orden LIMIT 1', [$a['id']])->fetchColumn() ?: $foto);
        }
    }

    // preg_replace_callback: el texto del administrador no se interpreta como patrón ($1, \0…)
    $cambiar = function (string $patron, string $valor) use (&$html) {
        $html = preg_replace_callback($patron, fn ($m) => $m[1] . $valor . $m[2], $html) ?? $html;
    };
    $cambiar('#(<title>).*?(</title>)#s', $e($titulo));
    $cambiar('#(<meta property="og:title" content=")[^"]*(")#', $e($titulo));
    if ($desc !== null) {
        $cambiar('#(<meta name="description" content=")[^"]*(")#', $e($desc));
        $cambiar('#(<meta property="og:description" content=")[^"]*(")#', $e($desc));
    }
    $cambiar('#(<meta name="theme-color" content=")[^"]*(")#', $e($aj['colorInk']));
    if ($aj['logo'] !== '') $cambiar('#(<link rel="icon"[^>]* href=")[^"]*(")#', $e($aj['logo']));
    $extra = '<meta property="og:site_name" content="' . $e($aj['ownerName']) . '">';
    if ($foto !== '') $extra .= '<meta property="og:image" content="' . $e($abs($foto)) . '">';
    $extra .= "<style>:root{--ink:{$aj['colorInk']};--blue:{$aj['colorBlue']};--y:{$aj['colorY']};--bg:{$aj['colorBg']}}</style>";
    $cambiar('#()(</head>)#', $extra);
} catch (Throwable $x) {
    error_log('[faro] página: ' . $x->getMessage());
}
echo $html;
