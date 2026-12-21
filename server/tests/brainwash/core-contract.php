<?php
declare(strict_types=1);

// Check source readiness only. This test never connects to a database.
if (PHP_SAPI !== 'cli' || $argc !== 5 || !in_array($argv[4], ['dev7', 'department'], true) || !function_exists('pg_connect')) {
    fwrite(STDERR, "Usage: php core-contract.php <owner-runtime.php> <stock-352> <stock-353> <dev7|department>\n");
    exit(2);
}
require_once $argv[1];
unset($GLOBALS['ENGINE_PATH']);
foreach ([$argv[2], $argv[3]] as $index => $root) {
    putenv('QD_CHIM_ROOT=' . $root);
    $expected = $index === 0 || $argv[4] === 'department';
    if (brainwash_runtime_ready() !== $expected) throw new RuntimeException('Unexpected stock readiness: ' . $index);
}
echo "brainwash stock core readiness passed\n";
