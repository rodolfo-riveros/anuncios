<?php
/**
 * Configuración de Faro Central.
 *
 * 1. Copia este archivo con el nombre  faro-config.php
 * 2. Ponlo UN NIVEL ARRIBA de la carpeta pública de tu hosting (recomendado):
 *      /home/tu_usuario/faro-config.php      <- aquí
 *      /home/tu_usuario/public_html/         <- aquí va el contenido de dist/
 *    Si tu hosting no lo permite, ponlo dentro de la carpeta api/.
 * 3. Completa los datos y entra a  https://tudominio.com/api/instalar.php
 */
return [
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'faro_central',
    'db_user' => 'root',
    'db_pass' => '',

    // Opcional: frase de 12 letras o más que pide el instalador. Vacía = pide la contraseña de MySQL.
    'clave_instalacion' => '',

    // Si el hosting despliega solo desde GitHub, cada despliegue vacía la carpeta pública:
    // quita las // para guardar las fotos junto a este archivo.
    // 'carpeta_fotos' => __DIR__ . '/faro-fotos',
];
