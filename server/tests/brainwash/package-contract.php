<?php
declare(strict_types=1);

// Run with the stock package manager and ZIP extension against a fresh temp stage.
if (PHP_SAPI !== 'cli' || $argc !== 4 || !class_exists('ZipArchive')) {
    fwrite(STDERR, "Usage: php package-contract.php <stock-package-manager.php> <package> <sha256>\n");
    exit(2);
}
if (!hash_equals($argv[3], hash_file('sha256', $argv[2]) ?: '')) {
    throw new RuntimeException('Package digest mismatch.');
}
require_once $argv[1];
require_once dirname(__DIR__, 2) . '/adapters/runtime_support.php';
require_once dirname(__DIR__, 2) . '/adapters/brainwash.php';
$root = sys_get_temp_dir() . '/qd-brainwash-package-' . bin2hex(random_bytes(16));
if (!mkdir($root, 0700)) throw new RuntimeException('Could not create private test directory.');
try {
    // The validator needs no installed-package state for this operation.
    $manager = (new ReflectionClass(DwemerPluginPackageManager::class))->newInstanceWithoutConstructor();
    $manifest = $manager->validateAndExtractArchive($argv[2], $root . '/stage');
    if (($manifest['name'] ?? null) !== 'brainwash'
        || ($manifest['version'] ?? null) !== QD_BRAINWASH_EXPECTED_VERSION
        || !qd_brainwash_manifest_ready($root . '/stage/server')) {
        throw new RuntimeException('Unexpected validated package identity.');
    }
    echo "brainwash stock package contract passed\n";
} finally {
    $entries = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::CHILD_FIRST
    );
    foreach ($entries as $entry) {
        if ($entry->isDir() && !$entry->isLink()) rmdir($entry->getPathname());
        else unlink($entry->getPathname());
    }
    rmdir($root);
}
