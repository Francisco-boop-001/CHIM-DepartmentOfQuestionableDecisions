# World of Drama Llama: The Department of Questionable Decisions

*Conversations, relationships, grudges, and suspicious mail.*

An experimental companion mod that puts the World of Drama Llama plugins in their own PRISMA UI window inside Skyrim. It supplies its own SKSE DLL and view. It does not replace `AIAgent.dll` or patch CHIM core.

## For CHIM (4.0.0 Beta)

The `chim4/` folder is the Department for the new CHIM: one in-game window (CHIM menu > Plugins) and one Server Plugins page with a tab per World of Drama Llama plugin, read through their CHIM routes and services. It needs no DLL, own in-game view, pairing or patched owner files. [What it does and what is not ported yet](chim4/CHIM/Plugins/questionable-decisions/README.md). Install it from the `chim4/` folder: the release ZIPs below are the CHIM (Legacy) Department, and there is no CHIM release ZIP yet.

## Alpha.7

Private Conversation supports stock CHIM 3.5.3 and the reviewed idle-chatter actor-selection patch. The check now tolerates ordinary PHP comments and formatting on these versions. Other executable changes to CHIM's entry file still require a compatibility review.

You can keep playing your current Skyrim save without enabling Playthrough Saves. Sealed Fates is still being tested.

[Download the Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-alpha.7/WorldOfDramaLlama-0.1.0-alpha.7.zip). Exit Skyrim, replace the old Department mod in MO2, then load your current save and let CHIM sync.

## Alpha.6

Department supports stock CHIM 3.5.3 on ordinary Skyrim saves and on active CHIM Playthrough Saves. If you play with the regular Skyrim save system, your current save is ready to use. The included Malpractice component supports the same Department connection.

[Download the Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-alpha.6/WorldOfDramaLlama-0.1.0-alpha.6.zip). Exit Skyrim, replace the old Department mod, then load your current save and let CHIM sync.

## Alpha.5

Department now recognizes stock CHIM 3.5.2. The server needs an initialized Playthrough Saves catalog, which can contain zero saves. CHIM 3.5.2 can record nearby NPCs as witnesses to audible dialogue through its own speech tracking.

This release also supports Sealed Fates dev.37. Physical letters wait for Skyrim’s renderer, and the mailbox uses the saved delivery receipt. Declare gifts in the Sealed Fates web composer. Sealed Fates is still being tested.

[Download the full Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-alpha.5/WorldOfDramaLlama-0.1.0-alpha.5.zip). Exit Skyrim, replace the old Department mod in MO2, and let CHIM sync when you load your game.

## Alpha.3

A confirmed prewrite PCV refusal after the owner scene expires or changes releases the failed send, retains the draft, and automatically reads the current owner state. Stale manual and Arm/End replies are fenced. Unknown sends stay replay-protected. Sealed Fates is still being tested.

[Download the full Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-alpha.3/WorldOfDramaLlama-0.1.0-alpha.3.zip). Exit Skyrim, replace the Department mod in MO2 with this ZIP, and let CHIM sync on game load.

## Alpha.2

Private Conversation flags a leading CHIM route marker before sending and recovers a confirmed staging refusal, including after reopening the panel. Sealed Fates is still being tested.

[Download the full Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-alpha.2/WorldOfDramaLlama-0.1.0-alpha.2.zip). Exit Skyrim, replace your previous Department install in MO2, and let CHIM sync on game load. The CHIM server-only update does not install the new Skyrim DLL or interface.

## Alpha.1

This is a public alpha. Sealed Fates support is still being tested.

[Download the full Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-alpha.1/WorldOfDramaLlama-0.1.0-alpha.1.zip).

Install the full mod through MO2. For updates, use this ZIP through MO2 as the single recommended route. CHIM's stock Update button updates only the server component, so using it alongside the MO2 ZIP can leave the game and server versions mismatched.

## Prealpha.40: Mind Poisoning 0.1.32 compatibility

Department supports the exact Mind Poisoning 0.1.30, 0.1.31, and 0.1.32 releases. [Download the Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.40/WorldOfDramaLlama-0.1.0-prealpha.40.zip).

## Prealpha.39: Mind Poisoning 0.1.31 compatibility

Department supports the exact Mind Poisoning 0.1.30 and 0.1.31 releases. This package retains the recipient and item search, Sealed Fates dev.34 mailbox support, and the bundled Private Conversation and Malpractice companions. [Download the Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.39/WorldOfDramaLlama-0.1.0-prealpha.39.zip).

## Prealpha.38: Recipient search and Sealed Fates dev.34

[Download the Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.38/WorldOfDramaLlama-0.1.0-prealpha.38.zip). Search for recipients in Compose and Mailboxes, and filter attachment items by name. The Department reads confirmed ordinary and gift letters from Sealed Fates dev.34 and still supports dev.33. Declare gifts in the Sealed Fates web composer.

## Prealpha.36: Sealed Fates dev.33 and mailbox recovery

[Download the Department MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.36/WorldOfDramaLlama-0.1.0-prealpha.36.zip). Sealed Fates still uses its [own installable ZIP](https://github.com/Francisco-boop-001/CHIM-SealedFates/releases). Exit Skyrim, replace the old enabled copies in MO2, and let CHIM synchronize the server packages. You can stay on Sealed Fates dev.32 or update to dev.33.

In Sealed Fates → **Mailboxes**, load recipients, select one, and refresh. Confirmed deliveries now show even when a display date is unavailable. Empty mailboxes, limited results and failed refreshes have distinct messages. **Check receipt** looks up the same letter; it does not send it again. Private Conversation now keeps the result of Arm or End visible.

This package supports Private Conversation 0.1.25, Mind Poisoning 0.1.30, Sworn & Scorned 0.1.12, Sealed Fates dev.31–33, and Malpractice Makes Perfect dev.6. It includes the dev.7 Malpractice server package and its full profile editor. The Department still uses its own companion DLL and keeps the original Private Conversation input available.

Verification used offline owner packages and synthetic receipts and UI sessions. Installed CHIM, Skyrim input and actual delivery were outside this check.

## Prealpha.34: Sealed Fates dev.32 compatibility

Download the [Department prealpha.34 MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.34/WorldOfDramaLlama-0.1.0-prealpha.34.zip) and the separate [Sealed Fates dev.32 MO2 ZIP](https://github.com/Francisco-boop-001/CHIM-SealedFates/releases/tag/correspondence-v0.1.0-dev.32). Close Skyrim before replacing the previous enabled copy of each mod. Each mod ships its own CHIM server package in its regular ZIP.

Department accepts the exact dev.32 release alongside dev.31. The 22 dev.32 pins include the corrected web acknowledgement page. The archive retains the prealpha.33 DLL, PRISMA interface, and other plugin packages.

Offline verification covers loading both packaged owner versions, rejecting tampered files, letter resume contracts, and validation with the captured CHIM archive extractor. Installed HTTP, PostgreSQL, and Skyrim were not tested for this release.

## Prealpha.33: Malpractice evidence desk and default night mode

[Download the paired prealpha.33 game ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.33/WorldOfDramaLlama-0.1.0-prealpha.33.zip). It includes MMP dev.6, the shared night/paper editor, and Department companion0.1.21.0. Night is the default. Nearby selection, iterative authoring and field-specific evidence review reach the native transport; older native DLLs do not support this new authoring contract.

This release preserves prealpha.31's other integrations and fixes. It adds explicit creative/experience modes, source-linked reasons, saved-state unchanged checks, deliberate selective acceptance and retained rationale. All five tabs remain. It does not replace CHIM's AIAgent.dll. See [the MMP release record](docs/MMP-NIGHT-RELEASE.md).

Windows-local host, protocol and browser fixtures and the native build are verified. This remains a TEST/PRE-ALPHA with database/provider/Skyrim acceptance and the existing Windows journal-fixture limitation unperformed or unresolved. No mouse-lock fix, live installation, model-quality or gameplay claim is made.

## Prealpha.31: uncertain letters and stale cast refusals

The [installable prealpha.31 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.31/WorldOfDramaLlama-0.1.0-prealpha.31.zip) contains these repairs. For an update, close Skyrim and replace the previous Department archive with this ZIP. Prealpha.31 keeps an uncertain letter operation and its composer lock when a completed waiting-letter scan omits that operation. The UI releases the lock after same-ID reconciliation confirms a delivered receipt or rejection; a `dispatched: false` refusal also proves it was not sent. The native companion now reports `actor_unavailable` when a selected actor is no longer eligible, so the UI can ask for a cast refresh without clearing server access. See [the repair note](docs/REPAIR31.md) and [the prealpha.31 build contract](docs/BUILD.md).

The installable starts from the exact public prealpha.30 ZIP and replaces only `app.js`, the Department DLL (0.1.19.0), and the Department DWPkg. Inside that DWPkg, only its two version manifests and checksum file change. Nineteen of the 22 prior installable payloads remain byte-identical, including PCV companion 0.1.0-prealpha.13. The builder requires source-bound build, test, and PE receipts for the native inputs, DLL, and host-test result.

These package checks do not establish mouse or keyboard control in Skyrim, installed-game behavior, or actual letter/item delivery. No live CHIM server, provider, or Skyrim gameplay result is claimed.

## Prealpha.30: Sealed Fates dev.31 resume compatibility

The [installable prealpha.30 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.30/WorldOfDramaLlama-0.1.0-prealpha.30.zip) pairs the Department with the exact public Sealed Fates dev.31 source. It starts from the published prealpha.29 ZIP and changes the Department DWPkg plus app.js; inside the DWPkg, only its two version manifests, correspondence adapter, and checksums change. Twenty previous installable payloads remain byte-identical, including PCV companion 0.1.0-prealpha.13 and native DLL 0.1.18.0. The PCV receipt-status behavior from prealpha.29 remains in place.

When a saved letter is waiting because CHIM lacks fresh game activity, leave Skyrim unpaused so normal CHIM polling can refresh activity. Keep CHIM Interaction On where that setting is available. Earlier supported Sealed Fates versions still need a recent managed-NPC report. Choose **Resume** for this same saved letter; do not send a new copy. See the [dev.31 compatibility note](docs/DEV31-COMPATIBILITY.md) and [prealpha.30 build contract](docs/BUILD.md).

The package check compares all 21 dev.31 pins with the actual public owner DWPkg and preserves all 16 previously supported owner-version maps. Separately, the actual Department API/PostgreSQL 15 TEST2 run passed 11 targeted groups and 137 assertions, including cold same-letter recovery, concurrency, expiry and restore refusal. This is synthetic API/database evidence, not HTTP, native, provider, installation or Skyrim proof. Mouse control remains unresolved.

Published 2026-10-31T00:55:07Z from immutable source `496f816356ce0af8d6b4fb67e720f90e9bba0ebe`. Installable: 634948 bytes, SHA-256 `d8ae8a87cea4f18e41f723a7ea404e5cc16fbb2d1fed5491bde3ffd9d90f0d47`. All four clean-rebuilt, draft and anonymous public assets match. The official archive consumer accepted the changed Department package without activation; all 297 public source members equal Git. All 28 older releases, 151 assets and 56 tag refs remain unchanged.

## Prealpha.29: PCV receipt status

The [installable prealpha.29 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.29/WorldOfDramaLlama-0.1.0-prealpha.29.zip) updates the UI's PCV receipt status display. It starts from the exact published prealpha.28 ZIP and advances the Department DWPkg version plus `app.js`; inside the DWPkg, only its two version manifests and checksum file change. Twenty previous installable payloads remain byte-identical, including the PCV companion 0.1.0-prealpha.13 and native DLL 0.1.18.0. Department server runtime sources and PCV owner pins do not change. See the [prealpha.29 build contract](docs/BUILD.md).

The source/package audit is offline evidence only. It does not establish server, database, provider, installed-game, or Skyrim behavior. Mouse control remains under investigation; this candidate makes no mouse-fix claim.

A `prepared` receipt remains **queued / possibly not consumed** instead of appearing as a delivery failure. The UI checks the same operation ID read-only every two seconds for up to 30 seconds, then leaves manual refresh available. A terminal receipt refreshes the PCV owner scene status without repeating the send. **Consumed** means PCV accepted player input; it does not confirm an NPC response or audio delivery.

Published 2026-10-30T21:23:51Z from immutable source `6f540338f9910b7e24127a961c41ceeda55a9547`. Installable: 634510 bytes, SHA-256 `eebf37d6eed330ab37f4b5e1ef064f23514286a6cf0e092e3ce8994ececbf48a`. All four clean-rebuilt, draft and anonymous public assets match; the official archive consumer accepts the new Department package without activation. PCV 7/7, connection 4/4 and the independent production-interval/older-owner-read browser probe pass. This is offline UI/package proof; the mouse fault and Skyrim runtime acceptance remain open.

## Prealpha.28 queued-letter recovery

[Download the installable prealpha.28 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.28/WorldOfDramaLlama-0.1.0-prealpha.28.zip). Exit Skyrim before updating; restart, then use Sealed Fates **Refresh waiting letters** and **Resume delivery** for the saved queued letter.

Published 2026-10-30T17:05:55Z from immutable source `b66568de0b9411bacd114a15e99e118776e81764`. Installable: 633379 bytes, SHA-256 `73665957569091e4cbd307bb85d65a3f236cafef5f55472fe82ccdb803c7c97b`. All four clean-rebuilt, draft and anonymous public downloads match. The unchanged official archive consumer accepted all three DWPkgs without activation; all 285 public source members equal Git. All 26 older releases, 143 assets and 52 old tag refs remain unchanged. This publication does not establish physical Skyrim delivery or fix the separate mouse-control problem.

This version adds an explicit **Resume** action for the same saved manual letter when its first attempt is still queued because the native executor was unavailable. Resume uses the stored letter body and attachments and keeps the original request and document identity. Refresh and pending-letter discovery remain read-only; queued means waiting, not delivered. See the [letter recovery guide](docs/LETTER-RECOVERY.md).

The release pairs Private Conversation owner 0.1.25 with support companion 0.1.0-prealpha.13, Sealed Fates dev.30, Mind Poisoning 0.1.30, Sworn & Scorned 0.1.12, Malpractice Makes Perfect dev.4, and native 0.1.18.0. It starts from the exact prealpha.27 archive (SHA-256 `abb2fe3fb85859b26a26c251929a464e27c36d13179380e6ff491d15af2eb978`) and changes only the Department DWPkg, native DLL, `app.js`, and `index.html`; 18 of 22 installable payloads remain byte-identical. See the [prealpha.28 build contract](docs/BUILD.md).

Focused verification: six PostgreSQL 15 adapter/service groups and 83 assertions passed in isolated TEST2; 16 recovery browser cases, six native host tests, and 16 package checks passed. Four freshly generated PHP bootstrap responses passed the emitted DLL validator, with an extra capability correctly rejected. The optional interaction gate is absent from the captured host fixture, so that reason has source/contract coverage only. No live server, installed game, or actual player letter was used.

Release evidence is bound to the exact source commit and requires the native build/host-test receipt, x64 PE export/version verification, and root acceptance for native, UI, and PostgreSQL checks. It does not establish physical letter or gold delivery, provider behavior, live-server behavior, installed-game behavior, Skyrim gameplay, or a mouse fix.

## Historical prealpha.26: Sealed Fates dev.30

Prealpha.26 pairs the Department adapter with exact Sealed Fates dev.30 commit `1eb58d999698002f8aeaa05b21464f7608717794`. It starts from the public prealpha.25 installable and replaces only the Department DWPkg; the DWPkg change is limited to its two version manifests, correspondence adapter, and checksums. At that historical release, PCV companion 0.1.0-prealpha.12 and the PCV 0.1.24 closure remained unchanged; PCV 0.1.25 was paired later in prealpha.27. The builder requires matching source-bound PostgreSQL 15 TEST2 result and shutdown receipts before it emits the `-test-proof.zip`. That proof covers direct adapter/service checks through TCP loopback inside a private TEST2 network namespace; it does not establish HTTP bootstrap, provider, native delivery, installed-game, live-server, or Skyrim behavior. See the [dev.30 compatibility note](docs/DEV30-COMPATIBILITY.md) and [build contract](docs/BUILD.md).

[Historical download prealpha.26](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.26/WorldOfDramaLlama-0.1.0-prealpha.26.zip) for Sealed Fates dev.30. Its focused actual PostgreSQL adapter/service matrix passed 16/16 cases and 71 assertions; the DLL and UI were unchanged. PCV 0.1.25 was not paired until prealpha.27.

[Download prealpha.25](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.25/WorldOfDramaLlama-0.1.0-prealpha.25.zip) for Sealed Fates dev.29 source compatibility. Only the Department DWPkg changes; the DLL, UI and other 21 payloads match prealpha.24. See the [dev.29 compatibility and first-upgrade maintenance note](docs/DEV29-COMPATIBILITY.md). This release has offline source/package proof; current server, database, HTTP, provider and Skyrim acceptance remain unperformed.

## Prealpha.24 offline repair candidate

The versioned prealpha.24 package includes the PCV Solo projection fix, a template-only PCV preprocessing overlay stage, and native 0.1.17 gold inventory counts. Its source pairing retains PCV 0.1.24, Mind Poisoning 0.1.30, Sworn & Scorned 0.1.12, Sealed Fates dev.28, and Malpractice Makes Perfect dev.4. The offline proof covers committed sources, focused local checks, native build inputs, and binary/package inspection. Server, database, HTTP, provider, installed-game, live, and Skyrim behavior are outside its proof. See the [dev.28 compatibility note](docs/DEV28-COMPATIBILITY.md), [versioned installable build contract](docs/BUILD.md), and [verification record](docs/VERIFICATION.md).

Published [prealpha.24](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.24) at 2026-10-27T23:16:13Z from immutable source `5b0fa12db93000a866493548b913cf6d6e16a7fd`. The installable is 620772 bytes, SHA-256 `3d4a8cfbf8c27b7b655865c5191c8a5d45e6d3fb4f9c999184098786b9c5e237`. Root verified all 245 source members against Git, 19 unchanged installable payloads, both new DWPkgs through the unmodified official archive validator without activation, and a clean-checkout byte-identical rebuild of all four assets. Draft and anonymous public downloads match local bytes, GitHub sizes/digests and GNU checksums; all 22 prior releases, 127 assets and 44 tag refs are unchanged. Native 0.1.17.0 is source-bound to 27 inputs, has independently reviewed gold callsites, and passes the focused native regression plus historical-wire pure-validator replay. All 19 overlay and 18 package cases and all five owner source-readiness gates pass. Server/bootstrap/database/provider/physical-transfer and Skyrim 1.5.97 acceptance remain unperformed; the MMP mutation fixture is 64/76 on Windows with 12 identical prealpha.23 baseline failures, not counted as passing. No live/core/installed-game change or distro access occurred during this repair. This completion note does not alter the immutable tag or assets.

## Published prealpha.23: normal CHIM startup

Prealpha.23 supports ordinary CHIM mode with Playthrough Saves disabled. That mode keeps CHIM's existing shared host history; it does not provide per-save history. Existing managed profiles retain per-profile isolation. The actual run13 HTTP-SAPI proof passed all five authenticated owner reads and refused unauthenticated and invalid-bearer capabilities. It used a disposable fixture database, captured stock CHIM main.php, frozen SHARMAT, and byte-verified owner exports; it did not touch an existing campaign database. A separate validator passed against the unchanged DLL (47 negative and 11 positive controls), and the current UI passed a headless replay with actual captured catalog and card responses. The run13 receipt SHA-256 is `db167c8f9a9429687b0d2facdf62160ec663a838317872504b03ad9c870b378b`.

Malpractice Makes Perfect dev.4 is published at [owner release 0.1.0-dev.4](https://github.com/Francisco-boop-001/CHIM-MalpracticeMakesPerfect/releases/tag/v0.1.0-dev.4), source commit `e203c0de17df0004e3643a42cafbf6a7e5368d58`; its exact DWPkg hash is `9f1d8221954a293116b5bc7c202f13c4eb2062982d3fdabeb9134dfa0e05cec8`. Root independently verified the anonymous dev.4 download byte-for-byte against the TEST candidate. Install the [regular prealpha.23 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.23/WorldOfDramaLlama-0.1.0-prealpha.23.zip) using **Replace** after closing Skyrim. The canonical summaries, package audit and public-download checks passed. This TEST evidence does not establish host native initialization or restore, provider behavior, game save/load, or Skyrim operation. See [normal CHIM compatibility](docs/NORMAL-CHIM-COMPATIBILITY.md) and [verification](docs/VERIFICATION.md).

Published [prealpha.23](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.23) at 2026-10-27T14:45:01Z from immutable source `d78631929da1cea74a044252b5c259583edec08f`. The installable is 620880 bytes, SHA-256 `1d2cc2aaf1472dcfdc7dc6d979ae29d748ff3687bee1f0d05a85f7a390b9cf28`. All 240 source members match Git; the official CHIM archive validator accepted both changed server packages without activation or migration. A clean detached-source rebuild reproduced all four assets byte-for-byte. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums; all 21 prior releases, 123 assets and 42 tag refs remain unchanged. Nineteen of 22 installable payloads are unchanged; the remaining changes are the Department and MMP packages and the reviewed four-line UI status fix. No DLL build, live/core/game/provider change or existing campaign access occurred. TEST2 is Stopped and its owned cluster/scratch are removed. This documentation completion leaves the source tag and assets immutable.

The five tabs cover Private Conversation, Mind Poisoning, Sworn & Scorned, Sealed Fates and Malpractice Makes Perfect. Controls depend on the installed owner's supported version, the current perspective and permissions. Unsupported source versions refuse access instead of guessing their contracts.

Private Conversation offers nearby eligible actor selection and its own armed text box through stock CHIM's public Papyrus route. The original Private Conversation input method remains available when the Department is disabled. Detectable duplicate-name ambiguity is refused; the stock router's final body selection is not an atomic identity guarantee.

This is a PRE-ALPHA for a disposable test profile, save and separate server/database. It has not been accepted in Skyrim. Browser, native contract and synthetic server checks cannot prove game focus, controller behavior, audio, final NPC delivery, transfers or save/load behavior.

## Published prealpha.22: Sealed Fates dev.27

Prealpha.22 adds exact Sealed Fates [dev.27](https://github.com/Francisco-boop-001/CHIM-SealedFates/releases/tag/correspondence-v0.1.0-dev.27), owner commit `d1eaf714a7661a1f785a4d8c2131c3565a6eddee`, through the existing Correspondence adapter. Its 19-file runtime closure advances only the owner `manifest.json` pin; the other 18 runtime pins retain their dev.26 hashes. The owner release's `lib/view.php` change is outside that runtime closure. The exact published prealpha.21 installable is the baseline. Only its 30-member Department DWPkg changes: the two version manifests, correspondence adapter and checksums. The other 21 installable payloads, including companion 11, UI, game assets and DLL, remain byte-identical; the Department `server/globals.php` connection guard is preserved. This update does not build a DLL.

The focused source/readiness checks cover dev.27 source identity and drift refusal, retained dev.26 behavior, pairing readiness and 75 protected source files. The builder requires their four hashes in one canonical source-bound `compatibility-checks.json`; it copies that receipt and fixed provenance into the proof ZIP, not raw evidence. Final package-consumer, clean rebuild and public-byte verification passed. Install the [regular prealpha.22 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.22/WorldOfDramaLlama-0.1.0-prealpha.22.zip) using **Replace** after quitting Skyrim, let CHIM synchronize, and check the MCM hotkey. No new HTTP, database, provider, live CHIM, owner-operation or Skyrim result is claimed. See the [dev.27 compatibility note](docs/DEV27-COMPATIBILITY.md), [build recipe](docs/BUILD.md), [verification record](docs/VERIFICATION.md) and [install guide](packaging/COMPANION-ONLY-TEST-PACKAGE.md).

Published [prealpha.22](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.22) at 2026-10-27T00:51:32Z from immutable source `2e0c5a42e3904a72e5382ff46fbbf90e6680a1cd` for exact Sealed Fates dev.27 (`d1eaf714a7661a1f785a4d8c2131c3565a6eddee`). Root verified the 19-file owner contract, retained26/25 controls, 12 historical maps, four capability gates and 75 protected sources. Package tests7/7, the changed Department archive through the unmodified CHIM validator (no activation), independent Git/archive audit and clean-source byte-identical rebuild passed. All22 installable members are accounted for, with21 payloads unchanged and only the four-file Department DWPkg delta; all236 public source files match Git. Installable619846bytes, SHA-256 `688c6bd761031902d5017a6593b2ff50e13a191f154d7950708adefdffe94bfd`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums; all20 prior releases,119assets and40tag refs remain unchanged. No DLL rebuild, WSL/database/CHIM HTTP/provider/game or installed/live/core operation occurred. This docs-only completion leaves the tag and assets immutable.

## Published prealpha.21: automatic connection with SHARMAT

Prealpha.21 is a server-only connection-ingress repair. Its begin/status route creates a pending claim; only a matching native `physics_raw|timestamp|gamets|dql_connect_v1:<uuid>:<sha256>` echo can approve it. The Department validates that reserved echo with its existing strict helper and terminates it before SHARMAT preprocessing. The isolated HTTP run completed pending-to-approved setup through actual CHIM main.php with frozen, unmodified SHARMAT present and no website approval. The candidate changes only the Department DWPkg relative to prealpha.20: the other 21 top-level installable payloads, including companion 11, UI and the prealpha.16 DLL, remain byte-identical. Existing owner adapters and pins inside the Department package remain unchanged. No CHIM core, `AIAgent.dll`, SHARMAT core or PCV companion change is included.

Root reviewed the LUNA/max changes and independently verified 64 ingress checks, 10 packaging checks, exact source readiness for all five current owners, and real unauthenticated, invalid-bearer and authenticated HTTP responses through the unchanged DLL validator (47 negative and 11 derived positive controls). The isolated database has minimal synthetic profile/runtime rows and PHP test mode; owner capabilities are false because complete owners are not staged in that HTTP fixture. This proves the connection boundary, not owner operations or Skyrim startup. Install [WorldOfDramaLlama-0.1.0-prealpha.21.zip](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.21/WorldOfDramaLlama-0.1.0-prealpha.21.zip) in MO2 using **Replace**, after quitting Skyrim. Let CHIM synchronize, then check/reassign the MCM hotkey and open the interface. Live, the running game and installed CHIM core were untouched.

Published [prealpha.21](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.21) at 2026-10-27T00:17:19Z from immutable source `b34c86f59d5cebc3de84a420c5f108b056e865e1`. Root verified 22 installable members with 21 unchanged payloads, the four-file Department DWPkg delta, all 231 public source members against Git, five proof members and all three bundled archives through the unmodified CHIM validator without activation. A clean detached-source rebuild reproduced all four assets byte for byte. Installable: 619778 bytes, SHA-256 `53cc3fcf7d625a8e2694a5ab857c39b488854d6060bcf87bf346fdc67a2081d0`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums; all 19 prior releases, 115 assets and 38 tag refs remain unchanged. Actual isolated HTTP/SHARMAT connection and unchanged DLL wire validation passed; five-owner compatibility is source/readiness evidence, not owner-operation or Skyrim acceptance. Live/core/running game were untouched and no DLL was rebuilt. TEST2 is Stopped and the owned cluster/scratch were removed. This docs-only completion leaves the immutable source tag and release assets unchanged.

## Published prealpha.20: paired PCV timeout repair

Install [WorldOfDramaLlama-0.1.0-prealpha.20.zip](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.20/WorldOfDramaLlama-0.1.0-prealpha.20.zip) in MO2 using **Replace**. For Private Conversation controls, also update its complete owner to [0.1.24](https://github.com/Francisco-boop-001/CHIM-PrivateConversation/releases/tag/private_conversation-v0.1.24). Companion11 is already bundled; keep one Department version enabled and let CHIM synchronize normally. The verified old backup is archived automatically. No browser approval or manual backup work is required.

Mind Poisoning 0.1.30, Sworn & Scorned 0.1.12, Sealed Fates dev.27 with retained maps, and Malpractice dev.3 remain compatible. Their adapters/pins, the UI and DLL are unchanged. See [pairing and proof limits](docs/PCV24-COMPATIBILITY.md), [install guide](packaging/COMPANION-ONLY-TEST-PACKAGE.md), [build recipe](docs/BUILD.md) and [verification](docs/VERIFICATION.md).

Published [prealpha.20](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.20) at 2026-10-26T20:53:15Z from immutable source `cc33082885aa938d588eeaf5462e67b557ab282e`, paired with PCV 0.1.24 at `ce0a998773237a9fc91f6914725a327d9e621718` and bundled PCV companion 11. Root verified 22 installable members with 20 unchanged payloads, 227 Git-matched public source files, all three new DWPkgs through the unmodified CHIM archive validator, and all four draft/anonymous-public asset downloads against local bytes, GitHub digests and GNU checksums. Installable: 618763 bytes, SHA-256 `2a60c5ac9d012c7ee30d6286b876ec3d117566ea1374ff2e9801bed34416b720`. All 18 prior releases, 111 assets and 36 tag refs remain unchanged. This docs-only completion leaves the tag and assets immutable.

## Published prealpha.18 maintainer fixes

Prealpha.18 resolves the selected prealpha.17 maintainer findings in the UI and server source. Its deterministic package contract starts from the exact published prealpha.17 archive (SHA-256 `0ba15af00904aa776c8186064d15d72608a8aeccd34a0aa70023be3857354197`): only `app.js`, the Department DWPkg, and the PCV companion DWPkg advance. The PCV companion becomes prealpha.10; the Department package becomes prealpha.18. The other 19 of 22 installable member payloads, including the native DLL (SHA-256 `bb901e6e423c19f63eb804f8303012dbfd8f759274ad719d31969076218cb6ef`), are retained byte-for-byte; ZIP entry timestamps are regenerated for the release. Published [prealpha.18](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.18) at 2026-10-26T18:06:34Z from immutable source `b0c577cb8db58e7453cd7b4819c5c437849b79b2`. Root verified 22 installable members (19 unchanged payloads), all 210 source files against Git blobs, and all three bundled DWPkgs through the unmodified official CHIM archive validator without activation or migration. Installable: 617088 bytes, SHA-256 `24c558a938db919fc39ac5b16ca0a15e46738b0d9d82e4332c6711f3c6c0bd02`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums. All 16 previous releases, 103 assets and 32 tag refs remain unchanged. The unchanged DLL pure-validator checks remain distinct from Skyrim startup. This docs-only completion does not alter the immutable tag or assets.

The focused evidence includes UI startup 28/28, UI behavior 51/51, bounded PostgreSQL reads 11/11, the real PCV adapter PostgreSQL probe 5/5, and overlay upgrade 7/7. The PostgreSQL runs used a fresh private test cluster with PostgreSQL 15.14 and PHP 8.2.35; production PostgreSQL version and behavior remain unknown. The supplied 3.4.2 branch snapshot (`d3945ecb65d4338a63978c81c3d9b09a936da585`) is explicitly refused: its `main.php` SHA-256 `ef2ff9a50203820ca5416f334504f352793ee5413053e3b7beee1a222c8e721b` differs from the accepted LF pin `3619049e6d54493a77b19c09f8b70420e3c35427545a8bb6e95e93c6fe57ebac` and CRLF pin `9686a446bb4a2e2c02def2b59c87190734b30ba4382781bd71ea0df96baf6ff9`. That branch snapshot is not an immutable stable installer, so no installed 3.4.2 compatibility claim is made. See the [current verification record](docs/VERIFICATION.md); the four maintainer audit documents preserve the historical prealpha.17 review inputs, findings, coverage, contracts, and source-only limits.

## Published prealpha.19 Sealed Fates dev.26 support

Prealpha.19 adds the exact Sealed Fates [dev.26](https://github.com/Francisco-boop-001/CHIM-SealedFates/releases/tag/correspondence-v0.1.0-dev.26) source, commit `7fd78802348d5ee7dabee9506ff6ede1c25c0657`, through the existing correspondence adapter. The owner manifest is pinned at SHA-256 `bee3cd6fea49e49c5e631d8da86073c02d2c931100a4da942c42d4488ce2e0f8`; the 19-file runtime closure advances only `manifest.json` and `lib/companion.php`. The package builder starts from the exact published prealpha.18 installable (SHA-256 `24c558a938db919fc39ac5b16ca0a15e46738b0d9d82e4332c6711f3c6c0bd02`) and replaces only the Department DWPkg. Its only changed files are the two manifests, correspondence adapter, and regenerated checksums. The other 21 installable members, including the UI, PCV companion and native DLL, remain byte-identical; this update does not build a DLL.

Published [prealpha.19](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.19) from immutable source `138f6d19acc5b4751af16c67b276949e6169c02c`; exact source/package, actual archive-consumer and anonymous public-byte checks passed. The dev.26 owner release's newer polling/lock runtime proof remains unperformed; package checks do not establish a database, live CHIM, HTTP/provider or Skyrim result. See the [dev.26 compatibility note](docs/DEV26-COMPATIBILITY.md), [build recipe](docs/BUILD.md) and [verification record](docs/VERIFICATION.md).

## Requirements

Skyrim SE/AE, matching SKSE64 and Address Library, PRISMA UI with its V1 API, SkyUI, CHIM, and the supported complete owner plugin releases. VR is not a supported build target. Install the owner plugins' own required game components as well.

The masterless ESP is ESL-flagged: **one light-plugin slot, no full-plugin slot**. This is not a zero-slot mod. Historical prealpha.4 supported exact Sealed Fates dev.14–18 and dev.20; the current matrix is listed below. Dev.18 requires serialized restore/init as described in [dev.18 compatibility](docs/DEV18-COMPATIBILITY.md); the separately verified [dev.20 pairing](docs/DEV20-COMPATIBILITY.md) covers controlled restore overlap. Prealpha.3 remains limited to dev.14–18. The complete Sealed Fates owner remains a separate dependency; dev.19 is not a supported pairing.

The [prealpha.5 download](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.5) additionally accepts exact [Sealed Fates dev.21](https://github.com/Francisco-boop-001/CHIM-SealedFates/releases/tag/correspondence-v0.1.0-dev.21), source `bec4066b509361489daf12c59a882b6c426b8460`, through the existing dev.20 capability paths. This is a server-adapter pin update: its game/DLL and notices archives are reused byte-for-byte from prealpha.4. The focused source/readiness check covers the new pairing and drift refusal; this release adds package verification, not a new PostgreSQL or Skyrim acceptance result. Prealpha.4 remains unchanged and refuses dev.21. See [the pairing check](docs/PAIRING-CHECK.md).

Prealpha.6 was a source/package-only update from prealpha.5 for exact Mind Poisoning 0.1.30. At that release, only the MP adapter changed; PCV 0.1.22, SAS 0.1.11 and Sealed Fates dev.21 remained pinned. That matrix was superseded by prealpha.7 below. Its source-readiness probe did not establish database, HTTP, provider, native or Skyrim proof; the earlier candidate remains immutable.

## Published prealpha.16 bootstrap-validator fix

Prealpha.16 carries the native bootstrap validator fix and a matching UI error for a rejected Department server reply. The release builder's contract starts from the exact published prealpha.15 installable archive (SHA-256 `89675842fffde483998f7f127d6276841c461283ecb228de08cfb0e5954d2b09`), permits changes only to `WorldOfDramaLlama.dll` and `app.js`, and requires all three server packages to remain byte-for-byte identical. This preserves the existing owner pins, including Sealed Fates dev.24 and dev.23, and the original Private Conversation fallback. The server package remains prealpha.15.

Root's isolated final-DLL run passed the production validator against four serialized bootstrap fixtures generated through isolated PHP `qd_api_handle` calls: all four fixtures were accepted, 51 malformed/authentication/schema/echo/size cases were rejected, and 11 derived positive controls covered all five capability booleans. The tested DLL SHA-256 is `bb901e6e423c19f63eb804f8303012dbfd8f759274ad719d31969076218cb6ef`; the fixture SHA-256 is `0f576a631edad9ceb193e7f90d49c1afe831510e63307eb451af337462544265`. The native host build passed all six CTest targets. The DLL was loaded in an isolated Python child through its pure validator export; `SKSEPlugin_Load` was not called. No HTTP, live CHIM/database, provider or Skyrim acceptance follows from these checks. Published [prealpha.16](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.16) from frozen source `7aa6ec0033cfb72983c2235fea7ee929b5644d5c`. Root independently audited all22 installable members (only DLL/app.js changed),199 committed source files and six proof records. Draft and anonymous public downloads match the reviewed bytes, GitHub digests and GNU checksums. The installable SHA-256 is `5de96da71a044496d8d9e767165ef460c82725e708ba7920b40eebcededb30c1`. All14 earlier releases and95 assets remain unchanged.

## Published prealpha.17 Sealed Fates dev.25 support

Prealpha.17 adds exact Sealed Fates [dev.25](https://github.com/Francisco-boop-001/CHIM-SealedFates/releases/tag/correspondence-v0.1.0-dev.25), source `a28cb8333582c59a92c25f67f72073899cd0e63c`, through the existing correspondence adapter. Its package contract starts from the exact prealpha.16 installable archive above: only the Department DWPkg is replaced, and that package may change only its two manifests, correspondence adapter, and regenerated checksums. The owner map retains all 18 dev.24 execution-file pins while advancing the manifest pin. The DLL, UI, notices, PCV/MMP packages and all other installable members remain prealpha.16 bytes. This is a server pairing update; it adds no DLL compilation or runtime acceptance. See the [dev.25 compatibility note](docs/DEV25-COMPATIBILITY.md) for the source boundary and evidence limits.

Published [prealpha.17](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.17) at2026-10-26T10:19:04Z from immutable source `b70a2951453d5c94f371a90bbed9876c5db11689`. Root verified22 installable members with21 unchanged,202 Git-matched source files, both proof records and the29-member Department DWPkg checksum closure. Only its manifests, correspondence adapter and checksums changed. Installable614946bytes SHA256 `0ba15af00904aa776c8186064d15d72608a8aeccd34a0aa70023be3857354197`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums. All15 previous releases,99 assets and30 tag refs remain unchanged. The unchanged native DLL retains prealpha.16 bytes and its historical proof; this update adds no Skyrim, provider, HTTP or database acceptance.

## Published prealpha.15 reference

Prealpha.15 adds exact [Sealed Fates dev.24](https://github.com/Francisco-boop-001/CHIM-SealedFates/releases/tag/correspondence-v0.1.0-dev.24) alongside the retained dev.23 pin. Private Conversation 0.1.23, Mind Poisoning 0.1.30, Sworn & Scorned 0.1.12, and Malpractice Makes Perfect dev.3 remain supported. The owner source and focused evidence are recorded in [the dev.24 compatibility note](docs/DEV24-COMPATIBILITY.md) and [pairing record](docs/PAIRING-CHECK.md).

Automatic companion letters remain managed by Sealed Fates. Their status distinguishes scheduler ownership and operator closure; uncertain delivery stays locked, and checking status never resends a letter. NPC companion opt-in does not disable ordinary NPC-authored or signed, player-funded letters and gifts. The historical [dev.23 acceptance record](docs/DEV23-COMPATIBILITY.md) remains evidence for dev.23 only; its 38 PostgreSQL case groups are not dev.24 proof.

The prealpha.15 package contract starts from the exact published prealpha.14 archive (SHA-256 `1a68afa602760860e9a7b9be5c1b234264b9668f340367b5f0f1f7f90be529a6`). The builder replaces only the Department DWPkg; the other 21 archive members, including the DLL, UI, PCV and Malpractice packages, remain byte-identical. The Department package changes its version manifests, correspondence adapter and checksum file. The source archive and compact compatibility proof are separate developer assets, not MO2 mods.

Malpractice keeps draft/review/selective apply/undo of NPC profiles, separate fictional beliefs and its explicit `brainwash` permission. Its standalone web editor opens directly, without a separate plugin login, password file or CLI setup; session-bound CSRF and exact-origin checks remain required for web requests.

Opening the game UI starts the local companion handshake before CHIM setup. The UI identifies local startup separately from server connection status, and a missing bridge eventually points to `WorldOfDramaLlama.log`. Repeated initialization of the active view is acknowledged without restarting bootstrap or replaying an operation. CHIM connection setup remains automatic after initialization. CHIM also prepares the seven-file PCV compatibility overlay when it finds the complete supported PCV owner release; the original PCV input path remains available when the Department companion is disabled.

This remains a TEST PRE-ALPHA. Focused dev.24 source-contract, dev.23 regression, pairing-readiness and protected-payload checks passed. PHP source/projection checks use isolated fixtures; no dev.24 PostgreSQL, HTTP/provider, actual CHIM-server or Skyrim run is claimed. The dev.23 direct PHP/PostgreSQL run remains historical dev.23 evidence. Browser, Ultralight and host tests do not establish Skyrim acceptance. Actual game focus, controller input, audio, physical transfers and save/load still need acceptance.

## Installation and connection

Install the [prealpha.19 ZIP](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/download/v0.1.0-prealpha.19/WorldOfDramaLlama-0.1.0-prealpha.19.zip) through MO2 as an ordinary mod. Choose **Replace**, disable any retained older mod, and confirm only one Department and one PCV companion DWPkg version is visible to CHIM. The source ZIP, maintenance-proof ZIP and SHA256SUMS.txt are separate review files; do not install them in MO2. Enable the MO2 mod with its required Skyrim/SKSE, Address Library, PRISMA UI, SkyUI, CHIM, and owner-plugin requirements. Run CHIM's normal game/plugin synchronization so it detects the bundled server packages, then open the Department UI in Skyrim. Connection setup starts automatically after the local bridge initializes; no browser step, copied token, or manual INI edit is part of normal setup. If the bridge does not start, reopen the game interface and check `WorldOfDramaLlama.log`; if CHIM cannot confirm the connection after startup, use **Retry connection** in the UI. The package has no `AIAgent.dll` and does not patch CHIM core.

The native mod derives the server destination from CHIM's startup configuration and stores the stable connection credential in Windows Credential Manager. The shipped `WorldOfDramaLlama.ini` keeps `BaseUrl` and `PairToken` blank. Install the complete supported PCV 0.1.23 owner plugin separately. CHIM applies the Department's pinned seven-file PCV overlay automatically only when the installed owner files match the supported source; a mismatch leaves the owner files untouched and the other Department tabs available. See the [install-and-use guide](packaging/COMPANION-ONLY-TEST-PACKAGE.md) for the supported test setup.

When CHIM's `AIAgent.ini` is absent, the native mod uses CHIM's pinned local discovery request and matching default. This is a one-time source-equivalent startup snapshot: CHIM exposes no public getter for its already-cached destination. A present but malformed or incompatible `AIAgent.ini` is refused rather than bypassed. Restart Skyrim after changing CHIM's endpoint. Plain HTTP is accepted only for the exact CHIM-derived destination and provides no confidentiality from other systems on that network; use a trusted network.

Send once. If a write or text send becomes uncertain, use its status/reconciliation control and the [state recovery policy](docs/STATE-RECOVERY-POLICY.md). Do not resend it or delete its state to remove a lock. A consumed text token records acceptance by the PCV route, not audible delivery. Durable replay protection means private server history grows and needs disk monitoring.

Sealed Fates retains up to three unresolved letter IDs. New letter / discard draft clears the editor while preserving those IDs for reconciliation. It refuses the same writer/recipient/text while unresolved and serializes letters carrying items or gold. A missing receipt never authorizes resend. These local guards survive ordinary view reopen, not a full UI/process restart; preserve uncertain server state.

Use only the test distribution. Keep the live profile, shared CHIM files and live server untouched.

## Source and evidence

The [public Git repository](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions) is the source of truth. Use `main` for current development and an immutable release tag for reproducing a downloaded candidate. Named Git worktrees are isolated checkouts of that same repository; use `git worktree list` to identify them. The earlier unpublished `CHIM-DramaLlama-Interface/implementation` tree is a historical snapshot, not a current build source. Historical receipts and frozen inputs remain evidence for the revisions they name.

This repository contains the reviewed companion source projection and reproducible build instructions. Third-party dependencies are acquired separately at pinned identities; their notices accompany the release. Historical experimental client replacements, raw private evidence, credentials and server state do not belong in this repository.

Release verification distinguishes source/build/package identity, synthetic behavior and pending gameplay acceptance. Read the [verification record and known limitations](docs/VERIFICATION.md) before testing.
