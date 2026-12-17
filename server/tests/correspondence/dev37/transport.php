<?php
declare(strict_types=1);

function sf37Expect(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}

function sf37Uuid(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    $hex = bin2hex($bytes);
    return substr($hex, 0, 8) . '-' . substr($hex, 8, 4) . '-' . substr($hex, 12, 4)
        . '-' . substr($hex, 16, 4) . '-' . substr($hex, 20);
}

function sf37Query(mixed $connection, string $sql, array $parameters = []): PgSql\Result
{
    $result = $parameters === [] ? pg_query($connection, $sql) : pg_query_params($connection, $sql, $parameters);
    if (!$result instanceof PgSql\Result) throw new RuntimeException('Fixture SQL failed: ' . pg_last_error($connection));
    return $result;
}

function sf37Rows(mixed $connection, string $sql, array $parameters = []): array
{
    $result = sf37Query($connection, $sql, $parameters);
    return pg_num_fields($result) === 0 ? [] : (pg_fetch_all($result) ?: []);
}

function sf37Scalar(mixed $connection, string $sql, array $parameters = []): string
{
    $result = sf37Query($connection, $sql, $parameters);
    $value = pg_fetch_result($result, 0, 0);
    if (!is_string($value)) throw new RuntimeException('Fixture scalar is missing.');
    return $value;
}

function sf37OwnerState(CorrespondencePgStore $store, string $requestId): array
{
    $found = $store->findRequest('1', $requestId);
    sf37Expect(is_array($found) && is_string($found['document_id'] ?? null), 'Saved owner document was lost.');
    $document = $store->loadDocument($found['document_id']);
    sf37Expect(is_array($document) && ($document['request_id'] ?? null) === $requestId, 'Saved owner document identity changed.');
    $operationId = $document['operation_id'] ?? null;
    $operation = is_string($operationId) ? $store->loadOperation($operationId) : null;
    return [$document, is_array($operation) ? $operation : null];
}

function sf37BookFiles(string $coreRoot): array
{
    $directory = $coreRoot . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'books';
    if (!is_dir($directory)) return [];
    $files = [];
    foreach (new DirectoryIterator($directory) as $entry) {
        if ($entry->isDot() || !$entry->isFile() || $entry->isLink()) continue;
        $files[$entry->getFilename()] = hash_file('sha256', $entry->getPathname());
    }
    ksort($files, SORT_STRING);
    return $files;
}

function sf37OwnerSnapshot(mixed $connection, string $coreRoot): array
{
    $tables = [];
    foreach ([
        'public.eventlog', 'public.books', 'public.responselog',
        'plugins.correspondence_documents', 'plugins.correspondence_operations',
    ] as $table) {
        $tables[$table] = (int)sf37Scalar($connection, 'SELECT count(*) FROM ' . $table);
    }
    $tables['probe'] = (int)sf37Scalar($connection, "SELECT count(*) FROM public.responselog WHERE text LIKE 'ExtCmdCHIMCorrespondenceBridge_Probe@%'");
    $tables['deliver'] = (int)sf37Scalar($connection, "SELECT count(*) FROM public.responselog WHERE text LIKE 'ExtCmdCHIMCorrespondenceBridge_Deliver@%'");
    $tables['reconcile'] = (int)sf37Scalar($connection, "SELECT count(*) FROM public.responselog WHERE text LIKE 'ExtCmdCHIMCorrespondenceBridge_Reconcile@%'");
    $tables['bookFiles'] = sf37BookFiles($coreRoot);
    return $tables;
}

function sf37CommandCount(mixed $connection, string $action): int
{
    return (int)sf37Scalar($connection,
        'SELECT count(*) FROM public.responselog WHERE text LIKE $1',
        ['ExtCmdCHIMCorrespondenceBridge_' . $action . '@%']);
}

function sf37NativeReport(array $operation, string $status): array
{
    $keys = ['protocol_version', 'document_id', 'operation_id', 'receipt_id', 'playthrough_id', 'scope_token', 'nonce'];
    $report = [];
    foreach ($keys as $key) {
        sf37Expect(array_key_exists($key, $operation), 'Owner operation is missing native identity field: ' . $key);
        $report[$key] = $operation[$key];
    }
    $report += [
        'status' => $status,
        'reason' => match ($status) {
            'renderer_ready' => 'renderer_ready',
            'renderer_timeout' => 'renderer_not_ready',
            'delivered' => 'physical_only',
            default => throw new RuntimeException('Unsupported fixture receipt status.'),
        },
        'note_form_id' => $status === 'delivered' ? -90001 : 0,
        'attachments' => [],
    ];
    return $report;
}

function sf37NativeStore(string $coreRoot, string $sentinelPath, int $nativeTs, int $gamets): array
{
    $request = ['inputtext', (string)$nativeTs, (string)$gamets, 'Synthetic native correspondence reply'];
    $GLOBALS['gameRequest'] = $request;
    unset($GLOBALS['chim_interaction_generation']);
    correspondenceBeginRequestIngress($request);
    $connection = correspondenceNativeConnection();
    $store = new CorrespondencePgStore(
        $connection,
        static fn($candidate): ?string => $candidate->observedExecutor(),
        static fn(string $title, string $body): bool => correspondencePrepareCoreNote($coreRoot, $title, $body),
        $sentinelPath,
    );
    $store->ensureSchema();
    correspondenceCaptureRequestIngress($store);
    $store->bindRequestClock($request);
    return [$connection, $store, correspondencePhysicalService($store)];
}

function sf37JournalRecord(string $statePath, string $operation, string $attemptId): ?array
{
    $directory = $statePath . '.journal';
    if (!is_dir($directory)) return null;
    foreach (new DirectoryIterator($directory) as $entry) {
        if ($entry->isDot() || !$entry->isFile() || $entry->isLink() || !str_ends_with($entry->getFilename(), '.json')) continue;
        $record = json_decode((string)file_get_contents($entry->getPathname()), true);
        if (is_array($record) && ($record['operation'] ?? null) === $operation && ($record['operationId'] ?? null) === $attemptId) return $record;
    }
    return null;
}

sf37Expect(PHP_SAPI === 'cli' && PHP_OS_FAMILY === 'Windows', 'Windows CLI offline fixture only.');
sf37Expect(is_string($argv[1] ?? null) && is_file($argv[1]), 'Runner identity file is required.');
$identityPath = realpath($argv[1]);
sf37Expect(is_string($identityPath), 'Runner identity path is invalid.');
$identity = json_decode((string)file_get_contents($identityPath), true, 16, JSON_THROW_ON_ERROR);
sf37Expect(is_array($identity), 'Runner identity JSON is invalid.');
$workRoot = realpath(dirname($identityPath));
$coreRoot = realpath($identity['coreRoot'] ?? '');
$ownerRoot = realpath($identity['ownerRoot'] ?? '');
$departmentRoot = realpath($identity['departmentRoot'] ?? '');
sf37Expect(is_string($workRoot) && is_string($coreRoot) && is_string($ownerRoot) && is_string($departmentRoot), 'Fixture roots are unavailable.');
$artifactRoot = realpath(dirname(__DIR__, 6) . DIRECTORY_SEPARATOR . 'artifacts' . DIRECTORY_SEPARATOR . 'department-sf37-20261205' . DIRECTORY_SEPARATOR . 'transport-proof');
sf37Expect(dirname($workRoot) === $artifactRoot, 'Fixture identity escaped the assigned artifact scope.');
sf37Expect(dirname(dirname($ownerRoot)) === $coreRoot && $ownerRoot === realpath($coreRoot . DIRECTORY_SEPARATOR . 'ext' . DIRECTORY_SEPARATOR . 'correspondence'), 'Owner root is outside the synthetic core.');
sf37Expect($departmentRoot === realpath($coreRoot . DIRECTORY_SEPARATOR . 'ext' . DIRECTORY_SEPARATOR . 'questionable_decisions'), 'Department root is outside the synthetic core.');
sf37Expect(is_string($identity['marker'] ?? null) && preg_match('/\A[a-f0-9]{48}\z/D', $identity['marker']) === 1
    && hash_equals($identity['marker'], trim((string)file_get_contents($workRoot . DIRECTORY_SEPARATOR . 'OWNED-OFFLINE-FIXTURE'))), 'Offline fixture marker mismatch.');
sf37Expect(is_int($identity['port'] ?? null) && $identity['port'] > 1024 && $identity['port'] <= 65535 && $identity['port'] !== 5432
    && preg_match('/\Adql_[a-f0-9]{16}\z/D', $identity['role'] ?? '') === 1
    && preg_match('/\Adql_[a-f0-9]{16}\z/D', $identity['database'] ?? '') === 1,
    'A separately owned, non-default PostgreSQL cluster is required.');
$sourceOnly = ($argv[2] ?? null) === '--source-only';
if (!$sourceOnly) {
    sf37Expect(is_string($identity['systemIdentifier'] ?? null) && preg_match('/\A[0-9]+\z/D', $identity['systemIdentifier']) === 1,
        'The disposable PostgreSQL system identifier is missing.');
}

$apiPath = $departmentRoot . DIRECTORY_SEPARATOR . 'api.php';
sf37Expect(is_file($apiPath) && !is_link($apiPath), 'Candidate Department API entrypoint is missing.');
require_once $apiPath;
require_once __DIR__ . DIRECTORY_SEPARATOR . 'source-contract.php';

if ($sourceOnly) {
    fwrite(STDOUT, "PASS: source-only exact dev.37 admission fixture\n");
    exit(0);
}

sf37Expect(extension_loaded('pgsql') && extension_loaded('mbstring') && extension_loaded('gd') && extension_loaded('zip'), 'Pinned offline PHP extensions are required.');
sf37Expect(function_exists('pg_connect') && str_contains((string)ini_get('disable_functions'), 'pg_connect'), 'Original pg_connect must be disabled in the offline fixture.');
$bindingFile = realpath((new ReflectionFunction('pg_connect'))->getFileName() ?: '');
$expectedBindingFile = realpath(dirname($identityPath, 2) . DIRECTORY_SEPARATOR . 'bind-pg.php');
sf37Expect(is_string($bindingFile) && $bindingFile === $expectedBindingFile
    && ($GLOBALS['DEPARTMENT_FIXTURE_PG_BINDING']['systemIdentifier'] ?? null) === $identity['systemIdentifier'], 'Test-only PostgreSQL binding is not active.');
sf37Expect(!function_exists('curl_init'), 'Network extension must remain absent.');
foreach (getenv() as $name => $_value) {
    sf37Expect(!str_starts_with(strtoupper((string)$name), 'PG'), 'Inherited PostgreSQL environment is forbidden.');
}

$runtimePath = realpath((new ReflectionFunction('qd_department_runtime_dependencies'))->getFileName() ?: '');
sf37Expect($runtimePath === realpath($departmentRoot . DIRECTORY_SEPARATOR . 'runtime.php'), 'Department runtime factory did not load from the staged API.');
$GLOBALS['ENGINE_PATH'] = $coreRoot;
$GLOBALS['PLAYER_NAME'] = 'Dragonborn';
$GLOBALS['gameRequest'] = ['inputtext', '100', '100', 'synthetic offline setup'];
$connection = pg_connect('host=localhost port=5432 dbname=dwemer user=dwemer password=dwemer', PGSQL_CONNECT_FORCE_NEW);
sf37Expect($connection instanceof PgSql\Connection, 'Fixture-only connection shim did not return the owned cluster connection.');
$actualIdentity = sf37Rows($connection, "SELECT current_database() AS db, current_user AS role, host(inet_server_addr()) AS address,
    inet_server_port()::text AS port, current_setting('data_directory') AS directory, system_identifier::text AS id FROM pg_control_system()")[0] ?? null;
sf37Expect(is_array($actualIdentity)
    && $actualIdentity['db'] === $identity['database'] && $actualIdentity['role'] === $identity['role']
    && $actualIdentity['address'] === '127.0.0.1' && $actualIdentity['port'] === (string)$identity['port']
    && $actualIdentity['id'] === $identity['systemIdentifier'] && realpath($actualIdentity['directory']) === realpath($identity['data']),
    'Fixture PHP connection identity mismatch.');
sf37Expect(sf37Scalar($connection, "SELECT count(*) FROM information_schema.tables WHERE table_schema IN ('public','plugins','chim_meta')") === '0', 'Fixture database was not blank before setup.');

$runtimeDirectory = $coreRoot . DIRECTORY_SEPARATOR . 'log' . DIRECTORY_SEPARATOR . 'playthrough_runtime';
$interactionDirectory = $coreRoot . DIRECTORY_SEPARATOR . 'conf' . DIRECTORY_SEPARATOR . 'chim_interaction';
foreach ([$runtimeDirectory, $interactionDirectory, $coreRoot . DIRECTORY_SEPARATOR . 'data'] as $directory) {
    if (!is_dir($directory) && !mkdir($directory, 0777, true) && !is_dir($directory)) throw new RuntimeException('Could not create synthetic CHIM directory.');
}
$generation = bin2hex(random_bytes(16));
file_put_contents($runtimeDirectory . DIRECTORY_SEPARATOR . 'generation', $generation . "\n", LOCK_EX);
file_put_contents($interactionDirectory . DIRECTORY_SEPARATOR . 'state.json', json_encode(['enabled' => true, 'generation' => 7], JSON_THROW_ON_ERROR) . "\n", LOCK_EX);
if (!is_file($runtimeDirectory . DIRECTORY_SEPARATOR . 'work.lock')) file_put_contents($runtimeDirectory . DIRECTORY_SEPARATOR . 'work.lock', '', LOCK_EX);

sf37Query($connection, <<<'SQL'
CREATE SCHEMA chim_meta;
CREATE TABLE chim_meta.settings(key text PRIMARY KEY, value text NOT NULL);
CREATE TABLE chim_meta.playthrough_profiles(
    id bigint PRIMARY KEY, name text NOT NULL, schema_name text NOT NULL, is_active boolean NOT NULL,
    storage_type text NOT NULL, retention_kind text NOT NULL DEFAULT 'manual', retention_pinned boolean NOT NULL DEFAULT false,
    player_name text NOT NULL DEFAULT 'Dragonborn', last_gamets bigint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(), size_bytes bigint NOT NULL DEFAULT 0, player_faction_members text NOT NULL DEFAULT '[]'
);
CREATE SCHEMA chim_profile_offline;
COMMENT ON SCHEMA chim_profile_offline IS '{"player_identity":{"version":1,"character_id":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","player_name":"Dragonborn","player_level":1,"player_faction_members":[]}}';
INSERT INTO chim_meta.playthrough_profiles(id,name,schema_name,is_active,storage_type) VALUES(1,'Department offline fixture','chim_profile_offline',true,'schema');
INSERT INTO chim_meta.settings(key,value) VALUES('PLAYTHROUGH_HOME_REVISION','"offline"'),('PLAYTHROUGH_AUTO_SWITCH','false');
CREATE TABLE public.eventlog(
    rowid bigserial PRIMARY KEY, ts bigint NOT NULL, gamets numeric NOT NULL, type text NOT NULL, data text NOT NULL,
    sess text NOT NULL DEFAULT '', localts bigint NOT NULL DEFAULT 0, people text NOT NULL DEFAULT '', location text NOT NULL DEFAULT '', party text NOT NULL DEFAULT '',
    delivery_state text, utterance_id text
);
CREATE TABLE public.core_npc_master(
    id bigint PRIMARY KEY, npc_name text NOT NULL, refid text NOT NULL, profile_id bigint NOT NULL,
    lock_profile integer NOT NULL DEFAULT 0, extended_data jsonb NOT NULL DEFAULT '{}', plugin_extended_data jsonb NOT NULL DEFAULT '{}',
    personality text, metadata jsonb NOT NULL DEFAULT '{}', gamets_last_updated numeric NOT NULL DEFAULT 0
);
CREATE TABLE public.core_npc_master_history(
    history_id bigserial PRIMARY KEY, npc_id bigint, npc_name text, refid text, profile_id bigint, lock_profile integer,
    extended_data jsonb, plugin_extended_data jsonb, gamets_last_updated numeric, created timestamp
);
CREATE TABLE public.core_player(id text PRIMARY KEY, value text NOT NULL);
CREATE TABLE public.game_plugins(plugin_name text NOT NULL, formid_prefix text NOT NULL);
CREATE TABLE public.books(ts bigint, gamets numeric, content text, sess text, localts bigint, title text);
CREATE TABLE public.responselog(localts bigint, sent integer, actor text, text text, action text, tag text, interaction_generation bigint);
INSERT INTO public.eventlog(ts,gamets,type,data,sess,localts,people,location,party)
VALUES(100,100,'inputtext','synthetic offline fixture','',100,'','','');
INSERT INTO public.core_player(id,value) VALUES('player_name','Dragonborn'),('playthrough_id','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'),('inventory','[]'),('equipment','{}');
INSERT INTO public.core_npc_master(id,npc_name,refid,profile_id) VALUES
    (900001,'Camilla','00013488',1),(900004,'Lydia','000A2C94',1);
INSERT INTO public.game_plugins(plugin_name,formid_prefix) VALUES('Skyrim.esm','00');
SQL);

$ownerBootstrap = $ownerRoot . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'bootstrap.php';
sf37Expect(is_file($ownerBootstrap), 'Exact dev.37 owner bootstrap is missing.');
require_once $ownerBootstrap;
sf37Expect(class_exists('CorrespondencePgStore') && function_exists('correspondenceUuid') && function_exists('correspondencePhysicalService'), 'Exact owner runtime did not load.');
$sentinelPath = $runtimeDirectory . DIRECTORY_SEPARATOR . 'correspondence.restore.json';
$seedStore = new CorrespondencePgStore(
    $connection,
    static fn($candidate): ?string => $candidate->observedExecutor(),
    static fn(string $title, string $body): bool => correspondencePrepareCoreNote($coreRoot, $title, $body),
    $sentinelPath,
);
$epoch = correspondenceUuid();
sf37Expect(CorrespondencePgStore::writeRestoreSentinelFile($sentinelPath, 'pending', $epoch), 'Could not create synthetic owner restore marker.');
$seedStore->ensureSchema();
$seedStore->completeRestoreEpoch($epoch);
[$schedulerConnection, $schedulerStore, $schedulerService] = sf37NativeStore($coreRoot, $sentinelPath, 50000, 20000000);
(new CorrespondenceAutonomyPg($schedulerStore, $schedulerService))->ensureSchema();
(new CorrespondenceCompanionPg($schedulerStore, $schedulerService))->ensureSchema();
pg_close($connection);
$connection = $schedulerConnection;
$seedStore = $schedulerStore;
sf37Expect(qd_correspondence_runtime_ready(), 'Pinned exact dev.37 source did not pass the real Department readiness check.');

$webRoot = $workRoot . DIRECTORY_SEPARATOR . 'web';
if (!is_dir($webRoot) && !mkdir($webRoot, 0700, true) && !is_dir($webRoot)) throw new RuntimeException('Could not create synthetic web root.');
$pairingPath = $workRoot . DIRECTORY_SEPARATOR . 'pairing.json';
$statePath = $workRoot . DIRECTORY_SEPARATOR . 'state.json';
$pair = qd_pair_issue($pairingPath, $webRoot, ['compose', 'inspector', 'author_detail']);
$authorization = 'Bearer ' . $pair['token'];
$settings = [
    'pairingPath' => $pairingPath,
    'statePath' => $statePath,
    'webRoot' => $webRoot,
    'privateRoot' => null,
    'coreRoot' => $coreRoot,
    'chimRoot' => $coreRoot,
];
$dependencies = qd_department_runtime_dependencies();
sf37Expect(is_callable($dependencies['withProfileLease'] ?? null)
    && is_callable($dependencies['operations']['correspondence.compose'] ?? null)
    && is_callable($dependencies['operations']['correspondence.resume'] ?? null)
    && is_callable($dependencies['operations']['correspondence.receipt.check'] ?? null), 'Real Department correspondence operations are not wired.');
$beginCommitCalls = 0;
$realResume = $dependencies['operations']['correspondence.resume'];
$dependencies['operations']['correspondence.resume'] = static function (stdClass $payload, array $context) use ($realResume, &$beginCommitCalls): mixed {
    $realBeginCommit = $context['beginCommit'] ?? null;
    if (!is_callable($realBeginCommit)) throw new RuntimeException('The actual Department resume context omitted beginCommit.');
    $context['beginCommit'] = static function () use ($realBeginCommit, &$beginCommitCalls): void {
        $beginCommitCalls++;
        $realBeginCommit();
    };
    return $realResume($payload, $context);
};
$preflightAuth = qd_authenticate($pairingPath, $webRoot, $authorization, null, $coreRoot);
sf37Expect(is_array($preflightAuth) && ($preflightAuth['pairId'] ?? null) === $pair['pairId'], 'Synthetic pair did not authenticate before API dispatch.');
try {
    $preflightScope = qd_authoritative_scope($dependencies, $pair['pairId']);
    $preflightReadiness = qd_runtime_readiness($dependencies, false);
    qd_perspective_projection($dependencies, $preflightScope, $preflightReadiness);
    qd_server_state_transaction($settings, static fn(array &$state): bool => true);
} catch (Throwable $error) {
    throw new RuntimeException('Bootstrap preflight failed at ' . get_class($error) . ': ' . $error->getMessage(), 0, $error);
}

$viewToken = sf37Uuid();
$nativeGeneration = '7';
$serverContext = null;
$call = static function (string $operation, object $payload) use (&$serverContext, $authorization, $settings, $dependencies, $viewToken, $nativeGeneration): object {
    $GLOBALS['gameRequest'] = [];
    unset($GLOBALS['chim_interaction_generation']);
    correspondenceBeginRequestIngress([]);
    $request = (object)[
        'version' => 1,
        'requestId' => sf37Uuid(),
        'operation' => $operation,
        'context' => (object)[
            'viewToken' => $viewToken,
            'nativeGeneration' => $nativeGeneration,
            'serverContext' => $serverContext,
        ],
        'payload' => $payload,
    ];
    $response = qd_api_handle(
        'POST',
        'application/json',
        json_encode($request, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
        $authorization,
        $settings,
        $dependencies,
    );
    $decoded = json_decode($response['body'], false, 64, JSON_THROW_ON_ERROR);
    if ($response['status'] !== 200 || !is_object($decoded) || ($decoded->ok ?? null) !== true || !is_object($decoded->data ?? null)) {
        throw new RuntimeException('Department API ' . $operation . ' failed: ' . $response['body']);
    }
    if ($operation === 'bootstrap') {
        sf37Expect(($decoded->data->authenticated ?? null) === true && is_string($decoded->data->serverContext ?? null), 'Department bootstrap did not issue authenticated context.');
        $serverContext = $decoded->data->serverContext;
    }
    return $decoded->data;
};

$bootstrap = $call('bootstrap', new stdClass());
sf37Expect(($bootstrap->capabilities->correspondence ?? null) === true && ($bootstrap->access->compose ?? null) === true, 'Department did not admit the real correspondence capability.');

$requestId = sf37Uuid();
$composePayload = static fn(string $id, string $body): stdClass => (object)[
    'operationId' => $id,
    'writerActorKey' => 'player',
    'recipientActorKey' => 'npc:900001',
    'body' => $body,
    'inventoryRevision' => 'offline-inventory-revision',
    'attachments' => [],
    'goldAmount' => 0,
];
$composed = $call('correspondence.compose', $composePayload($requestId, 'A private offline letter, pending its native preparation.'));
sf37Expect(($composed->operationId ?? null) === $requestId && ($composed->state ?? null) === 'queued'
    && ($composed->queuedReason ?? null) === 'executor_unavailable', 'Compose without a fresh executor must keep the saved letter queued.');
[$document, $operation] = sf37OwnerState($seedStore, $requestId);
sf37Expect(($document['operation_id'] ?? null) === null && $operation === null, 'Pre-render refusal must preserve the saved document without creating an operation.');
sf37Expect(sf37CommandCount($connection, 'Probe') === 0 && sf37CommandCount($connection, 'Deliver') === 0
    && sf37Scalar($connection, 'SELECT count(*) FROM public.books') === '0', 'Pre-render refusal wrote a note or native command.');

$resumeAttempt = sf37Uuid();
$beginCommitCalls = 0;
$resumedOffline = $call('correspondence.resume', (object)['operationId' => $requestId, 'attemptId' => $resumeAttempt]);
sf37Expect(($resumedOffline->operationId ?? null) === $requestId && ($resumedOffline->state ?? null) === 'queued'
    && ($resumedOffline->queuedReason ?? null) === 'executor_unavailable', 'Resume without an executor must retain the saved queue.');
$resumeJournal = sf37JournalRecord($statePath, 'correspondence.resume', $resumeAttempt);
sf37Expect($beginCommitCalls === 0 && is_array($resumeJournal) && ($resumeJournal['state'] ?? null) === 'completed',
    'Pre-render unavailable resume crossed beginCommit or failed to complete its journal record.');
sf37Expect(sf37CommandCount($connection, 'Probe') === 0 && sf37CommandCount($connection, 'Deliver') === 0
    && sf37Rows($connection, 'SELECT 1 FROM public.books') === [], 'Unavailable resume must not render, add a book, or queue Probe/Deliver.');

$beforeStatus = sf37OwnerSnapshot($connection, $coreRoot);
$savedStatus = $call('correspondence.reconcile', (object)['operationId' => $requestId]);
$afterStatus = sf37OwnerSnapshot($connection, $coreRoot);
sf37Expect(($savedStatus->operationId ?? null) === $requestId && ($savedStatus->state ?? null) === 'queued'
    && $beforeStatus === $afterStatus, 'Saved status read must report the retained letter without owner-side writes.');

$earlyCheck = $call('correspondence.receipt.check', (object)['operationId' => $requestId, 'attemptId' => sf37Uuid()]);
sf37Expect(($earlyCheck->operationId ?? null) === $requestId && ($earlyCheck->queued ?? null) === false
    && is_string($earlyCheck->reason ?? null) && sf37CommandCount($connection, 'Reconcile') === 0,
    'Receipt check must refuse a saved letter before a delivered operation exists.');

$presence = base64_encode(correspondenceJson([
    'source' => 'plugin_player_routing_v2',
    'present_actors' => [[
        'form_id' => hexdec('000A2C94'), 'name' => 'Lydia', 'distance' => 10,
        'managed' => true, 'creature' => false,
    ]],
]));
[$presenceConnection, $presenceStore] = sf37NativeStore($coreRoot, $sentinelPath, 100000, 25000000);
$presenceStore->observeManaged($presence);
pg_close($presenceConnection);
$beginCommitCalls = 0;
$resumeWithExecutor = $call('correspondence.resume', (object)['operationId' => $requestId, 'attemptId' => sf37Uuid()]);
sf37Expect(($resumeWithExecutor->operationId ?? null) === $requestId && ($resumeWithExecutor->state ?? null) === 'dispatched', 'Fresh executor resume must enter the owner preparation phase.');
sf37Expect($beginCommitCalls === 1, 'Fresh executor resume must enter Department beginCommit exactly once.');
[$document, $operation] = sf37OwnerState($seedStore, $requestId);
sf37Expect(is_array($operation) && is_array($operation['dispatch_anchor'] ?? null)
    && is_array($operation['renderer_gate'] ?? null) && !array_key_exists('renderer_delivery_queued', $operation)
    && !is_array($operation['receipt'] ?? null), 'Department resume must save a real Probe phase without claiming delivery.');
sf37Expect(sf37CommandCount($connection, 'Probe') === 1 && sf37CommandCount($connection, 'Deliver') === 0
    && sf37BookFiles($coreRoot) !== [] && (int)sf37Scalar($connection, 'SELECT count(*) FROM public.books') === 1,
    'Fresh executor resume must render and queue exactly one Probe before Deliver.');

$pendingCheck = $call('correspondence.receipt.check', (object)['operationId' => $requestId, 'attemptId' => sf37Uuid()]);
sf37Expect(($pendingCheck->queued ?? null) === false && sf37CommandCount($connection, 'Reconcile') === 0,
    'Receipt check must not queue Reconcile while renderer preparation is pending.');

$nativeRuntime = sf37NativeStore($coreRoot, $sentinelPath, 150000, 25000001);
[, , $service] = $nativeRuntime;
$readyReport = sf37NativeReport($operation, 'renderer_ready');
$readyResult = $service->receive($readyReport);
sf37Expect(($readyResult['state'] ?? null) === 'dispatched', 'Exact owner did not accept fresh renderer readiness.');
$service->receive($readyReport);
[$document, $operation] = sf37OwnerState($seedStore, $requestId);
sf37Expect(is_array($operation) && ($operation['renderer_delivery_queued'] ?? null) === true
    && !is_array($operation['receipt'] ?? null) && sf37CommandCount($connection, 'Probe') === 1
    && sf37CommandCount($connection, 'Deliver') === 1,
    'Fresh readiness must cross the one-way owner gate and queue one Deliver only.');

$reconcileAttempt = sf37Uuid();
$afterDeliverCheck = $call('correspondence.receipt.check', (object)['operationId' => $requestId, 'attemptId' => $reconcileAttempt]);
sf37Expect(($afterDeliverCheck->operationId ?? null) === $requestId && ($afterDeliverCheck->queued ?? null) === true
    && property_exists($afterDeliverCheck, 'reason') && $afterDeliverCheck->reason === null && sf37CommandCount($connection, 'Reconcile') === 1
    && sf37CommandCount($connection, 'Deliver') === 1,
    'Strict Department receipt validation must accept renderer-gated evidence and queue only Reconcile after Deliver.');

$terminalRuntime = sf37NativeStore($coreRoot, $sentinelPath, 200000, 25000002);
[, , $terminalService] = $terminalRuntime;
$terminal = $terminalService->receive(sf37NativeReport($operation, 'delivered'));
sf37Expect(($terminal['state'] ?? null) === 'delivered', 'Exact owner did not accept the anchored terminal native receipt.');
[$document, $operation] = sf37OwnerState($seedStore, $requestId);
sf37Expect(is_array($operation) && is_array($operation['receipt_anchor'] ?? null)
    && ($operation['receipt']['status'] ?? null) === 'delivered'
    && sf37CommandCount($connection, 'Deliver') === 1 && sf37CommandCount($connection, 'Reconcile') === 1,
    'Terminal receipt must be anchored after exactly one Deliver and one Reconcile.');

$mailbox = $call('correspondence.mailbox.read', (object)['recipientActorKey' => 'npc:900001']);
$letterId = $document['document_id'];
$letter = null;
foreach (($mailbox->letters ?? []) as $candidate) {
    if (is_object($candidate) && ($candidate->letterId ?? null) === $letterId) $letter = $candidate;
}
sf37Expect(is_object($letter) && ($letter->deliveryConfirmed ?? null) === true, 'Mailbox did not expose the confirmed native receipt.');
$detail = $call('correspondence.detail.read', (object)['recipientActorKey' => 'npc:900001', 'letterId' => $letterId]);
sf37Expect(($detail->letterId ?? null) === $letterId && ($detail->deliveryConfirmed ?? null) === true
    && ($detail->body ?? null) === 'A private offline letter, pending its native preparation.', 'Letter detail did not reconcile the native terminal receipt.');

$failedRequestId = sf37Uuid();
$failedCompose = $call('correspondence.compose', $composePayload($failedRequestId, 'Synthetic prep timeout for receipt-anchor refusal.'));
sf37Expect(($failedCompose->state ?? null) === 'dispatched', 'Second controlled operation did not enter Probe.');
[$failedDocument, $failedOperation] = sf37OwnerState($seedStore, $failedRequestId);
sf37Expect(is_array($failedOperation) && is_array($failedOperation['renderer_gate'] ?? null), 'Second operation lacks the exact owner renderer gate.');
$timeoutRuntime = sf37NativeStore($coreRoot, $sentinelPath, 250000, 25000003);
[, , $timeoutService] = $timeoutRuntime;
$timeoutResult = $timeoutService->receive(sf37NativeReport($failedOperation, 'renderer_timeout'));
sf37Expect(($timeoutResult['state'] ?? null) === 'failed', 'Exact owner did not record the prep-only timeout.');
$failedOperationId = $failedOperation['operation_id'];
sf37Query($connection, "UPDATE plugins.correspondence_operations SET payload=payload-'receipt_anchor' WHERE operation_id=$1", [$failedOperationId]);
$anchorless = $seedStore->loadOperation($failedOperationId);
sf37Expect(is_array($anchorless) && ($anchorless['receipt']['status'] ?? null) === 'failed'
    && !array_key_exists('receipt_anchor', $anchorless), 'Anchorless prep-failure fixture state was not prepared.');
$reconcileBeforeFailedCheck = sf37CommandCount($connection, 'Reconcile');
$failedCheck = $call('correspondence.receipt.check', (object)['operationId' => $failedRequestId, 'attemptId' => sf37Uuid()]);
sf37Expect(($failedCheck->queued ?? null) === false && sf37CommandCount($connection, 'Reconcile') === $reconcileBeforeFailedCheck,
    'Prep-only failure without its receipt anchor must not queue Reconcile.');

fwrite(STDOUT, "PASS: actual Department API compose, saved resume, read-only status, receipt gate, exact dev.37 Probe/Deliver/Reconcile, terminal receipt, mailbox/detail, and anchorless prep refusal\n");
