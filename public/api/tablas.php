<?php
declare(strict_types=1);

/* Creación de las tablas y del catálogo inicial. Se puede repetir sin riesgo: no toca lo que ya existe. */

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

function crearTablas(): void
{
    $sql = preg_replace('/^--.*$/m', '', (string) file_get_contents(__DIR__ . '/esquema.sql'));
    foreach (array_filter(array_map('trim', explode(";\n", $sql . "\n"))) as $s) db()->exec(rtrim($s, ';'));
    // los códigos públicos empiezan en PG-00401
    if (!q('SELECT COUNT(*) FROM anuncios')->fetchColumn()) db()->exec('ALTER TABLE anuncios AUTO_INCREMENT = 401');
}

/** Base recién creada: arma las tablas solas en la primera visita. El administrador se crea en instalar.php */
function prepararBase(): void
{
    // si llegan varias visitas a la vez, solo una crea las tablas y las demás esperan
    if (!q("SELECT GET_LOCK('faro_tablas', 20)")->fetchColumn()) return;
    try {
        crearTablas();
        transaccion(fn () => cargarBase());
    } finally {
        q("SELECT RELEASE_LOCK('faro_tablas')")->fetchColumn();
    }
}
