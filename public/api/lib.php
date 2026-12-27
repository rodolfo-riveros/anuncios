<?php
declare(strict_types=1);

/* Funciones comunes de la API: configuración, base de datos, sesión, límites y fotos. */

date_default_timezone_set('America/Lima');
ini_set('display_errors', '0');
header_remove('X-Powered-By');

const PREFIJO_AD = 'PG-';
const PREFIJO_SOL = 'SOL-';
const PREFIJO_REP = 'R-';
const PREFIJO_PAGO = 'P-';
const METODOS = ['yape', 'plin', 'tarjeta', 'efectivo', 'gratis'];

/** Error que se le muestra tal cual al usuario */
class ErrorApi extends RuntimeException
{
    public function __construct(string $mensaje, public int $http = 422)
    {
        parent::__construct($mensaje);
    }
}

function config(): array
{
    static $c = null;
    if ($c !== null) return $c;
    $rutas = [getenv('FARO_CONFIG') ?: '', dirname(__DIR__, 2) . '/faro-config.php', __DIR__ . '/faro-config.php'];
    foreach ($rutas as $r) {
        if ($r !== '' && @is_file($r)) return $c = require $r;
    }
    throw new ErrorApi('Falta el archivo faro-config.php con los datos de la base de datos.', 503);
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = config();
    try {
        $pdo = new PDO(
            sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $c['db_host'], $c['db_port'] ?? 3306, $c['db_name']),
            $c['db_user'],
            $c['db_pass'],
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_TIMEOUT => 5,
            ],
        );
    } catch (PDOException $e) {
        error_log('[faro] conexión: ' . $e->getMessage());
        throw new ErrorApi('No se pudo conectar con la base de datos.', 503);
    }
    return $pdo;
}

function q(string $sql, array $p = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($p);
    return $st;
}

/** Ejecuta todo o nada */
function transaccion(callable $fn): mixed
{
    db()->beginTransaction();
    try {
        $r = $fn();
        db()->commit();
        return $r;
    } catch (Throwable $e) {
        if (db()->inTransaction()) db()->rollBack();
        throw $e;
    }
}

function responder(array $datos, int $http = 200): never
{
    http_response_code($http);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

/* ---------- Fechas y códigos ---------- */

function fecha(?float $ms = null): string
{
    return date('Y-m-d H:i:s', $ms === null ? time() : (int) floor($ms / 1000));
}

function ms(string $fecha): int
{
    return strtotime($fecha) * 1000;
}

function codigo(string $prefijo, int|string $id, int $largo = 5): string
{
    return $prefijo . str_pad((string) $id, $largo, '0', STR_PAD_LEFT);
}

function idDe(mixed $codigo): int
{
    return is_string($codigo) && preg_match('/^[A-Z]+-0*(\d{1,9})$/', $codigo, $m) ? (int) $m[1] : 0;
}

/* ---------- Validación ---------- */

function largo(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s) : (int) preg_match_all('/./us', $s);
}

function recortar(string $s, int $max): string
{
    return largo($s) <= $max ? $s : (preg_match('/^.{0,' . $max . '}/us', $s, $m) ? $m[0] : '');
}

/** Texto limpio, con largo mínimo y máximo */
function texto(array $d, string $k, int $min, int $max, string $nombre): string
{
    $v = $d[$k] ?? '';
    if (!is_string($v) && !is_int($v) && !is_float($v)) throw new ErrorApi("$nombre no es válido.");
    $v = trim((string) $v);
    if (preg_match('//u', $v) !== 1) throw new ErrorApi("$nombre tiene caracteres no válidos.");
    if (largo($v) < $min) throw new ErrorApi($min === 1 ? "Falta completar: $nombre." : "$nombre debe tener al menos $min letras.");
    if (largo($v) > $max) throw new ErrorApi("$nombre es demasiado largo (máximo $max letras).");
    return $v;
}

function numero(array $d, string $k, float $min, float $max, string $nombre): float
{
    $v = $d[$k] ?? null;
    if (!is_numeric($v) || $v < $min || $v > $max) throw new ErrorApi("$nombre no es válido.");
    return (float) $v;
}

function celular(array $d, string $k = 'phone'): string
{
    $v = preg_replace('/\D/', '', (string) (is_scalar($d[$k] ?? null) ? $d[$k] : ''));
    if (!preg_match('/^9\d{8}$/', $v)) throw new ErrorApi('El celular debe tener 9 dígitos y empezar en 9.');
    return $v;
}

function opcion(mixed $v, array $lista, string $nombre): string
{
    if (!is_string($v) || !in_array($v, $lista, true)) throw new ErrorApi("$nombre no es válido.");
    return $v;
}

/* ---------- Sesión del administrador ---------- */

function esHttps(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

function abrirSesion(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', '43200');
    session_name('faro_admin');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Strict', 'secure' => esHttps()]);
    session_start();
}

/** Administrador conectado o null. No crea sesión a los visitantes. */
function admin(): ?array
{
    static $u = false;
    if ($u !== false) return $u;
    if (empty($_COOKIE['faro_admin'])) return $u = null;
    abrirSesion();
    $id = (int) ($_SESSION['uid'] ?? 0);
    $marca = (string) ($_SESSION['v'] ?? '');
    $vigente = ($_SESSION['t'] ?? 0) > time() - 43200;
    if ($id && $vigente) $_SESSION['t'] = time();
    session_write_close();
    if (!$id || !$vigente) return $u = null;
    // al cambiar la contraseña cambia la marca y se cierran las demás sesiones
    $f = q('SELECT id, usuario, clave_hash, version_sesion FROM usuarios WHERE id = ?', [$id])->fetch();
    if (!$f || !hash_equals(marcaSesion($f), $marca)) return $u = null;
    return $u = ['id' => $f['id'], 'usuario' => $f['usuario']];
}

function marcaSesion(array $usuario): string
{
    return hash('sha256', $usuario['version_sesion'] . '|' . $usuario['clave_hash']);
}

function iniciarSesion(int $id): void
{
    $f = q('SELECT clave_hash, version_sesion FROM usuarios WHERE id = ?', [$id])->fetch();
    abrirSesion();
    session_regenerate_id(true);
    $_SESSION = ['uid' => $id, 'v' => marcaSesion($f), 't' => time()];
    session_write_close();
}

/* ---------- Límite de intentos ---------- */

function claveIntento(string $que): string
{
    $c = config();
    return hash('sha256', $que . '|' . ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $c['db_name'] . $c['db_pass']);
}

function intentos(string $que, int $minutos): int
{
    return (int) q('SELECT COUNT(*) FROM intentos WHERE clave = ? AND creado > ?', [claveIntento($que), date('Y-m-d H:i:s', time() - $minutos * 60)])->fetchColumn();
}

function anotarIntento(string $que): void
{
    q('INSERT INTO intentos (clave, creado) VALUES (?, ?)', [claveIntento($que), fecha()]);
    if (random_int(1, 100) === 1) q('DELETE FROM intentos WHERE creado < ?', [date('Y-m-d H:i:s', time() - 86400)]);
}

function limitar(string $que, int $max, int $minutos): void
{
    if (intentos($que, $minutos) >= $max) throw new ErrorApi('Demasiados intentos. Espera unos minutos y vuelve a probar.', 429);
    anotarIntento($que);
}

/* ---------- Fotos ---------- */

function carpetaFotos(): string
{
    // fuera de la carpeta pública sobreviven a los despliegues automáticos, que la vacían (ver foto.php)
    return rtrim((string) (config()['carpeta_fotos'] ?? ''), '/') ?: dirname(__DIR__) . '/uploads';
}

/**
 * Guarda una foto enviada como data URL y devuelve su ruta pública.
 * Siempre se vuelve a generar con GD: así se descarta cualquier contenido escondido y los datos GPS.
 */
function guardarFoto(string $dataUrl, bool $transparente = false): string
{
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,#', $dataUrl, $m)) throw new ErrorApi('Una de las fotos no es válida.');
    if (strlen($dataUrl) > 6_000_000) throw new ErrorApi('Una de las fotos es demasiado pesada.');
    $bin = base64_decode(substr($dataUrl, strlen($m[0])), true);
    $info = $bin ? @getimagesizefromstring($bin) : false;
    if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true) || $info[0] > 4000 || $info[1] > 4000) {
        throw new ErrorApi('Una de las fotos no es válida.');
    }
    if (!function_exists('imagecreatefromstring')) throw new ErrorApi('El servidor necesita la extensión GD de PHP para guardar fotos.', 500);
    $img = @imagecreatefromstring($bin);
    if (!$img) throw new ErrorApi('No se pudo leer una de las fotos.');
    $dir = carpetaFotos();
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) throw new ErrorApi('No se puede escribir en la carpeta uploads.', 500);
    $nombre = bin2hex(random_bytes(12)) . ($transparente ? '.png' : '.jpg');
    if ($transparente) {
        imagepalettetotruecolor($img);
        imagealphablending($img, false);
        imagesavealpha($img, true);
        $ok = @imagepng($img, "$dir/$nombre");
    } else {
        $ok = @imagejpeg($img, "$dir/$nombre", 82);
    }
    if (!$ok) throw new ErrorApi('No se puede escribir en la carpeta uploads. Revisa sus permisos.', 500);
    $GLOBALS['fotosNuevas'][] = "/uploads/$nombre";
    return "/uploads/$nombre";
}

function borrarArchivo(string $url): void
{
    if (preg_match('#^/uploads/([a-f0-9]{24}\.(?:jpg|png))$#', $url, $m)) @unlink(carpetaFotos() . '/' . $m[1]);
}

/** Borra los archivos que ya no usa ningún anuncio, solicitud ni el logo */
function limpiarFotos(array $urls): void
{
    foreach (array_unique($urls) as $u) {
        $usos = q('SELECT (SELECT COUNT(*) FROM anuncio_fotos WHERE url = ?) + (SELECT COUNT(*) FROM solicitud_fotos WHERE url = ?)', [$u, $u])->fetchColumn();
        if (!(int) $usos) borrarArchivo($u);
    }
}

/**
 * Lista final de fotos: conserva las que ya existían y guarda las nuevas.
 * @param string[] $permitidas rutas que ya pertenecen al anuncio o a su solicitud
 */
function procesarFotos(mixed $fotos, int $max, array $permitidas = []): array
{
    if (!is_array($fotos)) return [];
    if (count($fotos) > $max) throw new ErrorApi("Máximo $max fotos.");
    $out = [];
    foreach ($fotos as $f) {
        if (!is_string($f)) throw new ErrorApi('Una de las fotos no es válida.');
        if (str_starts_with($f, 'data:')) $out[] = guardarFoto($f);
        elseif (in_array($f, $permitidas, true)) $out[] = $f;
        else throw new ErrorApi('Una de las fotos ya no existe. Vuelve a subirla.');
    }
    return $out;
}

function registrar(string $texto, string $tipo): void
{
    q('INSERT INTO actividad (texto, tipo, creado) VALUES (?, ?, ?)', [recortar($texto, 250), $tipo, fecha()]);
}
