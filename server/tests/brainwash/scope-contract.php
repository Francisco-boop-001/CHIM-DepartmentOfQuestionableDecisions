<?php
declare(strict_types=1);

// Offline scope and exact-source admission tests. Pass the candidate server
// directory and the frozen dev.7 server directory as positional arguments.
if ($argc !== 3 || !is_dir($argv[1]) || !is_dir($argv[2])) {
    fwrite(STDERR, "Usage: php scope-contract.php <candidate-server> <dev7-server>\n");
    exit(2);
}
function check(bool $condition, string $label): void {
    if (!$condition) throw new RuntimeException($label);
}
function pth_state($connection): array { return $GLOBALS['fixture_home']; }
function ptp_product(): array { return ['meta' => 'chim_meta']; }
function expect_unavailable(callable $call, string $label): void {
    try { $call(); } catch (BrainwashFault $fault) {
        check($fault->wireCode === 'unavailable', $label . '_code');
        return;
    }
    throw new RuntimeException($label . '_accepted');
}
require_once dirname(__DIR__, 2) . '/adapters/runtime_support.php';
require_once dirname(__DIR__, 2) . '/adapters/brainwash.php';
require_once $argv[1] . '/runtime.php';

$root = sys_get_temp_dir() . '/qd-brainwash-scope-' . bin2hex(random_bytes(16));
check(mkdir($root, 0700), 'root');
$runtime = $root . '/log/playthrough_runtime';
try {
    check(mkdir($runtime, 0700, true), 'runtime');
    $generation = $runtime . '/generation';
    file_put_contents($generation, str_repeat('a', 32));
    $GLOBALS['fixture_home'] = ['available' => false, 'active_id' => 0, 'playthroughs' => []];
    $identity = ['profileId' => 'unprofiled', 'schemaName' => 'public', 'characterId' => null,
        'scopeKey' => hash('sha256', "qd-department-unprofiled-v1\0public")];
    $calls = 0;
    $provider = static function ($connection) use (&$calls, $identity): array {
        check($connection === 'same-connection', 'connection');
        ++$calls;
        return $identity;
    };
    $scope = brainwash_profile_scope('same-connection', $root, $provider);
    check($calls === 1 && $scope['base'] === $identity['scopeKey'] && $scope['generation'] === str_repeat('a', 32), 'unprofiled');
    expect_unavailable(static fn() => brainwash_profile_scope('same-connection', $root), 'no_provider');
    foreach (['profileId' => 1, 'schemaName' => 'chim_profile_save_1', 'characterId' => 'bad', 'scopeKey' => str_repeat('0', 64)] as $key => $value) {
        $bad = $identity;
        $bad[$key] = $value;
        expect_unavailable(static fn() => brainwash_profile_scope('same-connection', $root, static fn() => $bad), 'bad_' . $key);
    }
    $GLOBALS['fixture_home'] = ['available' => true, 'active_id' => 0, 'auto_switch' => false,
        'auto_switch_pending' => false, 'playthroughs' => []];
    $scope = brainwash_profile_scope('same-connection', $root, $provider);
    check($calls === 1 && $scope['base'] === $identity['scopeKey'], 'existing_unprofiled');
    $GLOBALS['fixture_home']['auto_switch'] = true;
    expect_unavailable(static fn() => brainwash_profile_scope('same-connection', $root, $provider), 'enabled');
    $GLOBALS['fixture_home']['auto_switch'] = false;
    $GLOBALS['fixture_home']['auto_switch_pending'] = true;
    expect_unavailable(static fn() => brainwash_profile_scope('same-connection', $root, $provider), 'pending');
    check($calls === 1, 'no_managed_fallback');
    $GLOBALS['fixture_home'] = ['available' => false, 'active_id' => 0, 'playthroughs' => []];
    file_put_contents($generation, str_repeat('b', 32));
    $newScope = brainwash_profile_scope('same-connection', $root, $provider);
    check($newScope['base'] === $scope['base'] && $newScope['generation'] !== $scope['generation'], 'generation_change');
    file_put_contents($generation, 'bad');
    expect_unavailable(static fn() => brainwash_profile_scope('same-connection', $root, $provider), 'bad_generation');
    check(qd_brainwash_manifest_ready($argv[1]), 'candidate_pins');
    check(qd_brainwash_manifest_ready($argv[2]), 'dev7_pins');
    $copy = $root . '/owner';
    $copied = [];
    $directories = [];
    try {
        foreach (QD_BRAINWASH_EXPECTED_SOURCE_HASHES_BY_VERSION[QD_BRAINWASH_EXPECTED_VERSION] as $relative => $_) {
            $target = $copy . '/' . $relative;
            $directory = dirname($target);
            if (!is_dir($directory)) check(mkdir($directory, 0700, true), 'copy_directory');
            for ($d = $directory; str_starts_with($d, $copy); $d = dirname($d)) {
                $directories[$d] = true;
                if ($d === $copy) break;
            }
            check(copy($argv[1] . '/' . $relative, $target), 'copy_file');
            $copied[] = $target;
        }
        check(qd_brainwash_manifest_ready($copy), 'copied_pins');
        foreach ($copied as $target) {
            $bytes = file_get_contents($target);
            check(is_string($bytes), 'read_copy');
            file_put_contents($target, $bytes . " ");
            check(!qd_brainwash_manifest_ready($copy), 'altered_pin_' . basename($target));
            file_put_contents($target, $bytes);
        }
    } finally {
        foreach ($copied as $target) if (is_file($target)) unlink($target);
        foreach (array_reverse(array_keys($directories)) as $directory) if (is_dir($directory)) rmdir($directory);
    }
    echo "brainwash scope contract passed\n";
} finally {
    if (isset($generation) && is_file($generation)) unlink($generation);
    if (is_dir($runtime)) rmdir($runtime);
    if (is_dir($root . '/log')) rmdir($root . '/log');
    if (is_dir($root)) rmdir($root);
}
