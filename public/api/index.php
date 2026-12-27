<?php
declare(strict_types=1);

/**
 * API de Faro Central.
 *   GET  /api/index.php               datos de la página (y del panel, si hay sesión)
 *   POST /api/index.php?r=<acción>    cuerpo JSON
 */

require __DIR__ . '/lib.php';
require __DIR__ . '/datos.php';
require __DIR__ . '/acciones.php';

const PUBLICAS = [
    'solicitud' => 'accSolicitud', 'reporte' => 'accReporte', 'contar' => 'accContar',
    'entrar' => 'accEntrar', 'salir' => 'accSalir',
];
const PRIVADAS = [
    'anuncio.guardar' => 'accAnuncioGuardar', 'anuncio.estado' => 'accAnuncioEstado', 'anuncio.renovar' => 'accAnuncioRenovar',
    'anuncio.destacar' => 'accAnuncioDestacar', 'anuncio.eliminar' => 'accAnuncioEliminar',
    'solicitud.estado' => 'accSolicitudEstado', 'solicitud.eliminar' => 'accSolicitudEliminar',
    'reporte.resolver' => 'accReporteResolver', 'reporte.eliminar' => 'accReporteEliminar',
    'pago.agregar' => 'accPagoAgregar', 'pago.eliminar' => 'accPagoEliminar',
    'ajustes' => 'accAjustes', 'textos' => 'accTextos', 'categorias' => 'accCategorias', 'distritos' => 'accDistritos',
    'cuenta' => 'accCuenta', 'demo.eliminar' => 'accDemoEliminar',
];

$fotosNuevas = [];
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        try {
            $datos = datosPagina();
        } catch (PDOException $e) {
            if (($e->errorInfo[1] ?? 0) !== 1146) throw $e;
            require __DIR__ . '/tablas.php';
            prepararBase();
            $datos = datosPagina();
        }
        responder($datos);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') throw new ErrorApi('Método no permitido.', 405);

    // Un formulario de otra página no puede enviar esta cabecera (protección CSRF, junto con SameSite=Strict)
    if (($_SERVER['HTTP_X_FARO'] ?? '') !== '1') throw new ErrorApi('Solicitud no permitida.', 403);
    $r = is_string($_GET['r'] ?? null) ? $_GET['r'] : '';
    // el público solo envía hasta 5 fotos comprimidas; el panel, hasta 10
    $max = isset(PRIVADAS[$r]) && admin() ? 40_000_000 : 8_000_000;
    $cuerpo = (string) file_get_contents('php://input', false, null, 0, $max + 1);
    if (strlen($cuerpo) > $max) throw new ErrorApi('Las fotos son demasiado pesadas. Prueba con menos.', 413);
    $d = json_decode($cuerpo, true, 16);
    if (!is_array($d)) throw new ErrorApi('No se recibieron los datos. Si enviaste fotos, prueba con menos o más livianas.', 400);

    if (isset(PUBLICAS[$r])) responder(['ok' => true] + (PUBLICAS[$r])($d));
    if (!isset(PRIVADAS[$r])) throw new ErrorApi('Acción desconocida.', 404);
    if (!admin()) throw new ErrorApi('Tu sesión terminó. Vuelve a ingresar.', 401);
    $extra = (PRIVADAS[$r])($d);
    $fotosNuevas = []; // ya quedaron guardadas en la base de datos
    // la cuenta cambia la sesión: el navegador vuelve a pedir los datos
    responder(['ok' => true] + $extra + ($r === 'cuenta' ? [] : ['datos' => datosPagina()]));
} catch (Throwable $e) {
    foreach ($fotosNuevas as $f) {
        // si algo falló, no se dejan fotos huérfanas
        borrarArchivo($f);
    }
    if ($e instanceof ErrorApi) responder(['ok' => false, 'error' => $e->getMessage()], $e->http);
    error_log('[faro] ' . $e);
    if ($e instanceof PDOException && ($e->errorInfo[1] ?? 0) === 1146) {
        responder(['ok' => false, 'error' => 'La base de datos está vacía. Abre /api/instalar.php para crearla.'], 503);
    }
    responder(['ok' => false, 'error' => 'Ocurrió un error en el servidor. Inténtalo de nuevo.'], 500);
}
