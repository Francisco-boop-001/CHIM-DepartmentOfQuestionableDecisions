<?php

/**
 * The Department of Questionable Decisions for CHIM: the server half.
 *
 * The Department owns no data. Its two pages (web/index.php and ingame/index.html) draw one tab per sibling plugin
 * through assets/department.js. The in-game page can call only this plugin's routes, so the routes below read the
 * siblings through their public services: Mind Poisoning's "opinions" and Sealed Fates' "written_evidence". Each
 * sibling is optional ("suggests"); a missing or switched-off one answers available: false.
 */
declare(strict_types=1);

namespace QuestionableDecisions;

use Chim\Managers\PluginManager\Api\Payload\ApiResponse;
use Chim\Managers\PluginManager\Api\PluginContext;
use Chim\Managers\PluginManager\Api\PluginInterface;
use Chim\Managers\PluginManager\Api\PluginRegistrar;
use Chim\Managers\PluginManager\Api\PluginRoute;
use Throwable;

final class QuestionableDecisionsPlugin implements PluginInterface
{
    public const PRIVATE_CONVERSATION = 'chim-private-conversation';
    public const MIND_POISONING = 'mind-poisoning';
    public const SWORN_AND_SCORNED = 'sworn-and-scorned';
    public const SEALED_FATES = 'chim-sealed-fates';

    private const NPC_LIST = 40;
    private const LETTERS = 20;

    /**
     * Attaches the routes. register() must not read the database.
     */
    public function register(PluginRegistrar $registrar): void
    {
        $context = $registrar->context();

        $registrar->route('GET', 'overview', static fn (PluginRoute $route): ApiResponse => new ApiResponse(200, self::overview($context)));
        $registrar->route('GET', 'npcs', static fn (PluginRoute $route): ApiResponse => new ApiResponse(200, self::npcs($context, (string) ($route->query['q'] ?? ''))));
        $registrar->route('GET', 'opinions/{characterId}', static fn (PluginRoute $route): ApiResponse => new ApiResponse(200,
            self::opinions($context, (int) $route->parameters['characterId'])));
        $registrar->route('GET', 'letters/{characterId}', static fn (PluginRoute $route): ApiResponse => new ApiResponse(200,
            self::letters($context, (int) $route->parameters['characterId'])));
    }

    /**
     * The active playthrough and which siblings this server half can reach. Private Conversation and Sworn & Scorned
     * offer no service, so the server cannot tell whether they are on: reachable is null for them.
     *
     * @return array<string, mixed>
     */
    private static function overview(PluginContext $context): array
    {
        return [
            'playthrough_id' => $context->core()->playthrough()['id'] ?? null,
            'siblings' => [
                self::PRIVATE_CONVERSATION => ['reachable' => null],
                self::MIND_POISONING => ['reachable' => self::opinionsService($context) !== null],
                self::SWORN_AND_SCORNED => ['reachable' => null],
                self::SEALED_FATES => ['reachable' => self::evidenceService($context) !== null],
            ],
        ];
    }

    /**
     * NPCs to pick from: with no search, the party and the NPCs the game last saw around the player; with a search,
     * the registered NPCs whose name holds it.
     *
     * @return array{npcs: list<array{id: int, name: string, source: string}>}
     */
    private static function npcs(PluginContext $context, string $query): array
    {
        $core = $context->core();
        $query = mb_substr(trim($query), 0, 64, 'UTF-8');
        $found = [];
        if ($query !== '') {
            foreach ($core->npcs()->list($query, self::NPC_LIST) as $npc) {
                $found[$npc['characterId']] = ['id' => $npc['characterId'], 'name' => $npc['name'], 'source' => 'search'];
            }
        } elseif ($core->playthrough() !== null) {
            foreach ($core->party() as $member) {
                if (is_string($member['name']) && $member['name'] !== '') {
                    $found[$member['characterId']] = ['id' => $member['characterId'], 'name' => $member['name'], 'source' => 'party'];
                }
            }
            foreach ($core->world()->nearbyActors()['actors'] ?? [] as $actor) {
                if (!isset($found[$actor['characterId']]) && is_string($actor['name']) && $actor['name'] !== '') {
                    $found[$actor['characterId']] = ['id' => $actor['characterId'], 'name' => $actor['name'], 'source' => 'nearby'];
                }
            }
        }

        return ['npcs' => array_values($found)];
    }

    /**
     * An NPC's opinions from Mind Poisoning's "opinions" service, strongest first.
     *
     * @return array<string, mixed>
     */
    private static function opinions(PluginContext $context, int $characterId): array
    {
        $service = self::opinionsService($context);
        if ($service === null) {
            return ['available' => false];
        }
        $npc = $characterId > 0 ? $context->core()->npcs()->get($characterId) : null;
        if ($npc === null) {
            return ['available' => true, 'npc' => null, 'opinions' => []];
        }
        try {
            $held = $service->opinionsOf($characterId);
        } catch (Throwable) {
            return ['available' => true, 'npc' => ['id' => $characterId, 'name' => $npc['name']], 'opinions' => [], 'error' => 'read_failed'];
        }
        $rows = [];
        foreach (is_array($held) ? $held : [] as $subject => $opinion) {
            if (!is_array($opinion)) {
                continue;
            }
            $rows[] = [
                'subject' => (string) $subject,
                'name' => (string) ($opinion['name'] ?? $subject),
                'affinity' => (int) ($opinion['affinity'] ?? 0),
                'type' => (string) ($opinion['type'] ?? 'neutral'),
            ];
        }
        usort($rows, static fn (array $a, array $b): int => abs($b['affinity']) <=> abs($a['affinity']));

        return ['available' => true, 'npc' => ['id' => $characterId, 'name' => $npc['name']], 'opinions' => $rows];
    }

    /**
     * The letters an NPC has read, from Sealed Fates' "written_evidence" service, newest first. Only what the
     * recipient saw: the signature, the text and the attachments, never the private author or payer.
     *
     * @return array<string, mixed>
     */
    private static function letters(PluginContext $context, int $characterId): array
    {
        $service = self::evidenceService($context);
        if ($service === null) {
            return ['available' => false];
        }
        $npc = $characterId > 0 ? $context->core()->npcs()->get($characterId) : null;
        if ($npc === null) {
            return ['available' => true, 'npc' => null, 'letters' => []];
        }
        try {
            $documents = $service->forRecipient($characterId, self::LETTERS);
        } catch (Throwable) {
            return ['available' => true, 'npc' => ['id' => $characterId, 'name' => $npc['name']], 'letters' => [], 'error' => 'read_failed'];
        }
        $letters = [];
        foreach (is_array($documents) ? $documents : [] as $document) {
            if (!is_array($document) || !is_string($document['document_id'] ?? null)) {
                continue;
            }
            $letters[] = [
                'document_id' => $document['document_id'],
                'signed_by' => (string) ($document['claimed_sender']['name'] ?? ''),
                'channel' => (string) ($document['channel'] ?? ''),
                'body' => (string) ($document['body'] ?? ''),
                'attachments' => array_values(array_filter((array) ($document['attachments'] ?? []), 'is_array')),
                'gift' => ($document['gift'] ?? false) === true,
                'exposed_gamets' => is_int($document['exposed_gamets'] ?? null) ? $document['exposed_gamets'] : null,
            ];
        }

        return ['available' => true, 'npc' => ['id' => $characterId, 'name' => $npc['name']], 'letters' => $letters];
    }

    /**
     * Mind Poisoning's read-only "opinions" service at version 1, or null when it is missing, off or another version.
     */
    private static function opinionsService(PluginContext $context): ?object
    {
        try {
            $service = $context->service(self::MIND_POISONING, 'opinions');
            return is_object($service) && method_exists($service, 'version') && $service->version() === 1
                && method_exists($service, 'opinionsOf') ? $service : null;
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Sealed Fates' "written_evidence" service at contract version 1, or null when it is missing, off or another version.
     */
    private static function evidenceService(PluginContext $context): ?object
    {
        try {
            $service = $context->service(self::SEALED_FATES, 'written_evidence');
            if (!is_object($service) || !method_exists($service, 'capability') || !method_exists($service, 'forRecipient')) {
                return null;
            }
            $capability = $service->capability();
            return is_array($capability) && ($capability['version'] ?? null) === 1 ? $service : null;
        } catch (Throwable) {
            return null;
        }
    }
}
