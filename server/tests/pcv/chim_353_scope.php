<?php
declare(strict_types=1);

// Run with php -n. This fixture checks admission decisions without a database.
if (extension_loaded('pgsql')) {
    throw new RuntimeException('Run this fixture with php -n.');
}
require_once __DIR__ . '/../../adapters/runtime_support.php';

function pg_query($connection, $sql) {
    global $fixture;
    if (str_contains($sql, 'to_regclass')) {
        return (object)['rows' => [$fixture['tables'] + ['blobs' => 'f', 'profiles_kind' => 'r', 'settings_kind' => 'r', 'blobs_kind' => 'r']]];
    }
    if (str_contains($sql, 'SELECT key, value')) {
        return (object)['rows' => $fixture['settings'] ?? []];
    }
    if (str_contains($sql, 'pg_namespace')) {
        return (object)['rows' => [$fixture['unprofiled'] ?? ['schemas' => 'f', 'identity' => 'f']]];
    }
    throw new RuntimeException('Unexpected query.');
}
function pg_num_rows($result) { return count($result->rows); }
function pg_fetch_assoc($result) { return array_shift($result->rows) ?: false; }
function pg_free_result($result) { return true; }
function pth_state($connection) { global $fixture; return $fixture['state']; }

$cases = [
    'no catalog' => [['tables' => ['profiles' => 'f', 'settings' => 'f']], true],
    'settings only' => [['tables' => ['profiles' => 'f', 'settings' => 't'],
        'settings' => [['key' => 'PLAYTHROUGH_AUTO_SWITCH', 'value' => 'false']]], true],
    'orphan blobs' => [['tables' => ['profiles' => 'f', 'settings' => 't', 'blobs' => 't']], false],
    'view settings' => [['tables' => ['profiles' => 'f', 'settings' => 't', 'settings_kind' => 'v']], false],
    'view profiles' => [['tables' => ['profiles' => 't', 'settings' => 't', 'profiles_kind' => 'v']], false],
    'managed switch waiting' => [['tables' => ['profiles' => 't', 'settings' => 't'],
        'settings' => [['key' => 'PLAYTHROUGH_AUTO_SWITCH', 'value' => 'true'], ['key' => 'PLAYTHROUGH_SESSION', 'value' => '{"status":"waiting"}']],
        'state' => ['available' => true, 'active_id' => 1, 'auto_switch_pending' => false]], false],
    'managed switch ready' => [['tables' => ['profiles' => 't', 'settings' => 't'],
        'settings' => [['key' => 'PLAYTHROUGH_AUTO_SWITCH', 'value' => 'true'], ['key' => 'PLAYTHROUGH_SESSION', 'value' => '{"status":"ready"}']],
        'state' => ['available' => true, 'active_id' => 1, 'auto_switch_pending' => false]], true],
    'partial catalog' => [['tables' => ['profiles' => 't', 'settings' => 'f']], false],
    'switch on' => [['tables' => ['profiles' => 'f', 'settings' => 't'],
        'settings' => [['key' => 'PLAYTHROUGH_AUTO_SWITCH', 'value' => 'true']]], false],
    'pending' => [['tables' => ['profiles' => 'f', 'settings' => 't'],
        'settings' => [['key' => 'PLAYTHROUGH_SESSION', 'value' => '{"status":"pending"}']]], false],
    'invalid setting' => [['tables' => ['profiles' => 'f', 'settings' => 't'],
        'settings' => [['key' => 'PLAYTHROUGH_AUTO_SWITCH', 'value' => '"false"']]], false],
    'orphan schema' => [['tables' => ['profiles' => 'f', 'settings' => 'f'],
        'unprofiled' => ['schemas' => 't', 'identity' => 'f']], false],
    'orphan identity' => [['tables' => ['profiles' => 'f', 'settings' => 'f'],
        'unprofiled' => ['schemas' => 'f', 'identity' => 't']], false],
    'inactive Dragon Break backup' => [['tables' => ['profiles' => 't', 'settings' => 't'],
        'state' => ['available' => true, 'active_id' => 0, 'auto_switch_pending' => false,
            'playthroughs' => [['id' => 1, 'active' => false]]], 'unprofiled' => ['schemas' => 't', 'identity' => 't']], true],
    'initialized empty' => [['tables' => ['profiles' => 't', 'settings' => 't'],
        'state' => ['available' => true, 'active_id' => 0, 'auto_switch_pending' => false, 'playthroughs' => []]], true],
];
foreach ($cases as $name => [$fixture, $expected]) {
    try {
        qd_runtime_home_state(true);
        $actual = true;
    } catch (Throwable $error) {
        $actual = false;
    }
    if ($actual !== $expected) throw new RuntimeException('Unexpected result: ' . $name);
}
echo 'PASS ' . count($cases) . " scope cases\n";