/*
 * The Department's tabs, shared by the Server Plugins page (web/index.php) and the in-game Plugins window
 * (ingame/index.html). Each page passes an env:
 *   inGame                         true in the in-game window
 *   own(method, path, query)       calls one of this plugin's routes; resolves with {status, body}, status 0 when no answer
 *   sibling(id, method, path, opts) calls another plugin's route the same way, or null when the page cannot (in game the
 *                                  bridge reaches only this plugin's routes)
 *   plugins()                      resolves with {<id>: summary entry} of GET /api/v1/plugins?fields=summary, or null
 *   pageUrl(entry)                 the browser address of a sibling's page, or null
 *   back()                         returns to the in-game plugin list
 * Reading a tab never starts dialogue, a judgment or a delivery.
 */
(function () {
    'use strict';

    var HOME = 'https://github.com/Francisco-boop-001/';
    var TABS = [
        {key: 'pcv', id: 'chim-private-conversation', name: 'Private Conversation', home: HOME + 'CHIM-PrivateConversation'},
        {key: 'mp', id: 'mind-poisoning', name: 'Mind Poisoning', home: HOME + 'CHIM-MindPoisoning'},
        {key: 'sas', id: 'sworn-and-scorned', name: 'Sworn & Scorned', home: HOME + 'CHIM-SwornAndScorned'},
        {key: 'sf', id: 'chim-sealed-fates', name: 'Sealed Fates', home: HOME + 'CHIM-SealedFates'},
        {key: 'mmp', id: null, name: 'Malpractice Makes Perfect', home: null}
    ];
    var LETTER_STATES = {
        scheduled: 'In Transit', queued: 'Waiting To Send', dispatched: 'With The Courier', delivered: 'Delivered',
        read: 'Read In Conversation', failed: 'Failed, Nothing Moved', unknown: 'Outcome Unknown'
    };
    var MODES = [['pair', 'Pair'], ['group', 'Group'], ['free', 'Free Scene'], ['solo', 'Solo Reflection']];

    // Makes one element with optional text and attributes.
    function el(tag, text, attrs) {
        var node = document.createElement(tag);
        if (text !== undefined && text !== null && text !== '') { node.textContent = String(text); }
        Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
        return node;
    }

    function clear(node) {
        while (node.firstChild) { node.removeChild(node.firstChild); }
    }

    function append(parent, children) {
        children.forEach(function (child) { if (child) { parent.appendChild(child); } });
        return parent;
    }

    function select(options) {
        var node = el('select');
        options.forEach(function (option) { node.appendChild(el('option', option[1], {value: option[0]})); });
        return node;
    }

    function signed(value) {
        return (value > 0 ? '+' : '') + value;
    }

    // A table with a header row and one row per entry; cells are text or nodes.
    function table(headers, rows) {
        var node = el('table', null, {'class': 'qd-table'});
        var head = node.appendChild(el('thead')).appendChild(el('tr'));
        headers.forEach(function (title) { head.appendChild(el('th', title, {scope: 'col'})); });
        var body = node.appendChild(el('tbody'));
        rows.forEach(function (cells) {
            var line = body.appendChild(el('tr'));
            cells.forEach(function (cell) {
                var td = line.appendChild(el('td'));
                if (cell && cell.nodeType) { td.appendChild(cell); } else { td.textContent = cell === null || cell === undefined ? '' : String(cell); }
            });
        });
        return node;
    }

    function note(text, kind) {
        return el('p', text, {'class': 'qd-note' + (kind ? ' qd-note--' + kind : '')});
    }

    function link(text, href) {
        return href ? el('a', text, {href: href, target: '_top'}) : null;
    }

    // Reads a route answer: the body when the route answered 200, otherwise null.
    function ok(answer) {
        return answer && answer.status === 200 && answer.body && typeof answer.body === 'object' ? answer.body : null;
    }

    window.DepartmentTabs = {
        mount: function (root, env) {
            var state = {overview: null, plugins: null, active: null};
            var bar = el('div', null, {'class': 'qd-tabs', role: 'tablist', 'aria-label': 'Department Tabs'});
            var status = el('p', 'Checking the other plugins...', {'class': 'qd-status', role: 'status'});
            var panels = {};
            var buttons = {};
            TABS.forEach(function (tab) {
                var button = el('button', tab.name, {type: 'button', role: 'tab', 'class': 'qd-tab', 'aria-selected': 'false', id: 'qd-tab-' + tab.key});
                button.addEventListener('click', function () { show(tab); });
                buttons[tab.key] = bar.appendChild(button);
                panels[tab.key] = el('section', null, {'class': 'qd-panel', role: 'tabpanel', 'aria-labelledby': 'qd-tab-' + tab.key});
                panels[tab.key].hidden = true;
            });
            var refresh = el('button', 'Refresh', {type: 'button', 'class': 'qd-refresh'});
            refresh.addEventListener('click', function () { load(); });
            append(root, [bar, append(el('div', null, {'class': 'qd-head'}), [status, refresh])]);
            TABS.forEach(function (tab) { root.appendChild(panels[tab.key]); });
            root.appendChild(note('Reading a tab never starts dialogue, a judgment or a delivery. Private records here are out of character.', 'muted'));

            // How a sibling stands: on, off (installed, not enabled), missing, or unknown (in game, no service to ask).
            function presence(tab) {
                if (state.plugins) {
                    var entry = state.plugins[tab.id];
                    if (!entry) { return {kind: 'missing'}; }
                    return entry.enabled ? {kind: 'on', entry: entry} : {kind: 'off', entry: entry};
                }
                var sibling = state.overview && state.overview.siblings && state.overview.siblings[tab.id];
                if (!sibling) { return {kind: 'unknown'}; }
                return sibling.reachable === true ? {kind: 'on'} : (sibling.reachable === false ? {kind: 'missing_or_off'} : {kind: 'unknown'});
            }

            function show(tab) {
                state.active = tab;
                TABS.forEach(function (other) {
                    buttons[other.key].setAttribute('aria-selected', other === tab ? 'true' : 'false');
                    panels[other.key].hidden = other !== tab;
                });
                draw(tab);
            }

            function load() {
                status.textContent = 'Checking the other plugins...';
                Promise.all([env.own('GET', 'overview'), env.plugins()]).then(function (answers) {
                    state.overview = ok(answers[0]);
                    state.plugins = answers[1];
                    if (!state.overview) {
                        status.textContent = "Can't reach the Department on the CHIM server. Check the connection, then Refresh.";
                    } else {
                        status.textContent = state.overview.playthrough_id ? '' : 'Load a save in Skyrim to see its records.';
                    }
                    show(state.active || TABS[0]);
                });
            }

            // Draws one tab from scratch.
            function draw(tab) {
                var panel = panels[tab.key];
                clear(panel);
                panel.appendChild(el('h2', tab.name));
                if (!tab.id) {
                    panel.appendChild(note('Not available. Malpractice Makes Perfect has no CHIM version yet, so this tab stays empty. '
                        + 'Its CHIM (Legacy) version keeps working on CHIM (Legacy).', 'warn'));
                    return;
                }
                var where = presence(tab);
                if (where.kind === 'missing' || where.kind === 'off' || where.kind === 'missing_or_off') {
                    panel.appendChild(note(where.kind === 'off'
                        ? tab.name + ' is installed but not on (' + (where.entry.state_reason || where.entry.state) + '). Turn it on in Server Plugins.'
                        : where.kind === 'missing'
                            ? tab.name + ' is not installed. Install its CHIM version to use this tab.'
                            : tab.name + ' is not installed, or is switched off. Install or turn on its CHIM version to use this tab.', 'warn'));
                    append(panel, [env.inGame ? note('Download: ' + tab.home, 'muted') : link('Get ' + tab.name, tab.home)]);
                    return;
                }
                if (!state.overview && (tab.key === 'mp' || tab.key === 'sf')) {
                    panel.appendChild(note("Can't reach the Department on the CHIM server. Check the connection, then Refresh.", 'warn'));
                    return;
                }
                ({pcv: drawPcv, mp: drawMp, sas: drawSas, sf: drawSf})[tab.key](panel, tab, where);
            }

            // Opens a sibling's own page: in the browser a link, in game the plugin list (the page cannot open another plugin).
            function openOwn(tab, where, label) {
                if (env.inGame) {
                    var button = el('button', 'Back To Plugins', {type: 'button'});
                    button.addEventListener('click', function () { env.back(); });
                    return append(el('div', null, {'class': 'qd-row'}), [note(label, 'muted'), button]);
                }
                var href = where.entry ? env.pageUrl(where.entry) : null;
                return href ? append(el('p'), [link('Open ' + tab.name, href)]) : null;
            }

            // An NPC picker: party and nearby NPCs first, or a name search. onPick gets {id, name}.
            function picker(panel, onPick) {
                var search = el('input', null, {type: 'text', placeholder: 'Search NPC names', maxlength: '64', 'class': 'qd-search'});
                var find = el('button', 'Search', {type: 'button'});
                var list = el('select', null, {'class': 'qd-pick'});
                var hint = note('', 'muted');
                var searches = 0;
                function fill(query) {
                    var seq = ++searches;
                    hint.textContent = 'Loading NPCs...';
                    env.own('GET', 'npcs', query ? {q: query} : null).then(function (answer) {
                        if (seq !== searches) { return; } // a newer search is on the way
                        var body = ok(answer);
                        clear(list);
                        list.appendChild(el('option', 'Choose An NPC', {value: ''}));
                        var npcs = body && body.npcs || [];
                        npcs.forEach(function (npc) {
                            var tag = npc.source === 'party' ? ' (Party)' : (npc.source === 'nearby' ? ' (Nearby)' : '');
                            list.appendChild(el('option', npc.name + tag, {value: String(npc.id)}));
                        });
                        hint.textContent = !body ? "Can't read the NPC list."
                            : npcs.length ? '' : (query ? 'No NPC has that name.' : 'No party or nearby NPCs reported yet. Search by name instead.');
                    });
                }
                find.addEventListener('click', function () { fill(search.value.trim()); });
                search.addEventListener('keydown', function (event) { if (event.key === 'Enter') { fill(search.value.trim()); } });
                list.addEventListener('change', function () {
                    if (list.value !== '') { onPick({id: Number(list.value), name: list.options[list.selectedIndex].textContent}); }
                });
                append(panel, [append(el('div', null, {'class': 'qd-row'}), [search, find, list]), hint]);
                fill('');
            }

            // Private Conversation: its routes in the browser; in game its own in-game page.
            function drawPcv(panel, tab, where) {
                if (env.inGame) {
                    panel.appendChild(note('Private Conversation stages scenes from its own in-game page, which this window cannot call into.', ''));
                    panel.appendChild(openOwn(tab, where, 'Go back to the plugin list, then open Private Conversation.'));
                    return;
                }
                var line = el('p', 'Checking...', {'class': 'qd-status', role: 'status'});
                var message = el('p', '', {'class': 'qd-message', role: 'alert'});
                var playthroughId = null;
                var mode = select(MODES);
                var actors = [select([]), select([]), select([]), select([])];
                var freeCount = select([['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']]);
                freeCount.value = '6';
                var excludePlayer = el('input', null, {type: 'checkbox'});
                excludePlayer.checked = true;
                var bystanders = select([['exclude', 'Exclude From This Conversation'], ['silent', 'Present But Silent']]);
                var card = el('input', null, {type: 'text', maxlength: '300', placeholder: 'One line of setting or mood'});
                var pace = select([['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']]);
                pace.value = 'normal';
                var personal = el('input', null, {type: 'checkbox'});
                var physical = el('input', null, {type: 'checkbox'});
                var field = function (label, control, modes) {
                    var wrap = append(el('label', null, {'class': 'qd-field'}), [el('span', label), control]);
                    if (modes) { wrap.setAttribute('data-modes', modes); }
                    return wrap;
                };
                var fields = [
                    field('Mode', mode),
                    field('NPC A', actors[0], 'pair group solo'),
                    field('NPC B', actors[1], 'pair group'),
                    field('NPC C (Optional)', actors[2], 'group'),
                    field('NPC D (Optional)', actors[3], 'group'),
                    field('How Many (Free Scene)', freeCount, 'free'),
                    field('Exclude The Player', excludePlayer, 'pair group'),
                    field('Other NPCs', bystanders),
                    field('Scene Card (Optional)', card),
                    field('Turn Length', pace, 'pair group free'),
                    field('Personal Actions', personal),
                    field('Physical Actions (With The Player)', physical, 'pair group')
                ];
                var arm = el('button', 'Arm Or Update On Next Input', {type: 'button'});
                var end = el('button', 'End Now', {type: 'button'});
                function layout() {
                    fields.forEach(function (node) {
                        var modes = node.getAttribute('data-modes');
                        node.style.display = !modes || modes.split(' ').indexOf(mode.value) !== -1 ? '' : 'none';
                    });
                }
                function describe(scene) {
                    var cast = scene.mode === 'free' && !scene.members.length ? 'up to ' + scene.free_count + ' nearest NPCs'
                        : scene.members.map(function (member) { return member.name; }).join(', ');
                    return (MODES.filter(function (m) { return m[0] === scene.mode; })[0] || [0, scene.mode])[1] + ': ' + cast;
                }
                function render(body) {
                    playthroughId = body.playthrough_id;
                    var scene = body.scene || {status: 'off'};
                    var parts = [];
                    if (!playthroughId) { parts.push('Load a save to stage a scene.'); }
                    if (scene.active) { parts.push('Active, ' + describe(scene.active) + '.'); }
                    if (scene.pending) { parts.push('Waiting for your next line, ' + describe(scene.pending) + '.'); }
                    line.textContent = parts.length ? parts.join(' ') : 'No scene is staged.';
                    var options = (body.candidates && body.candidates.actors || []).map(function (actor) {
                        return [String(actor.id), actor.name + (actor.source === 'party' ? ' (Party)' : '')];
                    });
                    actors.forEach(function (node, index) {
                        var keep = node.value;
                        clear(node);
                        node.appendChild(el('option', index < 2 ? 'Choose An NPC' : 'None', {value: ''}));
                        options.forEach(function (option) { node.appendChild(el('option', option[1], {value: option[0]})); });
                        node.value = options.some(function (option) { return option[0] === keep; }) ? keep : '';
                    });
                    if (!options.length && playthroughId) { message.textContent = 'No nearby NPCs reported yet. Stand near them in game, then Refresh.'; }
                    layout();
                }
                function send(method, path, body) {
                    env.sibling(tab.id, method, path, body === undefined ? {} : {body: body}).then(function (answer) {
                        var data = answer && answer.body;
                        if (answer && answer.status === 200 && data) {
                            if (method !== 'GET') { message.textContent = path === 'arm' ? 'Staged. Send your next line in game.' : 'Scene ended.'; }
                            render(data);
                        } else {
                            message.textContent = data && data.message ? data.message : "Can't reach Private Conversation. Refresh to try again.";
                        }
                    });
                }
                arm.addEventListener('click', function () {
                    var count = {pair: 2, group: 4, solo: 1, free: 0}[mode.value];
                    message.textContent = '';
                    send('POST', 'arm', {
                        playthrough_id: playthroughId,
                        mode: mode.value,
                        actor_ids: actors.slice(0, count).map(function (node) { return node.value; }).filter(Boolean).map(Number),
                        opener: 'auto',
                        free_count: Number(freeCount.value),
                        exclude_player: excludePlayer.checked,
                        bystanders: bystanders.value,
                        card: card.value,
                        pace: pace.value,
                        action_groups: [[personal, 'personal'], [physical, 'physical']].filter(function (pick) {
                            return pick[0].checked && pick[0].parentNode.style.display !== 'none';
                        }).map(function (pick) { return pick[1]; })
                    });
                });
                end.addEventListener('click', function () { message.textContent = ''; send('POST', 'end', {playthrough_id: playthroughId}); });
                mode.addEventListener('change', layout);
                append(panel, [line, append(el('div', null, {'class': 'qd-form'}), fields),
                    append(el('div', null, {'class': 'qd-row'}), [arm, end]), message,
                    note('Arm queues the scene; your next ordinary line in game starts it. Who Speaks First is on Private Conversation\'s own page.', 'muted'),
                    openOwn(tab, where, '')]);
                layout();
                send('GET', 'state');
            }

            // Mind Poisoning: an NPC's opinions (service), and in the browser its newest judgments (route).
            function drawMp(panel, tab, where) {
                panel.appendChild(note('How the chosen NPC feels about people, partly shaped by what it heard. Affinity runs from -100 to +100.', 'muted'));
                var out = el('div');
                var picks = 0;
                picker(panel, function (npc) {
                    var seq = ++picks;
                    clear(out);
                    out.appendChild(note('Loading...', 'muted'));
                    var history = env.inGame ? Promise.resolve(null) : env.sibling(tab.id, 'GET', 'interactions', {query: {listener: String(npc.id), limit: '20'}});
                    Promise.all([env.own('GET', 'opinions/' + npc.id), history]).then(function (answers) {
                        if (seq !== picks) { return; } // answer for an NPC that is no longer picked
                        clear(out);
                        var body = ok(answers[0]);
                        if (!body || !body.available) {
                            out.appendChild(note(!body ? "Can't read the opinions. Refresh to try again." : 'Mind Poisoning stopped answering. Refresh to check it.', 'warn'));
                        } else if (body.error) {
                            out.appendChild(note("Can't read " + (body.npc ? body.npc.name + "'s" : 'the') + ' opinions. Refresh to try again.', 'warn'));
                        } else if (!body.opinions.length) {
                            out.appendChild(note((body.npc ? body.npc.name : 'This NPC') + ' holds no opinions yet.', 'muted'));
                        } else {
                            out.appendChild(table(['About', 'Affinity', 'Relationship'], body.opinions.map(function (row) {
                                return [row.subject === 'player' ? row.name + ' (You)' : row.name, signed(row.affinity), row.type];
                            })));
                        }
                        out.appendChild(el('h3', 'Newest Judgments'));
                        if (env.inGame) {
                            out.appendChild(note('The judgment history is on the Mind Poisoning page in the browser. It has no service this window can read.', 'muted'));
                            return;
                        }
                        var rows = ok(answers[1]);
                        var list = rows && rows.interactions || [];
                        out.appendChild(!rows ? note("Can't read the judgment history.", 'warn') : !list.length ? note('No judged lines for this NPC yet.', 'muted')
                            : table(['Heard From', 'Source', 'Outcome', 'Changes'], list.map(function (row) {
                                return [row.speaker_name, row.source_kind, row.status + (row.reason ? ' (' + row.reason + ')' : ''),
                                    (row.judgments || []).map(function (j) { return j.subject_name + ' ' + signed(Number(j.delta) || 0); }).join(', ')];
                            })));
                    });
                });
                panel.appendChild(out);
                append(panel, [env.inGame ? null : openOwn(tab, where, '')]);
            }

            // Sworn & Scorned: its status route in the browser. The ledger has no route or service yet.
            function drawSas(panel, tab, where) {
                if (env.inGame) {
                    panel.appendChild(note('Grievances and promises are on the Sworn & Scorned page and its NPC editor tab in the browser. '
                        + 'Sworn & Scorned offers no service this window can read yet.', ''));
                    panel.appendChild(openOwn(tab, where, 'Its settings are in the plugin list: go back, then Sworn & Scorned > Settings.'));
                    return;
                }
                var out = append(el('div'), [note('Loading...', 'muted')]);
                append(panel, [out, note('The grievance and promise ledger is on Sworn & Scorned\'s own page and NPC editor tab: '
                    + 'it has no route or service other plugins can read yet.', 'muted'), openOwn(tab, where, '')]);
                env.sibling(tab.id, 'GET', 'status', {}).then(function (answer) {
                    var body = ok(answer);
                    clear(out);
                    if (!body) {
                        out.appendChild(note("Can't read Sworn & Scorned's status. Refresh to try again.", 'warn'));
                        return;
                    }
                    var jobs = body.jobs || {};
                    out.appendChild(table(['Tracking', 'Evaluator', 'Cast', 'Jobs Waiting', 'Running', 'Failed'], [[
                        body.enabled ? 'On' : 'Off', body.evaluator === 'decisions' ? 'Decision Model' : 'Evaluation Model',
                        body.playthrough ? body.cast_count + ' NPCs' : 'No save loaded', jobs.pending || 0, jobs.running || 0, jobs.failed || 0
                    ]]));
                });
            }

            // Sealed Fates: the letters an NPC has read (service), and in the browser every letter of the save (route).
            function drawSf(panel, tab, where) {
                panel.appendChild(note('Letters the chosen NPC has read. The signature and the text are claims; the real author and payer stay private.', 'muted'));
                var out = el('div');
                var picks = 0;
                picker(panel, function (npc) {
                    var seq = ++picks;
                    clear(out);
                    env.own('GET', 'letters/' + npc.id).then(function (answer) {
                        if (seq !== picks) { return; } // answer for an NPC that is no longer picked
                        clear(out);
                        var body = ok(answer);
                        if (!body || !body.available) {
                            out.appendChild(note(!body ? "Can't read the letters. Refresh to try again." : 'Sealed Fates stopped answering. Refresh to check it.', 'warn'));
                            return;
                        }
                        if (body.error) {
                            out.appendChild(note("Can't read " + (body.npc ? body.npc.name + "'s" : 'the') + ' letters. Refresh to try again.', 'warn'));
                            return;
                        }
                        if (!body.letters.length && !body.omitted) {
                            out.appendChild(note((body.npc ? body.npc.name : 'This NPC') + ' has read no letters yet.', 'muted'));
                            return;
                        }
                        body.letters.forEach(function (letter) {
                            var items = (letter.attachments || []).map(function (item) { return item.quantity + ' x ' + item.form_id; }).join(', ');
                            append(out, [append(el('article', null, {'class': 'qd-letter'}), [
                                el('h4', 'Signed "' + letter.signed_by + '"' + (letter.channel === 'offscreen' ? ' (Text Only)' : '')),
                                el('p', letter.body, {'class': 'qd-letter__body'}),
                                items ? note('Enclosed: ' + items + (letter.gift ? '. The sender called it a personal gift.' : '.'), 'muted') : null
                            ])]);
                        });
                        if (body.omitted) {
                            out.appendChild(note(body.omitted + (body.omitted === 1 ? ' older letter does' : ' older letters do')
                                + ' not fit in this window. See them on the Sealed Fates page in the browser.', 'muted'));
                        }
                    });
                });
                panel.appendChild(out);
                if (env.inGame) {
                    panel.appendChild(note('Writing letters and the full mailbox are on the Sealed Fates page in the browser. '
                        + 'Sealed Fates offers no service for them that this window can call.', 'muted'));
                    return;
                }
                var all = append(el('div'), [el('h3', 'Every Letter Of This Save'), note('Loading...', 'muted')]);
                append(panel, [all, openOwn(tab, where, '')]);
                env.sibling(tab.id, 'GET', 'letters', {}).then(function (answer) {
                    var body = ok(answer);
                    all.removeChild(all.lastChild);
                    var letters = body && body.letters || [];
                    all.appendChild(!body ? note("Can't read Sealed Fates' letters.", 'warn') : !letters.length ? note('No letters in this save yet. Write one on the Sealed Fates page.', 'muted')
                        : table(['Signed By', 'To', 'Status'], letters.map(function (letter) {
                            return [letter.sender_name, letter.recipient_id === null ? 'You' : letter.recipient_name,
                                (LETTER_STATES[letter.state] || letter.state) + (letter.closed ? ', Closed' : '')];
                        })));
                });
            }

            load();
        }
    };
}());
