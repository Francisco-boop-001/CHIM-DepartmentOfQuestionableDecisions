<?php
declare(strict_types=1);

const QD_RUNTIME_EXPECTED_PLAYTHROUGH_PREFERENCES_SHA256 = 'cce9b9b61f16d791b1c1f661e97b3e16bc4aa704113cccb80ed6ee04a90c5a3c';
const QD_RUNTIME_EXPECTED_PLAYTHROUGH_PREFERENCES_WINDOWS_CRLF_SHA256 = 'a31e349d385ea297849f66ae4d02277cfa3731399d84cc405cffa5f188fb4e64';
const QD_RUNTIME_EXPECTED_PLAYTHROUGH_HOME_SHA256 = 'e28ced10ee4410f0926f9366fca7bb80199b2f423c80afb1c960d074564b88b6';
const QD_RUNTIME_EXPECTED_PLAYTHROUGH_HOME_WINDOWS_CRLF_SHA256 = 'ac55d75bea4ab30828390cba4bfc50ecb3db91e43c72080705c00abbac1ef18b';
const QD_RUNTIME_EXPECTED_PLAYTHROUGH_RUNTIME_SHA256 = 'd480af9d658c8e754b78d1e4ca6056544d21942facbafd94b23ab1da4cb1cd9c';
const QD_RUNTIME_EXPECTED_PLAYTHROUGH_RUNTIME_WINDOWS_CRLF_SHA256 = 'ec29467c61873f255d3bc13962466ab04f12b3bc2bd6d29276e53878088a1d7e';

/**
 * Small source-backed CHIM runtime helpers. Nothing in this file opens a
 * connection or reads engine files until an authenticated operation calls it.
 */

function qd_runtime_with_owned_connection(callable $connect, callable $close, callable $callback): mixed
{
    $connection = $connect();
    if ($connection === false || $connection === null) {
        throw new RuntimeException('The active CHIM profile is unavailable.');
    }
    try {
        return $callback($connection);
    } finally {
        $close($connection);
    }
}

function qd_runtime_scope_key_from_home_state(array $homeState, string $schemaName): string
{
    if (($homeState['available'] ?? null) !== true || !is_array($homeState['playthroughs'] ?? null)) {
        throw new InvalidArgumentException('The active CHIM profile is unavailable.');
    }
    if (($homeState['auto_switch_pending'] ?? false) === true) {
        throw new InvalidArgumentException('A CHIM profile switch is still pending.');
    }
    $activeId = filter_var($homeState['active_id'] ?? null, FILTER_VALIDATE_INT);
    if (!is_int($activeId) || $activeId < 1) {
        throw new InvalidArgumentException('There is no active CHIM profile.');
    }

    $matches = [];
    foreach ($homeState['playthroughs'] as $profile) {
        if (!is_array($profile) || !is_bool($profile['active'] ?? null)) {
            throw new InvalidArgumentException('The active CHIM profile is ambiguous.');
        }
        if ($profile['active']) {
            $matches[] = $profile;
        }
    }
    if (count($matches) !== 1 || filter_var($matches[0]['id'] ?? null, FILTER_VALIDATE_INT) !== $activeId) {
        throw new InvalidArgumentException('The active CHIM profile is ambiguous.');
    }

    $profile = $matches[0];
    $characterId = $profile['character_id'] ?? null;
    if (preg_match('/\Achim_profile_[a-z0-9_]{1,50}\z/D', $schemaName) !== 1
        || ($profile['available'] ?? null) !== true
        || !is_string($characterId) || preg_match('/\A[a-f0-9]{32}\z/D', $characterId) !== 1) {
        throw new InvalidArgumentException('The active CHIM character identity is unavailable.');
    }

    return hash('sha256', "qd-department-scope-v1\0" . $activeId . "\0" . $schemaName . "\0" . $characterId);
}

function qd_runtime_engine_root(): string
{
    $configured = getenv('QD_CHIM_ROOT');
    $fromEnvironment = is_string($configured) && $configured !== '';
    if (!$fromEnvironment) {
        // Installed at ext/questionable_decisions/adapters/runtime_support.php.
        $configured = dirname(__DIR__, 3);
    }
    if (str_contains($configured, "\0") || (!$fromEnvironment && is_link($configured))) {
        throw new RuntimeException('The trusted CHIM source root is unavailable.');
    }
    $root = realpath($configured);
    if (!is_string($root) || !is_dir($root) || !is_file($root . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'playthrough_preferences.php')) {
        throw new RuntimeException('The trusted CHIM source root is unavailable.');
    }
    return $root;
}

function qd_runtime_extension_root(string $extension): string
{
    if (preg_match('/\A[a-z][a-z0-9_]{0,63}\z/D', $extension) !== 1) {
        throw new RuntimeException('The requested CHIM extension is unavailable.');
    }
    $coreRoot = qd_runtime_engine_root();
    $candidate = $coreRoot . DIRECTORY_SEPARATOR . 'ext' . DIRECTORY_SEPARATOR . $extension;
    $root = realpath($candidate);
    if (!is_string($root) || !is_dir($root) || is_link($candidate) || !qd_path_is_within($root, $coreRoot)) {
        throw new RuntimeException('The requested CHIM extension is unavailable.');
    }
    return $root;
}

/** Accept the pinned LF bytes or the exact, independently hashed Windows CRLF checkout. */
function qd_runtime_source_matches_pins(string $path, string $expectedLfSha256, string $expectedWindowsCrlfSha256): bool
{
    if (!is_file($path) || is_link($path)) {
        return false;
    }
    $actualFileSha256 = strtolower((string)@hash_file('sha256', $path));
    if (hash_equals($expectedLfSha256, $actualFileSha256)) {
        return true;
    }
    if (!hash_equals($expectedWindowsCrlfSha256, $actualFileSha256)) {
        return false;
    }
    $bytes = @file_get_contents($path);
    if (!is_string($bytes) || !hash_equals($expectedWindowsCrlfSha256, hash('sha256', $bytes))
        || preg_match('/(?<!\r)\n|\r(?!\n)/', $bytes) === 1) {
        return false;
    }
    return hash_equals($expectedLfSha256, hash('sha256', str_replace("\r\n", "\n", $bytes)));
}

/** Load only the pinned read-request lock helpers; called after the pair is authenticated. */
function qd_runtime_load_profile_lock_helpers(): void
{
    $root = qd_runtime_engine_root();
    $path = $root . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'playthrough_runtime.php';
    if (!qd_runtime_source_matches_pins(
        $path,
        QD_RUNTIME_EXPECTED_PLAYTHROUGH_RUNTIME_SHA256,
        QD_RUNTIME_EXPECTED_PLAYTHROUGH_RUNTIME_WINDOWS_CRLF_SHA256,
    )) {
        throw new RuntimeException('The pinned Playthrough Saves request lease is unavailable.');
    }
    require_once $path;
    foreach (['ptr_runtime_file', 'ptr_runtime_paused'] as $function) {
        if (!function_exists($function)
            || realpath((new ReflectionFunction($function))->getFileName() ?: '') !== realpath($path)) {
            throw new RuntimeException('The pinned Playthrough Saves request lease is unavailable.');
        }
    }
}

/** Keep a Department request on one active playthrough through all reads and owner commits. */
function qd_runtime_with_profile_lease(callable $callback): mixed
{
    if (isset($GLOBALS['ptr_runtime_lease']) && is_resource($GLOBALS['ptr_runtime_lease'])) {
        return $callback(); // main.php already owns this request's core lease; never close it here.
    }
    if (is_resource($GLOBALS['qd_runtime_owned_profile_lease'] ?? null)) {
        return $callback(); // Nested trusted helpers reuse our one shared lease.
    }
    if (!empty($GLOBALS['ptr_runtime_controller'])) {
        throw new QDServerFault('busy');
    }
    try {
        qd_runtime_load_profile_lock_helpers();
        if (ptr_runtime_paused()) {
            throw new QDServerFault('busy');
        }
        $lease = ptr_runtime_file('work.lock');
        if (!is_resource($lease)) {
            throw new QDServerFault('unavailable');
        }
        if (!@flock($lease, LOCK_SH | LOCK_NB) || ptr_runtime_paused()) {
            fclose($lease);
            throw new QDServerFault('busy');
        }
    } catch (QDServerFault $error) {
        throw $error;
    } catch (Throwable) {
        throw new QDServerFault('unavailable');
    }

    $GLOBALS['qd_runtime_owned_profile_lease'] = $lease;
    try {
        return $callback();
    } finally {
        unset($GLOBALS['qd_runtime_owned_profile_lease']);
        if (is_resource($lease)) {
            fclose($lease);
        }
    }
}

/** Capture the real CHIM restore generation while the request owns work.lock SH. */
function qd_runtime_with_correspondence_lease(string $ownerRoot, callable $callback): mixed
{
    if (!empty($GLOBALS['ptr_runtime_controller'])) throw new QDServerFault('busy');
    if (array_key_exists('ptr_runtime_lease', $GLOBALS) && !is_resource($GLOBALS['ptr_runtime_lease'])) {
        throw new QDServerFault('unavailable');
    }
    if (array_key_exists('ptr_runtime_generation', $GLOBALS) && !is_string($GLOBALS['ptr_runtime_generation'])) {
        throw new QDServerFault('unavailable');
    }
    try {
        qd_runtime_load_profile_lock_helpers();
        $coreRoot = qd_runtime_core_root();
        $canonicalOwnerRoot = realpath($ownerRoot);
        if (!is_string($canonicalOwnerRoot) || dirname($canonicalOwnerRoot, 2) !== $coreRoot) {
            throw new RuntimeException('The pinned Correspondence engine root does not match CHIM.');
        }
        if (array_key_exists('ENGINE_PATH', $GLOBALS)) {
            if (!is_string($GLOBALS['ENGINE_PATH']) || realpath($GLOBALS['ENGINE_PATH']) !== $coreRoot) {
                throw new RuntimeException('The Correspondence engine root does not match CHIM.');
            }
        }
        return qd_runtime_with_profile_lease(static function () use ($canonicalOwnerRoot, $coreRoot, $callback): mixed {
            $lease = qd_runtime_correspondence_lease_resource($coreRoot);
            $generation = qd_runtime_correspondence_read_generation();
            if (array_key_exists('ptr_runtime_lease', $GLOBALS)
                && (!is_resource($GLOBALS['ptr_runtime_lease'])
                    || $GLOBALS['ptr_runtime_lease'] !== $lease
                    || !array_key_exists('ptr_runtime_generation', $GLOBALS)
                    || !is_string($GLOBALS['ptr_runtime_generation'])
                    || !hash_equals($generation, $GLOBALS['ptr_runtime_generation']))) {
                throw new RuntimeException('The current core lease generation is unavailable.');
            }
            if (array_key_exists('ptr_runtime_generation', $GLOBALS)
                && (!is_string($GLOBALS['ptr_runtime_generation']) || !hash_equals($generation, $GLOBALS['ptr_runtime_generation']))) {
                throw new RuntimeException('The current core generation is stale.');
            }
            return $callback($generation, $lease, $coreRoot, $canonicalOwnerRoot);
        });
    } catch (QDServerFault $error) {
        throw $error;
    } catch (Throwable) {
        throw new QDServerFault('unavailable');
    }
}

/** Temporarily lend the existing Department SH handle to the owner's idempotent runtime entry. */
function qd_runtime_with_correspondence_owner_lease(string $ownerRoot, string $expectedGeneration, mixed $lease, callable $callback): mixed
{
    $keys = ['ptr_runtime_lease', 'ptr_runtime_generation', 'ENGINE_PATH'];
    $saved = qd_runtime_correspondence_save_globals($keys);
    try {
        if (!is_resource($lease) || !empty($GLOBALS['ptr_runtime_controller'])) {
            throw new RuntimeException('The current core lease is unavailable.');
        }
        $canonicalOwnerRoot = realpath($ownerRoot);
        $coreRoot = qd_runtime_core_root();
        if (!is_string($canonicalOwnerRoot) || dirname($canonicalOwnerRoot, 2) !== $coreRoot
            || !hash_equals($expectedGeneration, qd_runtime_correspondence_read_generation())
            || qd_runtime_correspondence_lease_resource($coreRoot) !== $lease) {
            throw new RuntimeException('The current core lease generation changed.');
        }
        if (array_key_exists('ENGINE_PATH', $GLOBALS)) {
            if (!is_string($GLOBALS['ENGINE_PATH']) || realpath($GLOBALS['ENGINE_PATH']) !== $coreRoot) {
                throw new RuntimeException('The Correspondence engine root does not match CHIM.');
            }
        } else {
            $GLOBALS['ENGINE_PATH'] = $coreRoot;
        }
        if (array_key_exists('ptr_runtime_lease', $GLOBALS)) {
            if (!is_resource($GLOBALS['ptr_runtime_lease']) || $GLOBALS['ptr_runtime_lease'] !== $lease
                || !array_key_exists('ptr_runtime_generation', $GLOBALS)
                || !is_string($GLOBALS['ptr_runtime_generation'])
                || !hash_equals($expectedGeneration, $GLOBALS['ptr_runtime_generation'])) {
                throw new RuntimeException('The existing core runtime lease is stale.');
            }
        } else {
            $GLOBALS['ptr_runtime_lease'] = $lease;
            if (array_key_exists('ptr_runtime_generation', $GLOBALS)) {
                if (!is_string($GLOBALS['ptr_runtime_generation']) || !hash_equals($expectedGeneration, $GLOBALS['ptr_runtime_generation'])) {
                    throw new RuntimeException('The existing core runtime generation is stale.');
                }
            } else {
                $GLOBALS['ptr_runtime_generation'] = $expectedGeneration;
            }
        }
        return $callback();
    } catch (QDServerFault $error) {
        throw $error;
    } catch (Throwable) {
        throw new QDServerFault('unavailable');
    } finally {
        qd_runtime_correspondence_restore_globals($saved);
    }
}

function qd_runtime_correspondence_read_generation(): string
{
    $coreRoot = qd_runtime_core_root();
    $logRoot = $coreRoot . DIRECTORY_SEPARATOR . 'log';
    $runtimeRoot = $logRoot . DIRECTORY_SEPARATOR . 'playthrough_runtime';
    $generationPath = $runtimeRoot . DIRECTORY_SEPARATOR . 'generation';
    clearstatcache(true, $logRoot);
    clearstatcache(true, $runtimeRoot);
    clearstatcache(true, $generationPath);
    if (is_link($logRoot) || is_link($runtimeRoot) || is_link($generationPath)) {
        throw new RuntimeException('The core restore generation is not a regular file.');
    }
    $canonicalRuntimeRoot = realpath($runtimeRoot);
    if (!is_string($canonicalRuntimeRoot) || !is_dir($canonicalRuntimeRoot)
        || !is_readable($canonicalRuntimeRoot)
        || !str_starts_with($canonicalRuntimeRoot, $coreRoot . DIRECTORY_SEPARATOR)) {
        throw new RuntimeException('The core restore generation path is unavailable.');
    }
    $linkStat = @lstat($generationPath);
    if ($linkStat === false) return '';
    $pathStat = @stat($generationPath);
    if (!is_array($pathStat) || (($linkStat['mode'] ?? 0) & 0170000) !== 0100000
        || (($pathStat['mode'] ?? 0) & 0170000) !== 0100000) {
        throw new RuntimeException('The core restore generation is not a regular file.');
    }
    $handle = @fopen($generationPath, 'rb');
    if ($handle === false) throw new RuntimeException('The core restore generation cannot be read.');
    try {
        $stat = fstat($handle);
        if (!is_array($stat) || !isset($stat['mode'], $stat['size'])
            || (($stat['mode'] & 0170000) !== 0100000) || $stat['size'] < 1 || $stat['size'] > 256) {
            throw new RuntimeException('The core restore generation has an invalid size or type.');
        }
        $raw = stream_get_contents($handle, 257);
        clearstatcache(true, $generationPath);
        $afterLinkStat = @lstat($generationPath);
        $afterPathStat = @stat($generationPath);
        if (!is_string($raw) || strlen($raw) > 256 || !is_int($pathStat['dev'] ?? null) || !is_int($pathStat['ino'] ?? null)
            || !is_int($stat['dev'] ?? null) || !is_int($stat['ino'] ?? null)
            || !is_array($afterLinkStat) || !is_array($afterPathStat)
            || (($afterLinkStat['mode'] ?? 0) & 0170000) !== 0100000
            || (($afterPathStat['mode'] ?? 0) & 0170000) !== 0100000
            || ($pathStat['dev'] ?? null) !== ($stat['dev'] ?? null)
            || ($pathStat['ino'] ?? null) !== ($stat['ino'] ?? null)
            || ($afterLinkStat['dev'] ?? null) !== ($stat['dev'] ?? null)
            || ($afterLinkStat['ino'] ?? null) !== ($stat['ino'] ?? null)
            || ($afterPathStat['dev'] ?? null) !== ($stat['dev'] ?? null)
            || ($afterPathStat['ino'] ?? null) !== ($stat['ino'] ?? null)) {
            throw new RuntimeException('The core restore generation changed while being read.');
        }
        $generation = trim($raw);
        if (preg_match('/\A[0-9a-f]{32}\z/D', $generation) !== 1) {
            throw new RuntimeException('The core restore generation is malformed.');
        }
        return $generation;
    } finally {
        fclose($handle);
    }
}

function qd_runtime_correspondence_lease_resource(string $coreRoot): mixed
{
    $lease = $GLOBALS['ptr_runtime_lease'] ?? $GLOBALS['qd_runtime_owned_profile_lease'] ?? null;
    if (!is_resource($lease)) throw new RuntimeException('The shared profile lease is unavailable.');
    if (is_resource($GLOBALS['ptr_runtime_lease'] ?? null)
        && is_resource($GLOBALS['qd_runtime_owned_profile_lease'] ?? null)
        && $GLOBALS['ptr_runtime_lease'] !== $GLOBALS['qd_runtime_owned_profile_lease']) {
        throw new RuntimeException('The shared profile lease handles do not match.');
    }
    $path = $coreRoot . DIRECTORY_SEPARATOR . 'log' . DIRECTORY_SEPARATOR . 'playthrough_runtime' . DIRECTORY_SEPARATOR . 'work.lock';
    clearstatcache(true, $path);
    $linkStat = @lstat($path);
    $pathStat = @stat($path);
    $handleStat = @fstat($lease);
    if (!is_array($linkStat) || !is_array($pathStat) || !is_array($handleStat)
        || (($linkStat['mode'] ?? 0) & 0170000) !== 0100000
        || (($pathStat['mode'] ?? 0) & 0170000) !== 0100000
        || (($handleStat['mode'] ?? 0) & 0170000) !== 0100000
        || !is_int($linkStat['dev'] ?? null) || !is_int($linkStat['ino'] ?? null)
        || !is_int($pathStat['dev'] ?? null) || !is_int($pathStat['ino'] ?? null)
        || !is_int($handleStat['dev'] ?? null) || !is_int($handleStat['ino'] ?? null)
        || $linkStat['ino'] === 0 || $pathStat['ino'] === 0 || $handleStat['ino'] === 0
        || $linkStat['dev'] !== $pathStat['dev'] || $linkStat['ino'] !== $pathStat['ino']
        || $pathStat['dev'] !== $handleStat['dev'] || $pathStat['ino'] !== $handleStat['ino']) {
        throw new RuntimeException('The shared profile lease path no longer identifies the held file.');
    }
    $expected = realpath($path);
    $metadata = stream_get_meta_data($lease);
    $uri = is_array($metadata) ? ($metadata['uri'] ?? null) : null;
    if (!is_string($expected) || !is_string($uri) || realpath($uri) !== $expected) {
        throw new RuntimeException('The shared profile lease is not the pinned work.lock handle.');
    }
    return $lease;
}

function qd_runtime_correspondence_save_globals(array $keys): array
{
    $saved = [];
    foreach ($keys as $key) {
        $saved[$key] = [array_key_exists($key, $GLOBALS), $GLOBALS[$key] ?? null];
    }
    return $saved;
}

function qd_runtime_correspondence_restore_globals(array $saved): void
{
    foreach ($saved as $key => [$present, $value]) {
        if ($present) $GLOBALS[$key] = $value;
        else unset($GLOBALS[$key]);
    }
}

function qd_runtime_core_root(): string
{
    return qd_runtime_engine_root();
}

function qd_runtime_load_core_readers(): void
{
    static $loaded = false;
    if ($loaded) {
        return;
    }
    $root = qd_runtime_engine_root();
    $preferences = $root . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'playthrough_preferences.php';
    $home = $root . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'playthrough_home.php';
    $runtime = $root . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'playthrough_runtime.php';
    foreach ([
        $preferences => [QD_RUNTIME_EXPECTED_PLAYTHROUGH_PREFERENCES_SHA256, QD_RUNTIME_EXPECTED_PLAYTHROUGH_PREFERENCES_WINDOWS_CRLF_SHA256],
        $home => [QD_RUNTIME_EXPECTED_PLAYTHROUGH_HOME_SHA256, QD_RUNTIME_EXPECTED_PLAYTHROUGH_HOME_WINDOWS_CRLF_SHA256],
        $runtime => [QD_RUNTIME_EXPECTED_PLAYTHROUGH_RUNTIME_SHA256, QD_RUNTIME_EXPECTED_PLAYTHROUGH_RUNTIME_WINDOWS_CRLF_SHA256],
    ] as $path => $expectedHashes) {
        if (!qd_runtime_source_matches_pins($path, $expectedHashes[0], $expectedHashes[1])
            && !($path === $preferences && qd_runtime_source_matches_pins($path,
                'fc9562fad12b867a5593d06bc0b0b8167120b0270088c343ae3db074e4b3f475',
                '02ec005e7109af689056783bf54d9b3080fcfa16194c5dfda0526c5add4eaf41'))) {
            throw new RuntimeException('The pinned CHIM playthrough reader is unavailable.');
        }
    }
    if (!is_file($home)) {
        throw new RuntimeException('The pinned CHIM playthrough reader is unavailable.');
    }
    require_once $preferences;
    require_once $runtime;
    require_once $home;
    if (!function_exists('ptp_connect') || !function_exists('pth_state')
        || !function_exists('ptr_runtime_file') || !function_exists('ptr_runtime_paused')) {
        throw new RuntimeException('The CHIM playthrough reader contract is unavailable.');
    }
    $loaded = true;
}

function qd_runtime_resolve_scope(string $pairId): string
{
    if (preg_match('/\A[0-9a-f-]{36}\z/D', $pairId) !== 1) {
        throw new InvalidArgumentException('The issued pair is invalid.');
    }
    return qd_runtime_with_core_db(static function ($connection): string {
        return qd_runtime_active_playthrough($connection)['scopeKey'];
    });
}

/** Open and close an owned ptp_connect() connection around one bounded read. */
function qd_runtime_with_core_db(callable $callback): mixed
{
    qd_runtime_load_core_readers();
    if (!function_exists('pg_close')) {
        throw new RuntimeException('The CHIM database reader is unavailable.');
    }
    return qd_runtime_with_owned_connection(
        static fn() => ptp_connect(),
        static function ($connection): void { @pg_close($connection); },
        $callback,
    );
}

/** Apply transaction-local profile read caps without loosening an existing shorter timeout. */
function qd_runtime_apply_profile_read_bounds(mixed $connection): void
{
    $result = @pg_query_params($connection,
        "SELECT name, setting::bigint AS setting_ms FROM pg_settings WHERE name IN ($1,$2)",
        ['lock_timeout', 'statement_timeout']);
    if ($result === false) {
        throw new RuntimeException('The active CHIM profile read could not be bounded.');
    }
    $settings = [];
    try {
        if (pg_num_rows($result) !== 2) {
            throw new RuntimeException('The active CHIM profile read limits are unavailable.');
        }
        for ($index = 0; $index < 2; $index++) {
            $row = pg_fetch_assoc($result);
            $name = is_array($row) ? ($row['name'] ?? null) : null;
            $milliseconds = is_array($row) ? filter_var($row['setting_ms'] ?? null, FILTER_VALIDATE_INT) : false;
            if (!in_array($name, ['lock_timeout', 'statement_timeout'], true)
                || !is_int($milliseconds) || $milliseconds < 0 || array_key_exists($name, $settings)) {
                throw new RuntimeException('The active CHIM profile read limits are invalid.');
            }
            $settings[$name] = $milliseconds;
        }
    } finally {
        @pg_free_result($result);
    }

    if (count($settings) !== 2) {
        throw new RuntimeException('The active CHIM profile read limits are incomplete.');
    }
    $lockMilliseconds = $settings['lock_timeout'] > 0 ? min($settings['lock_timeout'], 2000) : 2000;
    $statementMilliseconds = $settings['statement_timeout'] > 0 ? min($settings['statement_timeout'], 3000) : 3000;
    $bounded = @pg_query_params($connection,
        "SELECT set_config('lock_timeout', $1, true) AS lock_timeout, "
            . "set_config('statement_timeout', $2, true) AS statement_timeout",
        [$lockMilliseconds . 'ms', $statementMilliseconds . 'ms']);
    if ($bounded === false) {
        throw new RuntimeException('The active CHIM profile read limits could not be applied.');
    }
    try {
        if (pg_num_rows($bounded) !== 1) {
            throw new RuntimeException('The active CHIM profile read limits could not be verified.');
        }
    } finally {
        @pg_free_result($bounded);
    }
    $verified = @pg_query_params($connection,
        "SELECT name, setting::bigint AS setting_ms FROM pg_settings WHERE name IN ($1,$2)",
        ['lock_timeout', 'statement_timeout']);
    if ($verified === false) {
        throw new RuntimeException('The active CHIM profile read limits could not be verified.');
    }
    $actual = [];
    try {
        if (pg_num_rows($verified) !== 2) {
            throw new RuntimeException('The active CHIM profile read limits could not be verified.');
        }
        for ($index = 0; $index < 2; $index++) {
            $row = pg_fetch_assoc($verified);
            $name = is_array($row) ? ($row['name'] ?? null) : null;
            $milliseconds = is_array($row) ? filter_var($row['setting_ms'] ?? null, FILTER_VALIDATE_INT) : false;
            if (!in_array($name, ['lock_timeout', 'statement_timeout'], true)
                || !is_int($milliseconds) || array_key_exists($name, $actual)) {
                throw new RuntimeException('The active CHIM profile read limits could not be verified.');
            }
            $actual[$name] = $milliseconds;
        }
    } finally {
        @pg_free_result($verified);
    }
    if (($actual['lock_timeout'] ?? null) !== $lockMilliseconds
        || ($actual['statement_timeout'] ?? null) !== $statementMilliseconds) {
        throw new RuntimeException('The active CHIM profile read limits could not be verified.');
    }
}

/** Read the catalog and switch controls in the caller's bounded transaction. */
function qd_runtime_home_state(mixed $connection): array
{
    $result = @pg_query($connection, "SELECT to_regclass('chim_meta.playthrough_profiles') IS NOT NULL AS profiles,
        to_regclass('chim_meta.settings') IS NOT NULL AS settings,
        to_regclass('chim_meta.playthrough_blobs') IS NOT NULL AS blobs,
        (SELECT relkind::text FROM pg_catalog.pg_class WHERE oid = to_regclass('chim_meta.playthrough_profiles')) AS profiles_kind,
        (SELECT relkind::text FROM pg_catalog.pg_class WHERE oid = to_regclass('chim_meta.settings')) AS settings_kind,
        (SELECT relkind::text FROM pg_catalog.pg_class WHERE oid = to_regclass('chim_meta.playthrough_blobs')) AS blobs_kind");
    if ($result === false || pg_num_rows($result) !== 1) {
        throw new RuntimeException('The configured CHIM profile catalog is unavailable.');
    }
    try {
        $tables = pg_fetch_assoc($result);
    } finally {
        @pg_free_result($result);
    }
    if (!is_array($tables) || !in_array($tables['profiles'] ?? null, ['t', 'f'], true)
        || !in_array($tables['settings'] ?? null, ['t', 'f'], true)
        || !in_array($tables['blobs'] ?? null, ['t', 'f'], true)
        || ($tables['profiles'] === 't' && ($tables['profiles_kind'] ?? null) !== 'r')
        || ($tables['settings'] === 't' && ($tables['settings_kind'] ?? null) !== 'r')
        || ($tables['blobs'] === 't' && ($tables['blobs_kind'] ?? null) !== 'r')
        || ($tables['profiles'] === 'f' && $tables['blobs'] === 't')
        || ($tables['profiles'] === 't' && $tables['settings'] !== 't')) {
        throw new RuntimeException('The configured CHIM profile catalog is incomplete.');
    }
    $settings = [];
    if ($tables['settings'] === 't') {
        $result = @pg_query($connection, "SELECT key, value FROM chim_meta.settings
            WHERE key IN ('PLAYTHROUGH_AUTO_SWITCH', 'PLAYTHROUGH_SESSION', 'PLAYTHROUGH_CHARACTER_LINKS',
                'PLAYTHROUGH_PROVISIONAL_NAMES', 'PLAYTHROUGH_RETIRED_CLIENTS', 'PLAYTHROUGH_HOME_REVISION')");
        if ($result === false) {
            throw new RuntimeException('The CHIM switch settings are unavailable.');
        }
        try {
            while ($row = pg_fetch_assoc($result)) {
                if (array_key_exists($row['key'], $settings) || !is_string($row['value'] ?? null)) {
                    throw new RuntimeException('The CHIM switch settings are invalid.');
                }
                $settings[$row['key']] = json_decode($row['value'], true, 32, JSON_THROW_ON_ERROR);
            }
        } finally {
            @pg_free_result($result);
        }
    }
    $auto = array_key_exists('PLAYTHROUGH_AUTO_SWITCH', $settings) ? $settings['PLAYTHROUGH_AUTO_SWITCH'] : false;
    $session = array_key_exists('PLAYTHROUGH_SESSION', $settings) ? $settings['PLAYTHROUGH_SESSION'] : [];
    if (!is_bool($auto) || !is_array($session)
        || ($session !== [] && !in_array($session['status'] ?? null, ['ready', 'waiting'], true))) {
        throw new RuntimeException('The CHIM profile switch is not settled.');
    }
    if ($tables['profiles'] === 't') {
        $state = pth_state($connection);
        if (($state['available'] ?? null) !== true || ($state['auto_switch_pending'] ?? null) !== false
            || ($auto && (($state['active_id'] ?? 0) < 1 || ($session['status'] ?? null) !== 'ready'))) {
            throw new RuntimeException('The CHIM profile switch is not settled.');
        }
    } else {
        if ($auto || array_filter($settings, static fn($value, $key): bool =>
            $key !== 'PLAYTHROUGH_AUTO_SWITCH' && $value !== [], ARRAY_FILTER_USE_BOTH) !== []) {
            throw new RuntimeException('The CHIM profile catalog is incomplete.');
        }
        $state = ['available' => true, 'active_id' => 0, 'auto_switch' => false,
            'auto_switch_pending' => false, 'playthroughs' => []];
    }
    if ($tables['profiles'] === 'f') {
        $result = @pg_query($connection, "SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname ~ '^chim_profile_') AS schemas,
            EXISTS (SELECT 1 FROM public.core_player WHERE id = 'playthrough_id' AND COALESCE(value, '') <> '') AS identity");
        if ($result === false || pg_num_rows($result) !== 1) {
            throw new RuntimeException('The unprofiled CHIM identity is unavailable.');
        }
        try {
            $row = pg_fetch_assoc($result);
            if (!is_array($row) || ($row['schemas'] ?? null) !== 'f' || ($row['identity'] ?? null) !== 'f'
                || $auto || $session !== []) {
                throw new RuntimeException('The unprofiled CHIM identity is ambiguous.');
            }
        } finally {
            @pg_free_result($result);
        }
    }
    return $state;
}
/** Read only the current authoritative profile identity through pinned pth_state(). */
function qd_runtime_active_playthrough(mixed $connection): array
{
    if ($connection === false || $connection === null || !function_exists('pth_state')
        || !function_exists('pg_transaction_status') || !function_exists('pg_query')
        || !function_exists('pg_query_params') || !function_exists('pg_fetch_assoc')
        || !function_exists('pg_num_rows') || !function_exists('pg_free_result')) {
        throw new RuntimeException('The active CHIM profile is unavailable.');
    }

    $transactionStatus = pg_transaction_status($connection);
    $ownsTransaction = $transactionStatus === PGSQL_TRANSACTION_IDLE;
    if (!$ownsTransaction && $transactionStatus !== PGSQL_TRANSACTION_INTRANS) {
        throw new RuntimeException('The active CHIM profile is unavailable.');
    }
    if ($ownsTransaction && pg_query($connection, 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY') === false) {
        throw new RuntimeException('The active CHIM profile is unavailable.');
    }
    $savepoint = 'qd_runtime_profile_read';
    $callerSavepoint = false;
    if (!$ownsTransaction) {
        if (pg_query($connection, 'SAVEPOINT ' . $savepoint) === false) {
            throw new RuntimeException('The active CHIM profile is unavailable.');
        }
        $callerSavepoint = true;
    }
    try {
        qd_runtime_apply_profile_read_bounds($connection);
        $homeState = qd_runtime_home_state($connection);
        if (($homeState['available'] ?? null) !== true || !is_array($homeState['playthroughs'] ?? null)) {
            throw new RuntimeException('The active CHIM profile is unavailable.');
        }
        $meta = function_exists('ptp_product') ? ptp_product()['meta'] ?? null : null;
        if ($meta !== 'chim_meta') {
            throw new RuntimeException('The configured CHIM profile catalog is unavailable.');
        }
        $activeId = filter_var($homeState['active_id'] ?? null, FILTER_VALIDATE_INT);
        $pending = $homeState['auto_switch_pending'] ?? false;
        if (!is_int($activeId) || $activeId < 0 || !is_bool($pending) || $pending) {
            throw new RuntimeException('There is no settled active CHIM profile.');
        }
        $playthroughs = $homeState['playthroughs'];
        if (!array_is_list($playthroughs)) {
            throw new RuntimeException('The active CHIM profile is ambiguous.');
        }
        $activeChoices = [];
        $seenProfileIds = [];
        foreach ($playthroughs as $profile) {
            $profileId = is_array($profile) ? filter_var($profile['id'] ?? null, FILTER_VALIDATE_INT) : false;
            if (!is_array($profile) || !is_bool($profile['active'] ?? null)
                || !is_int($profileId) || $profileId < 1 || isset($seenProfileIds[(string)$profileId])) {
                throw new RuntimeException('The active CHIM profile is ambiguous.');
            }
            $seenProfileIds[(string)$profileId] = true;
            if ($profile['active']) {
                $activeChoices[] = $profile;
            }
        }

        if ($activeId === 0) {
            if (($homeState['auto_switch'] ?? null) !== false || $activeChoices !== []) {
                throw new RuntimeException('There is no settled active CHIM profile.');
            }
            $identity = [
                'profileId' => 'unprofiled',
                'schemaName' => 'public',
                'characterId' => null,
                'scopeKey' => hash('sha256', "qd-department-unprofiled-v1\0public"),
            ];
        } else {
            if ($activeId < 1 || count($activeChoices) !== 1
                || filter_var($activeChoices[0]['id'] ?? null, FILTER_VALIDATE_INT) !== $activeId) {
                throw new RuntimeException('The active CHIM profile is ambiguous.');
            }
            $choice = $activeChoices[0];
            if (($choice['available'] ?? null) !== true
                || !is_string($choice['character_id'] ?? null)
                || preg_match('/\A[a-f0-9]{32}\z/D', $choice['character_id']) !== 1) {
                throw new RuntimeException('The active CHIM character identity is unavailable.');
            }

            $result = @pg_query_params($connection,
                "SELECT p.id,p.schema_name,p.storage_type,p.is_active,(n.oid IS NOT NULL) AS schema_available\n"
                . "FROM chim_meta.playthrough_profiles p\n"
                . "LEFT JOIN pg_namespace n ON n.nspname=p.schema_name AND p.storage_type='schema'\n"
                . 'WHERE p.id=$1 LIMIT 2',
                [$activeId]);
            if ($result === false) {
                throw new RuntimeException('The active CHIM profile metadata is unavailable.');
            }
            try {
                if (pg_num_rows($result) !== 1) {
                    throw new RuntimeException('The active CHIM profile metadata is ambiguous.');
                }
                $row = pg_fetch_assoc($result);
            } finally {
                @pg_free_result($result);
            }
            $schema = is_array($row) ? ($row['schema_name'] ?? null) : null;
            if (!is_array($row) || (string)($row['id'] ?? '') !== (string)$activeId
                || !in_array($row['is_active'] ?? null, ['t', true], true)
                || ($row['storage_type'] ?? null) !== 'schema'
                || !in_array($row['schema_available'] ?? null, ['t', true], true)
                || !is_string($schema) || preg_match('/\Achim_profile_[a-z0-9_]{1,50}\z/D', $schema) !== 1) {
                throw new RuntimeException('The active CHIM profile schema is unavailable.');
            }

            $identity = [
                'profileId' => $activeId,
                'schemaName' => $schema,
                'characterId' => $choice['character_id'],
                'scopeKey' => qd_runtime_scope_key_from_home_state($homeState, $schema),
            ];
        }

        if ($ownsTransaction) {
            if (pg_query($connection, 'COMMIT') === false) {
                throw new RuntimeException('The active CHIM profile could not be verified.');
            }
        } else {
            if (pg_query($connection, 'ROLLBACK TO SAVEPOINT ' . $savepoint) === false
                || pg_query($connection, 'RELEASE SAVEPOINT ' . $savepoint) === false) {
                throw new RuntimeException('The caller transaction could not be restored after the profile read.');
            }
            $callerSavepoint = false;
        }
        return $identity;
    } catch (Throwable $error) {
        if ($ownsTransaction && pg_transaction_status($connection) !== PGSQL_TRANSACTION_IDLE) {
            @pg_query($connection, 'ROLLBACK');
        } elseif ($callerSavepoint) {
            if (@pg_query($connection, 'ROLLBACK TO SAVEPOINT ' . $savepoint) === false
                || @pg_query($connection, 'RELEASE SAVEPOINT ' . $savepoint) === false) {
                throw new RuntimeException('The caller transaction could not be restored after the profile read.', 0, $error);
            }
        }
        throw $error;
    }
}

function qd_runtime_module_operations(string $functionName): array
{
    if (!in_array($functionName, ['qd_mp_runtime_operations', 'qd_sas_runtime_operations', 'qd_correspondence_runtime_operations'], true)) {
        throw new InvalidArgumentException('Runtime module is not allowlisted.');
    }
    if (!function_exists($functionName)) {
        return [];
    }
    $operations = $functionName();
    return is_array($operations) ? $operations : [];
}

