# The Department of Questionable Decisions for CHIM

**ALPHA port.** This folder is the Department for CHIM, the new CHIM (4.0.0 Beta). The CHIM (Legacy) Department in
`server/`, `ui/`, `native/` and `pcv-companion/` is unchanged. Install the one that matches your CHIM.

One window that gathers the World of Drama Llama plugins into tabs: Private Conversation, Mind Poisoning, Sworn &
Scorned and Sealed Fates. Malpractice Makes Perfect has a tab that says it is not available yet. The Department keeps
no data of its own. Every tab reads its plugin through that plugin's own CHIM routes and services.

## Install

1. Install the repository's `chim4/` folder as one mod in your mod manager, so `CHIM/Plugins/questionable-decisions/`
   lands directly under the game's `Data/`. There is no ESP, Papyrus script, SKSE DLL or in-game view of its own.
   There is no CHIM release ZIP yet: every ZIP on the Releases page is the CHIM (Legacy) Department. Until a release
   ships the CHIM build, CHIM's Server Plugins may show the newest CHIM (Legacy) release as an update for this plugin.
   Ignore it and update from the `chim4/` folder.
2. Install the CHIM versions of the plugins you want tabs for. Each is optional. Each one's CHIM version is in its
   own repository's `chim4/` folder once its CHIM port is merged there:

   | Tab | Plugin id | Repository |
   | --- | --- | --- |
   | Private Conversation | `chim-private-conversation` | [CHIM-PrivateConversation](https://github.com/Francisco-boop-001/CHIM-PrivateConversation) |
   | Mind Poisoning | `mind-poisoning` | [CHIM-MindPoisoning](https://github.com/Francisco-boop-001/CHIM-MindPoisoning) |
   | Sworn & Scorned | `sworn-and-scorned` | [CHIM-SwornAndScorned](https://github.com/Francisco-boop-001/CHIM-SwornAndScorned) |
   | Sealed Fates | `chim-sealed-fates` | [CHIM-SealedFates](https://github.com/Francisco-boop-001/CHIM-SealedFates) |

3. Start Skyrim with CHIM. CHIM uploads the plugins to the CHIM server and turns them on when the game connects.

## Open it

- **In game:** CHIM menu > **Plugins** > **The Department of Questionable Decisions** > **Open**. This replaces the
  CHIM (Legacy) open key that was set in the Mod Configuration Menu (`WorldOfDramaLlamaMCM`), so the Department needs
  no hotkey and no MCM page.
- **In the browser:** **Settings > Tools > Server Plugins > The Department of Questionable Decisions > Open**. It
  works from any machine that reaches the CHIM server.

## The tabs

A plugin that is missing or switched off gets a tab that says so, with a link to get it. The browser page reads each
plugin's state from CHIM's plugin list. The in-game window can call only the Department's own routes, so it knows the
state of Mind Poisoning and Sealed Fates (through their services) but not of Private Conversation and Sworn & Scorned
(they offer no service).

| Tab | In game | In the browser | CHIM surface |
| --- | --- | --- | --- |
| Private Conversation | Points to Private Conversation's own in-game page (**Back To Plugins**) | Shows the staged and active scene, stages a scene (**Arm Or Update On Next Input**) and ends it (**End Now**) | Its routes `GET state`, `POST arm`, `POST end` |
| Mind Poisoning | An NPC's opinions: who, affinity (-100 to +100) and relationship type | The same, plus its newest judgments | Its `opinions` service (version 1); its route `GET interactions` |
| Sworn & Scorned | Points to its page and NPC editor tab, and to its settings | Tracking on or off, the evaluator, cast size and the job queue | Its route `GET status` |
| Sealed Fates | The letters an NPC has read: signature, text, enclosures (the newest that fit in about 40 KB; the rest are counted) | The same, plus every letter of the save and its status | Its `written_evidence` service (version 1), `forRecipient()`; its route `GET letters` |
| Malpractice Makes Perfect | Not available | Not available | None: there is no CHIM version |

The Department's own routes, under `/api/v1/plugin/questionable-decisions/`: `GET overview` (the playthrough and which
siblings it can reach), `GET npcs?q=` (the party and nearby NPCs, or a name search), `GET opinions/{characterId}` and
`GET letters/{characterId}` (a call from the game gets the newest letters that fit in about 40 KB and an `omitted`
count, because the in-game window drops an answer over 48 KiB). A missing or switched-off sibling answers
`{"available": false}`, and a sibling that fails to answer gives `"error": "read_failed"`, which the tab shows as a
read error. Reading a tab never starts dialogue, a judgment or a delivery. Letters show what the recipient saw: never
the private author or payer.

## How the CHIM (Legacy) version maps to CHIM

| CHIM (Legacy) | CHIM |
| --- | --- |
| `WorldOfDramaLlama.dll` (SKSE) and its own in-game view `ui/` | `ingame/index.html` in CHIM's in-game Plugins window, and `web/index.php` in the browser; both draw `assets/department.js` |
| MCM open key (`WorldOfDramaLlamaMCM.psc`) | CHIM menu > Plugins > The Department of Questionable Decisions > Open |
| Pairing, the bootstrap handshake and the stored connection credential (`connect.php`, `lib/auth.php`, `ConnectionProtocol`) | Not needed. The in-game page reaches the server through CHIM's own game connection (`window.chimPlugin.callRoute`), the browser page through the server it was loaded from |
| `server/adapters/*.php`: `require_once` of each owner plugin's PHP, with pinned SHA-256 hashes and PHP token fingerprints | The owners' public CHIM surfaces only: `$context->service()` for `suggests` plugins and their documented routes. No owner file is read, pinned or patched |
| `pcv-companion` and the seven-file PCV overlay patched into Private Conversation | Not needed. Private Conversation for CHIM has its own routes and in-game page |
| Private Conversation tab (`pcv.roster.read`, `pcv.arm`, `pcv.end`, `pcv.status.read`) | Its routes `GET state`, `POST arm`, `POST end` in the browser |
| Mind Poisoning tab (`mp.relationships.read`) | Its `opinions` service and `GET interactions` route |
| Sworn & Scorned tab (`sas.issues.read`) | Its `GET status` route; the issue list stays on its own page (below) |
| Sealed Fates tab (`correspondence.catalog.read`, `compose`, `mailbox.read`, `pending.read`, `receipt.check`, `resume`) | Its `written_evidence` service (read letters) and `GET letters` route; writing letters stays on its own page (below) |
| Malpractice Makes Perfect tab (`brainwash.*`) | Not available |
| Operation journal, replay protection and the state recovery policy | Not needed: the Department writes nothing of its own. Private Conversation's routes and Sealed Fates' composer keep their own checks |

## Not ported, and why

Each gap is a surface a sibling does not offer yet. The Department does not read another plugin's files or tables.

- **Private Conversation in the in-game window.** The in-game bridge calls only the Department's own routes, and
  Private Conversation offers no service the Department could call for `state`, `arm` and `end`. Its own in-game page
  does the same job. Needed: a `scenes` service in Private Conversation (`state()`, `arm($config)`, `end()`).
- **Who Speaks First** when staging from the Department's browser tab: the tab always sends `auto`. Private
  Conversation's own page offers the choice.
- **Sending your text to a scene member** (the PCV companion's `pcv.companion.stage/status/cancel`). Not part of
  Private Conversation for CHIM: the next ordinary line in game starts the scene.
- **The Sworn & Scorned grievance and promise list**, in game and in the browser. Sworn & Scorned has no route or
  service that returns the ledger (its page reads its own `Store` directly). Needed: a `ledger` service or a
  `GET ledger/{characterId}` route with the open issues and the plugin-local affinity.
- **Sworn & Scorned's state in game.** No service, so the in-game tab cannot tell whether it is on.
- **Mind Poisoning's judgment history in game.** Only its `GET interactions` route has it. Needed: a read method on
  its `opinions` service, such as `recentJudgments($listenerId, $limit)`.
- **Writing letters, the full mailbox, Check Outcome, Retry and Close in game.** Sealed Fates offers them only as
  routes (`POST letters`, `letters/{id}/...`, `GET letters`), which the in-game window cannot call, and its service
  returns only letters an NPC has read. They work on the Sealed Fates page in the browser. Needed: a `mail` service.
- **The recipient and item search of the legacy composer.** It belongs to the composer, which stays on the Sealed
  Fates page.
- **Malpractice Makes Perfect.** It has no CHIM version.
- **The light ESP slot, AIAgent.ini discovery, CHIM version admission and the Playthrough Saves catalog checks.**
  Not needed on CHIM: there is no ESP, and CHIM loads the plugin only on a server whose plugin API matches.

## Files

| Path | Purpose |
| --- | --- |
| `plugin.json` | Manifest: `suggests` the four siblings, the page and the in-game page |
| `src/QuestionableDecisionsPlugin.php` | The `overview`, `npcs`, `opinions` and `letters` routes over the siblings' services |
| `assets/department.js` | The tabs both pages draw |
| `web/index.php` | The page on Server Plugins |
| `ingame/index.html` | The page in the in-game Plugins window |
