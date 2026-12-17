<?php
declare(strict_types=1);

require_once __DIR__ . '/../../adapters/runtime_support.php';
require_once __DIR__ . '/../../adapters/pcv.php';

if ($argc !== 2 || !is_file($argv[1]) || is_link($argv[1])
    || hash_file('sha256', $argv[1]) !== '200281ea4d9a374add54cb7688e24780df8eafb05fbde767110628db6ff51c98') {
    throw new RuntimeException('Supply the exact stock CHIM 3.5.2 main.php.');
}
$source = file_get_contents($argv[1]);
if (!is_string($source) || str_contains($source, "\r")) {
    throw new RuntimeException('The stock source is unavailable or not LF.');
}
$root = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'qd-pcv-352-' . bin2hex(random_bytes(8));
$hooks = $root . DIRECTORY_SEPARATOR . 'ext' . DIRECTORY_SEPARATOR . 'pcv_companion';
$main = $root . DIRECTORY_SEPARATOR . 'main.php';
$previous = getenv('QD_CHIM_ROOT');
if (!mkdir($root, 0700)) {
    throw new RuntimeException('Could not create the isolated guard fixture.');
}
try {
    if (!mkdir($root . DIRECTORY_SEPARATOR . 'lib', 0700) || !mkdir($hooks, 0700, true)
        || file_put_contents($root . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'playthrough_preferences.php', '<?php') !== 5) {
        throw new RuntimeException('Could not create the isolated core fixture.');
    }
    foreach (['companion.php', 'globals.php', 'preprocessing.php'] as $hook) {
        if (file_put_contents($hooks . DIRECTORY_SEPARATOR . $hook, '<?php') !== 5) {
            throw new RuntimeException('Could not create the isolated hook fixture.');
        }
    }
    putenv('QD_CHIM_ROOT=' . $root);
    foreach ([$source, str_replace("\n", "\r\n", $source)] as $variant) {
        if (file_put_contents($main, $variant) !== strlen($variant)
            || !qd_pcv_stock_main_matches_pin($main) || !qd_pcv_core_guard_ready()) {
            throw new RuntimeException('Exact CHIM 3.5.2 source was rejected.');
        }
    }
    $tampered = str_replace('pgr_http_preflight("main");', 'pgr_http_preflight("other");', $source, $count);
    if ($count !== 1 || file_put_contents($main, $tampered) !== strlen($tampered)
        || qd_pcv_stock_main_matches_pin($main) || qd_pcv_core_guard_ready()) {
        throw new RuntimeException('Changed CHIM source was accepted.');
    }
    file_put_contents($main, $source);
    unlink($hooks . DIRECTORY_SEPARATOR . 'preprocessing.php');
    if (!qd_pcv_stock_main_matches_pin($main) || qd_pcv_core_guard_ready()) {
        throw new RuntimeException('Missing privacy hook was accepted.');
    }
} finally {
    is_string($previous) ? putenv('QD_CHIM_ROOT=' . $previous) : putenv('QD_CHIM_ROOT');
    foreach (['companion.php', 'globals.php', 'preprocessing.php'] as $hook) {
        $path = $hooks . DIRECTORY_SEPARATOR . $hook;
        if (is_file($path)) unlink($path);
    }
    foreach ([$main, $root . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'playthrough_preferences.php'] as $path) {
        if (is_file($path)) unlink($path);
    }
    foreach ([$hooks, $root . DIRECTORY_SEPARATOR . 'ext', $root . DIRECTORY_SEPARATOR . 'lib', $root] as $path) {
        if (is_dir($path)) rmdir($path);
    }
}
echo "PASS CHIM 3.5.2 PCV admission\n";