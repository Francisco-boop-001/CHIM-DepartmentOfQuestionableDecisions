<?php
declare(strict_types=1);

function sf37SourceExpect(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}

$argument = is_string($argv[1] ?? null) ? realpath($argv[1]) : false;
if (!is_string($argument)) throw new RuntimeException('Fixture identity JSON or owner root is required.');
if (is_file($argument)) {
    $identity = json_decode((string)file_get_contents($argument), true, 16, JSON_THROW_ON_ERROR);
    $departmentRoot = is_string($identity['departmentRoot'] ?? null) ? realpath($identity['departmentRoot']) : false;
    $ownerRoot = is_string($identity['ownerRoot'] ?? null) ? realpath($identity['ownerRoot']) : false;
} else {
    $departmentRoot = realpath(dirname(__DIR__, 4));
    $ownerRoot = is_dir($argument) ? $argument : false;
}
if (!is_string($departmentRoot)) throw new RuntimeException('Department candidate root is missing.');
$serverRoot = is_file($departmentRoot . DIRECTORY_SEPARATOR . 'server' . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'protocol.php')
    ? $departmentRoot . DIRECTORY_SEPARATOR . 'server'
    : $departmentRoot;
require_once $serverRoot . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'protocol.php';
require_once $serverRoot . DIRECTORY_SEPARATOR . 'adapters' . DIRECTORY_SEPARATOR . 'correspondence.php';

sf37SourceExpect(is_string($ownerRoot) && is_dir($ownerRoot), 'Exact extracted dev.37 owner root is required.');
$sourceIdentity = qd_correspondence_current_source_identity($ownerRoot);
sf37SourceExpect(is_array($sourceIdentity) && ($sourceIdentity['version'] ?? null) === '0.1.0-dev.37',
    'The exact extracted dev.37 source closure is not admitted by the Department pins.');

foreach ([
    'restore fence' => 'qd_correspondence_version_uses_restore_fence',
    'signed unknown state' => 'qd_correspondence_version_supports_signed_unknown',
    'operator close' => 'qd_correspondence_version_supports_operator_close',
    'companion scheduler ownership' => 'qd_correspondence_version_supports_companion_scheduler',
    'saved resume' => 'qd_correspondence_version_supports_pending_resume',
    'receipt check' => 'qd_correspondence_version_supports_receipt_check',
] as $capability => $function) {
    sf37SourceExpect($function('0.1.0-dev.37'), 'dev.37 lost the existing ' . $capability . ' path.');
}

foreach (['0.1.0-dev.30', '0.1.0-dev.31', '0.1.0-dev.32', '0.1.0-dev.33', '0.1.0-dev.34'] as $version) {
    sf37SourceExpect(qd_correspondence_version_supports_pending_resume($version),
        'A previously supported saved-resume owner version was dropped: ' . $version);
}
foreach (['0.1.0-dev.31', '0.1.0-dev.32', '0.1.0-dev.33', '0.1.0-dev.34'] as $version) {
    sf37SourceExpect(qd_correspondence_version_supports_receipt_check($version),
        'A previously supported receipt-check owner version was dropped: ' . $version);
}

fwrite(STDOUT, "PASS: exact dev.37 source pins and prior resume/receipt gates\n");
