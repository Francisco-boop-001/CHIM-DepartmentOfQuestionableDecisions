<?php

/**
 * The Department page on Server Plugins, at /ui/plugin/questionable-decisions/web/.
 *
 * chim runs this file with $web (PluginWebRequest) and puts what it prints inside its page shell. The tabs are
 * assets/department.js, which the in-game page uses too. In the browser each tab may also call its sibling's own
 * routes under /api/v1/plugin/<id>/ and read the plugin list, GET /api/v1/plugins?fields=summary. Every address is a
 * path, so the page works from any machine that reaches the server.
 */
declare(strict_types=1);

use Chim\Managers\PluginManager\Api\PluginWebRequest;

/** @var PluginWebRequest $web */

$h = static fn (string $text): string => htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
$json = static fn (string $text): string => json_encode($text, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
// /chim/api/v1/plugin/questionable-decisions/ → /chim/api/v1/plugin/ and /chim/api/v1/
$pluginBase = substr($web->apiBase, 0, -strlen($web->pluginId . '/'));
$apiRoot = substr($pluginBase, 0, -strlen('plugin/'));
?>
<style>
    .qd { max-width: 60rem; }
    .qd-tabs { display: flex; flex-wrap: wrap; gap: 0.25rem; margin: 0 0 0.75rem; }
    .qd-tab[aria-selected="true"] { font-weight: 700; text-decoration: underline; }
    .qd-head { display: flex; gap: 0.75rem; align-items: center; justify-content: space-between; }
    .qd-status:empty { display: none; }
    .qd-row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin: 0.5rem 0; }
    .qd-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 0.5rem 1rem; margin: 0.75rem 0; }
    .qd-field { display: flex; flex-direction: column; gap: 0.2rem; }
    .qd-search { flex: 1 1 12rem; min-width: 0; }
    .qd-pick { flex: 1 1 14rem; min-width: 0; }
    .qd-table { width: 100%; border-collapse: collapse; margin: 0.5rem 0; }
    .qd-table th, .qd-table td { text-align: left; padding: 0.3rem 0.5rem; border-bottom: 1px solid rgba(128, 128, 128, 0.3); }
    .qd-letter { margin: 0.75rem 0; }
    .qd-letter__body { white-space: pre-wrap; }
    .qd-note--muted { opacity: 0.8; }
    .qd-note--warn, .qd-message { color: #c8892a; }
    .qd-message:empty, .qd-note:empty { display: none; }
    @media (max-width: 36rem) { .qd-head { flex-direction: column; align-items: stretch; } }
</style>
<section class="qd" id="qd-root"></section>
<script src="<?= $h($web->assetsBase) ?>department.js"></script>
<script>
    (function () {
        'use strict';
        var pluginBase = <?= $json($pluginBase) ?>;
        var apiRoot = <?= $json($apiRoot) ?>;
        var uiBase = <?= $json($web->uiBase) ?>;
        var self = <?= $json($web->pluginId) ?>;
        // Calls a plugin route and resolves with {status, body}; status 0 when no answer came.
        function call(pluginId, method, path, options) {
            var extra = options || {};
            var query = extra.query ? '?' + Object.keys(extra.query).map(function (key) {
                return encodeURIComponent(key) + '=' + encodeURIComponent(extra.query[key]);
            }).join('&') : '';
            return fetch(pluginBase + pluginId + '/' + path + query, {
                method: method,
                headers: {'Content-Type': 'application/json', Accept: 'application/json'},
                body: extra.body === undefined ? undefined : JSON.stringify(extra.body)
            }).then(function (response) {
                return response.json().then(function (json) { return {status: response.status, body: json}; },
                    function () { return {status: response.status, body: null}; });
            }, function () { return {status: 0, body: null}; });
        }
        window.DepartmentTabs.mount(document.getElementById('qd-root'), {
            inGame: false,
            own: function (method, path, query) { return call(self, method, path, {query: query || null}); },
            sibling: call,
            plugins: function () {
                return fetch(apiRoot + 'plugins?fields=summary', {headers: {Accept: 'application/json'}}).then(function (response) {
                    return response.ok ? response.json() : null;
                }).then(function (body) {
                    if (!body || !Array.isArray(body.plugins)) { return null; }
                    var byId = {};
                    body.plugins.forEach(function (entry) { byId[entry.id] = entry; });
                    return byId;
                }, function () { return null; });
            },
            pageUrl: function (entry) { return entry.page && entry.page.path ? uiBase + '/' + entry.page.path : null; },
            back: function () {}
        });
    }());
</script>
