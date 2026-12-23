## Department alpha.7 for patched CHIM 3.5.3

- [x] Start from the published Alpha.6 commit in a dedicated worktree.
- [x] Reproduce the refusal with the exact patch in disposable TEST and review the admission design.
- [x] Accept the reviewed patch and benign source formatting. Keep the existing owner checks and reject other code changes.
- [x] Verify all five integrations without Playthrough Saves using the packaged server. Check that the Skyrim DLL is byte-identical.
- [x] Independently review the implementation, package and CHIM discovery and sync behavior.

### Review

The test reconstructed the patched CHIM entry file with SHA-256 75647e61…f0030 from stock 3.5.3. The source guard retains the existing exact pins and adds closed PHP token fingerprints for stock 3.5.2/3.5.3 and the reviewed idle-routing patch. Reformatting those sources can change the line numbers in CHIM diagnostic logs.

The exact package enabled all five tabs both without CHIM metadata and with a settings-only catalog. Disposable PostgreSQL exercised PCV arm and single consumption, Mind Poisoning relationship history, the Sworn & Scorned ledger, Sealed Fates queue and mailbox reads, and Malpractice manual draft, apply and undo. The unchanged DLL accepted the actual preauthorization and authenticated bootstrap responses in its standalone validator. Windows filesystem substitutions were limited to the disposable operation fixture. Skyrim playback and physical letter delivery remain unverified.

## Department alpha.6 for CHIM 3.5.3

- [x] Isolate the verified public Alpha.5 base.
- [x] Review stock 3.5.3 scope, recovery, and plugin contracts with Astra.
- [x] Admit exact stock 3.5.3 and support ordinary CHIM without a Playthrough Save.
- [x] Run current owner operations and bootstrap in disposable TEST. Verify pending and managed save isolation.
- [x] Review the final code and verify the candidate packages and their Skyrim DLL.

Use stock CHIM files and owner releases. TEST uses disposable databases and synthetic actors.

### Review

GPT-6-LUNA implemented the exact 3.5.3 server admission and the scoped path for ordinary Skyrim saves. The separately versioned Malpractice component uses the same verified scope in Department and retains exact stock 3.5.2 admission. Astra rechecked the corrections for catalog relation types, waiting managed sessions, dual stock pins, and owner package reproducibility.

The exact packaged server authenticated all five integrations with both absent metadata and a stock settings-only catalog. Actual TEST operations covered PCV arm, send, and replay refusal, Mind Poisoning relationship evidence, Sworn & Scorned grievance history, Sealed Fates read and saved queue, and Malpractice manual apply and undo. Managed and partial-catalog refusals and the existing DLL handshake passed. The PCV lifecycle fixture models Windows-only file semantics in its scratch stage. Skyrim playback and in-game letter delivery remain unverified.

## Department alpha.5 for CHIM 3.5.2

- [x] Confirm the public alpha.3 base and isolate a new worktree.
- [x] Verify the stock 3.5.2 request and save-scope contracts. Review the design adversarially.
- [x] Carry forward the verified Sealed Fates dev.37 integration and update Department for 3.5.2.
- [x] Exercise Private Conversation and all five capabilities with the packaged server and existing DLL in TEST.
- [x] Review the final diff and verify the packaged ZIP, catalog archive, and repeat sync.

Use an isolated copy of stock CHIM 3.5.2 and packaged owner code. Keep release and TEST work out of the live server and installed Skyrim.

### Review

GPT-6-LUNA implemented the exact stock main.php pins and kept prior pins. Adversarial review checked the request order and save-scope boundaries. TEST checked pre-authentication and authenticated DLL bootstrap, PCV arm and consumed send, repeat-send refusal, all five owner capabilities, and repeat package sync without a duplicate. The scene test used a disposable PostgreSQL cluster and CLI-only Windows filesystem adjustments in its scratch stage. Gameplay playback remains unverified.

A stock server can lack the save catalog until CHIM initializes it. That pre-existing bootstrap limitation is documented. Stock CHIM 3.5.2 also owns which nearby witnesses it records after speech playback.

# Department dev.18 candidate

Goal: publish a separate TEST-only companion candidate with exact Sealed Fates dev.18 restore fencing and signed-unknown handling. Preserve CHIM core, AIAgent.dll, live data, the original PCV fallback and prealpha.1.

- [x] Pin the public owner dependency and stock core; document the owner overlapping-init limitation.
- [x] Delegate product fixes to GPT-6-LUNA/max agents; root reviews callers, source identity, restore authority, commit ordering and cleanup.
- [x] Pass focused host checks and review the isolated harness; preserve failed preflight evidence.
- [x] Execute and independently review the fresh TEST PostgreSQL/facade run, source preservation and owned cleanup.
- [x] Bind unchanged native/UI/PCV evidence, finalize the verification record, build and independently audit new archives.
- [x] Commit, push, publish a new prerelease and verify anonymous public downloads against the frozen inputs.

## Review

Product changes are limited to the correspondence adapter and dedicated correspondence helpers. Root review fixed a source-version downgrade and required effective failure injection, row fingerprints, actual lock observations and durable journal evidence. Failed launcher, environment, path-mapping and argument-parser attempts are preserved with their exact inputs. The first private PostgreSQL run passed 162 foundation assertions and all focused Linux probes, then stopped before scenario execution because of an unused CLI option. Its owned PostgreSQL/TEST cleanup and source/protected-state checks passed. The parser and unprivileged namespace-marker guard are fixed; full scenario acceptance and publication remain pending.

Run 6 reproduced a dev.18 compose deadlock: a context assertion reacquired the state lock already held by its caller. Luna moved the fenced preflight before that lock; root reviewed the minimal change and reran all six focused host probes successfully. The failed run also exposed a PostgreSQL log delimiter error, stale activity observations and orphaned PHP children after harness timeouts. It was intentionally stopped after 21 cases; source preservation, owned PostgreSQL shutdown and protected-state checks passed. A follow-up process probe briefly restarted TEST and then auto-stopped; the final stopped state was verified before handing TEST to Sealed Fates. The corrected harness and fresh 27-case acceptance remain pending.

The exact dev.18 owner can erase a newer pending marker during overlapping initialization. This external defect remains documented: serialize restore/init in TEST; no overlapping-init certification or dev.19 compatibility is claimed. Native/UI and the earlier stock PCV route are reused only after input/body/asset hash checks. No Skyrim or physical-transfer acceptance is inferred.

Run 7 stopped at the process-group self-test; an exited/absent-group observation race was corrected, then three isolated process-only probes and run 8's full process self-test passed. Run 8 executed all 27 facade cases: 23 passed. The remaining cases exposed invalid presence setup, a missing core bootstrap in the receipt helper and incorrect accounting of a rolled-back event anchor. Its complete source, SQL/API/journal evidence and failed summary are preserved; source postchecks, owned PostgreSQL stop, TEST stop and protected baselines passed. These failures are not accepted as a green integration result.


Before run 9, root corrected a launcher argument: LeaseReceipt requires the coordination label, while the coordination JSON lives at the launcher's fixed path. The wrong argument was refused before creating a run or starting WSL; its separate output is retained. The final binding changes exactly six entries: two test helpers in both server/test projections, the scenario driver and the renderer preflight. Product adapter/core/owner bytes remain unchanged from run 8.


Run 9 passed all nine prechecks and 25/27 facade cases. Normal compose, reconciliation and no-resend passed. The two owner-accepted signed-unknown cases exposed a real adapter defect: physical-form lookup constructed an uninitialized owner store, which began a nested read transaction and rolled back the caller's snapshot before validation returned unknown. Its raw SQL and failed result are preserved. Full source postchecks, PostgreSQL stop, TEST stop and protected-state checks passed. A SELECT-only lookup correction and transaction-boundary regression are required before acceptance.


## Accepted run and release checkpoint

Run 20261021T135003Z-9fa7580a passed ten prechecks (including 162 foundation assertions) and all 27 PostgreSQL/facade cases. Root independently parsed both signed-unknown SQL traces, checked mapping inside a single read transaction, no reconcile mutation SQL, all 27 trace hashes, and the no-resend result. The initial root comparison of whole-case snapshots was too broad: those cases intentionally compose and seed a receipt first; per-reconcile row equality is checked inside the executed harness and independently supported by the SQL trace. Root also reproduced the old snapshot-loss behavior and verified the fixed refusal before COMMIT. Seven focused host probes and 42 PHP syntax checks passed.

Final source checks, owned PostgreSQL stop, TEST stop and protected-state checks passed at 2026-10-21T13:59:59Z. Other running distros remained unchanged. TEST was explicitly released to Sealed Fates before packaging; no further Department runtime is queued. Native/UI/PCV and journal evidence is reused only after current input hashes match. Root audit found no remaining blocker within exact dev.18 serialized-init TEST scope; Skyrim and broad coexistence remain pending.

This source snapshot is the pre-publication checkpoint. The archive audit, commit/push, publication and anonymous download checks must finish before the final hand-off; the release tag will retain its frozen source identity.

## Publication completed

Published [v0.1.0-prealpha.2](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.2) at source commit ec6868073f66721050fad3781a8268cbb85fd2df. The independent archive audit passed: 118 frozen inputs, 113 canonical source files, 9 game files, 24 server files and 7 notices. All 113 Git index blobs matched the frozen source before commit. Ten authenticated draft downloads matched before publication; ten anonymous public downloads, all five gate receipts, all nine checksum entries and all 113 tagged GitHub source files matched afterward. The prior release tag and ten assets are unchanged.

This documentation-only follow-up records completion without moving the frozen release tag or replacing any asset. The release source retains its explicit pre-publication checkpoint. Local dist/evidence directories remain untracked verification artifacts. No Department runtime is queued; Skyrim checks remain for the user in an isolated TEST profile/save/server.

## Critique 3 fixes: prealpha.3

Goal: clarify the authoritative repository, publish portable LF checksums, and allow a distinct letter draft while keeping every unresolved operation available for same-ID reconciliation. Preserve all server/native replay rules, exact dev.18 pairing, CHIM core, installed game and live server. Earlier releases remain immutable.

- [x] Clarify source authority; fast-forward the clean primary checkout and mark the older implementation snapshot historical.
- [x] Luna/max: implement a bounded unresolved-letter UI, explicit unresolved-not-found messaging and discriminating regressions.
- [x] Luna/max: add a minimal LF checksum writer and a real GNU consumer check.
- [x] Root review code/callers, run browser/interaction/visual checks and confirm unchanged native/server replay inputs against accepted evidence.
- [x] Update verification/recovery docs and explicit allowlist; freeze, build and independently audit a new candidate.
- [x] Commit, push, publish prealpha.3, verify anonymous downloads with ordinary sha256sum, synchronize the clean primary checkout and finalize the review.

Ownership: letter_recovery owns UI and its browser tests; checksum_fix owns the checksum helper/test and BUILD usage; replay_review reads the existing native/server contract. Root owns source authority, task records, independent review/execution, evidence, packaging and publication. No implementation conflict or backend change is intended. No WSL runtime is needed unless a newly discovered changed boundary requires it; TEST ownership must be coordinated before any start.

Success requires: earlier queued/unknown IDs remain reconcilable after another draft or send; not_found never clears uncertainty; no implicit resend; delayed replies cannot overwrite a different draft; auth loss removes private text without forgetting IDs; genuine authenticated scope change clears only that scope's local UI; bounded capacity refuses explicitly without eviction; GNU sha256sum verifies the untouched published checksum file.

Design review added two guards before implementation: refuse same writer/recipient/whitespace-normalized text even with new IDs/revisions/attachment choices; serialize transfer-bearing operations because current inventory checks do not reserve pending quantities. A bounded local fingerprint may over-refuse on collision and is never a crypto/privacy claim. No backend or native code change is needed. Root independently rehashed all 3,144 accepted server/core/owner/harness entries, 25 native inputs and five assets; all matched. The checksum self-check passed under root with the real GNU consumer, including exact anchors for trailing-newline rejection.

### Critique 3 review checkpoint

Root reviewed the final Luna UI/checksum diff and the independent replay contract review. All nine recorded review findings are addressed, including detached old replies, visible not_found at capacity and auth-negative bootstrap text erasure. Root executed 39/39 functional cases, one interaction case and 11 render captures; visual review includes four tabs, unresolved recovery and compact review. The new recovery case fails against prealpha.2. GNU checksum self-check passes; actual staged/public consumer verification remains required. No backend/native input changed and no WSL runtime was started. Archive/publication remain pending at this immutable source checkpoint.

### Critique 3 publication completed

Published [v0.1.0-prealpha.3](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.3) from frozen source 259d7b2ff4441d88e011be25a896468ea32edb42. Root archive audit passed: 120 inputs, 115 source files, 9 game files, 24 server files and 7 notices; all 115 Git index blobs matched the freeze. Ten authenticated draft downloads and ten anonymous public downloads match, five gate receipt hashes match, all 115 tagged GitHub source files match, and ordinary GNU sha256sum verifies all nine untouched LF checksum entries. Both earlier releases retain their original tag objects and ten asset identities. The clean primary checkout was fast-forwarded to the published source.

This documentation-only completion record does not move the release tag or replace frozen assets. No Department WSL session was started; native/server evidence was reused only after the 3,144 input and 25 native/five-asset rechecks. Protected AIAgent.dll and live VHD metadata match their baselines; live VHD contents were not read. Actual Skyrim acceptance remains pending, and exact dev.18 restore/init must remain serialized.

## Exact dev.20 companion candidate - prealpha.4 source checkpoint

- [x] Port exact source-pinned lifecycle and operator-close handling with Luna/max workers.
- [x] Add real PostgreSQL facade cases and a repeatable source pairing gate.
- [x] Root independently review, execute TEST-only checks and verify owned cleanup/protected roots.
- [x] Freeze and audit the private preparation candidate; preserve earlier releases and obtain independent source/behavior paired acceptance.
- [x] Complete the final source/package closure audit, commit, push, publish prealpha.4 and verify anonymous downloads.


First dev.20 run 20261021T195433Z-0f980029 executed all 33 cases, with 9 passing. Eleven prechecks passed. Root identified fixture errors: drift attempted to edit root-owned staged source as www-data; copied initialization/epoch-rotation omitted dev.20 matching pending sentinels. Root also found an undefined Department helper in the new close fixture and inconsistent boolean text projection. Failed source inputs and raw SQL/API evidence are preserved; source postchecks, owned PostgreSQL shutdown, TEST stop and protected baselines passed. Luna is correcting only fixture/setup code and strengthening the existing drift/close cases; no accepted pairing or product defect is inferred from this failed run.

Second dev.20 run 20261021T202839Z-e91e8656 passed 29/33 cases and all 11 prechecks. Remaining failures are fixture-only: dev20_restore_state cast PostgreSQL booleans to words while strict callers expected libpq f/t; the DDL case recreated an empty presence table before three positive compose cases. Root preserved all 55 inputs and exact 223e freeze after successful source postcheck, owned PG shutdown, TEST stop and protected-baseline checks. Luna is fixing representation and restoring exact fixture rows, with explicit owner-fixture refresh before positive sends. Dispatch, no-resend and read-only assertions remain strict; this run is not accepted.

Third dev.20 run 20261021T205512Z-85898b18 passed 30/33 and all 11 prechecks. Exact close-identity rejection now passes. Remaining failures are under read-only diagnosis: overlap child blocked in an eager fixture readiness call before init; close/long-detail cases reuse a signed-UNKNOWN physical-mapping oracle; forwarded compose may exceed the unchanged stock renderer geometry despite the2000-codepoint input bound. Frozen inputs and raw evidence are preserved; source postchecks, owned PG/TEST stop and protected baselines passed at 21:05:07Z. No production change or acceptance is inferred.

Fourth actual dev.20 run 20261021T213201Z-754ad897 passed 32/33 cases and all 11 prechecks. Restore overlap and close/pruned/mismatched-close/late-positive branches passed. Case32 queried a presumed operation_id column; the owner stores that field in its document JSON. Further review caught the distinction between client request IDs and owner operation UUIDs, plus the intentional detail-refusal rollback path. Frozen inputs and raw SQL/API evidence are preserved. Source postcheck, owned PostgreSQL/TEST shutdown and protected baselines passed at 21:41:40Z. Luna owns a narrow fixture correction; no accepted pairing or product defect is claimed.

Root accepted exact dev.20 run 20261021T215250Z-ed346ab8: 33/33 actual facade cases and 11/11 prechecks; independent raw SQL/source/cleanup review passed. All 139 owner source files and 53 preserved native/UI/PCV/generated inputs match. All four earlier failed fixture runs remain preserved. Paired review and private package audit remain separate final gates; no remote or Skyrim acceptance is claimed.

Prealpha.4 source checkpoint: the exact source/behavior pair passed independent Sealed Fates review. Root corrected a guide-heading encoding error found during final Git review. CRLF bytes remain intentional; per-call cr-at-eol permits those terminators while retaining real trailing-space checks. Fresh final freeze/archive/Git closure and public verification are pending; private preparation artifacts remain preserved.

### Dev.20 review

Luna/max implemented the bounded adapter and fixture changes. Root and Sealed Fates independently reviewed the exact runtime source and raw SQL; all 33 facade cases and 11 prechecks passed, including no-resend and signed-unknown refusal. Game files, native/UI/private route, CHIM core and live state remain unchanged. Four failed fixture runs are preserved. Final package/Git closure, publication and anonymous verification are the remaining gates at this source checkpoint.

### Prealpha.4 publication completed

Published [v0.1.0-prealpha.4](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.4) from frozen source 08680e31635a4ed91bd9efcb46d7d9b8f30d95e1 at 2026-10-21T22:34:20Z. Root archive/Git closure and independent Sealed Fates review passed: 128 sources, 133 inputs, five gates, 33 actual facade cases and 11 prechecks. All eleven anonymous asset downloads and 128 tagged source files match. Ordinary GNU checks pass all nine canonical entries and all four entries extracted from the public pairing sidecar. The three older tags and thirty assets are unchanged. Metadata checks used the authenticated GitHub CLI after the anonymous API rate limit; asset and source-archive downloads remained anonymous.

This documentation-only completion commit leaves the frozen tag and every published asset unchanged. Native/UI/private-route execution remains reused after input checks; actual Skyrim acceptance is pending. CHIM core, installed game and live server remain untouched. TEST and the owned PostgreSQL cluster were stopped; no further Department WSL run is queued.

## Sealed Fates dev.21 pin update

Goal: accept exact dev.21 sources through the existing dev.20 behavior paths, with no native/UI/core or owner changes. Reuse this idle worktree; no new artifact tree or WSL runtime.

- [x] Luna/max: add exact dev.21 closure pins and the three existing capability selections, plus one focused regression.
- [x] Root: review the complete small diff; verify exact source pairing, drift refusal, unchanged dev.20 acceptance and unsupported-version refusal.
- [x] Record verification limits and prepare the bounded source update for commit/push; no release repackaging.

### Review
Root compared all 26 owner server files against dev.20: only manifest.json and lib/offscreen.php changed. The unmodified adapter refused dev.21 with owner_version_unsupported. The updated adapter passed the focused dev21 source-contract regression, the unchanged dev20 source-contract control, and the real source-only pairing CLI (13/13 closure pins, all five readiness checks, no owner runtime/database/HTTP/Skyrim). The regression checks both changed-file drift refusals and unlisted dev.19/dev.22 capability/version refusal. Only the new exact source table and three existing capability selections change production behavior. README and pairing notes distinguish current main from the immutable prealpha.4 package. This is a source commit checkpoint; commit/push follows verification. No new artifact tree, WSL/runtime start, native build, owner/core/live change or installation occurred. Historical dev.20 behavior evidence is not a newly executed dev.21 PostgreSQL or gameplay result.

## Prealpha.5 dev.21 downloadable repack

- [x] Prepare the deterministic repack script and source checkpoint using public prealpha.4 inputs; archive construction follows this commit.
- [x] Root review: validate archive paths/member hashes, exact one-file server delta, unchanged game/DLL bytes and ordinary checksums; no broad suites or runtime starts.
- [x] Publish a new immutable pre-release, download its assets once and confirm hashes; leave earlier releases unchanged.

### Review
Source checkpoint: Luna/max implemented the bounded repack and root reviewed its complete data flow. Root caught and fixed the checksum asset-set split before execution. Exact committed blobs and the source allowlist gate the source archive; old component/member hashes gate reused input. Package execution, independent archive/checksum review and public verification follow this immutable source checkpoint. Publication is authorized; installation is not performed. Historical dev.20 runtime evidence remains historical.

### Publication completed

Published [v0.1.0-prealpha.5](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.5) from immutable source 2847e21541b7f241ee48c55ee441b12b82e46f39 at 2026-10-22T01:00:11Z. Root independently verified all 130 committed source files, 24 server members with only the correspondence adapter changed, nine unchanged game files/DLL, seven unchanged notices, and isolated historical evidence. Ordinary GNU sha256sum passed all nine entries. GitHub draft upload digests matched all ten assets, then one anonymous public download pass matched all ten assets and checksum entries. All four older releases and 41 asset identities/digests remain unchanged. GitHub draft metadata was read by release ID after its tag endpoint returned 404; no draft/upload was duplicated. No native/Papyrus recompilation, broad suite, WSL/server/database/provider start, installation, CHIM core or live change occurred. Package/publication evidence is in artifacts/department-prealpha5-dev21. This documentation-only completion record does not move the frozen release tag or modify any release asset.

## MP 0.1.30 pin and prealpha.6 package

Goal: replace only the exact MP source identity with reviewed 0.1.30, retaining PCV 0.1.22, S&S 0.1.11 and SF dev.21. Reuse prealpha.5 game/DLL/notices bytes, preserve fail-closed drift checks and publish a new immutable TEST-only pre-release. No WSL, compilation, core/live/installed changes or broad suite reruns.

- [x] Luna/max: update MP pins, focused source-contract probe and current package/docs.
- [x] Luna/max: adapt the existing deterministic repack for the MP-only delta.
- [x] Root: review complete diff, run narrow source readiness/drift and unchanged-owner checks, and record owner coordination.
- [x] Root: commit frozen source, build/audit exact archives and ordinary checksums, push/tag and publish.
- [x] Root: verify public downloads and prior release immutability; synchronize clean primary and finish review.

Scope: implementation workers own pins/test/docs and repack separately; root owns task records, independent verification, Git and publication. Known critique findings remain outside this compatibility update. Source-only proof must not be presented as new database or Skyrim acceptance.

### Review checkpoint

Root reviewed the complete MP production diff (version plus four changed hashes), the standalone source regression and deterministic repack changes. The new probe passed all seven exact pins and five checks: source acceptance, pure StoreDb reads/write refusal, old/unsupported version refusal and individual drift refusal for all seven files. The same probe against the unchanged prealpha.5 adapter refused MP0.1.30. The new adapter SHA-256 is a86e04435796400023b6f9d7aa484a6e1cda7a4005f11e795e58b9214f895f37.

MP, S&S and Sealed Fates owners reported no concrete new source-contract conflict. Root checked six exact S&S0.1.11 tag pins, thirteen SFdev.21 frozen pins, and all seven retained PCV0.1.22 companion-overlay pins. PCV stock files are intentionally different from the documented companion overlay; no stock-only pairing is claimed. Automatic approval review rejected messaging PCV, citing a restriction to leave PCV to its own task; its retained contract was checked locally. PCV0.1.23, S&S0.1.12 and SFdev.22 remain unpinned/refused. No compatibility claim is made for those newer versions.

The ten prealpha.5 base files match their published GitHub digests. Source/package proof remains separate from historical runtime receipts. Known critique defects remain unresolved. Frozen archive construction, independent checksum/member review, publication and public verification follow this source checkpoint. No WSL, database/server/provider/gameplay execution, installed modifications or CHIM core/live changes occurred.

### Prealpha.6 publication completed

Published [v0.1.0-prealpha.6](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.6) from immutable source 1c50d3eb9fd07ad8ebae95629964488bb315a29d at 2026-10-22T19:55:49Z. Root independently verified 131 clean Git source files, all 24 server members with only adapters/mp.php changed, nine byte-identical game files including the DLL, seven unchanged notices, and nine receipt members with historical evidence preserved. Ordinary GNU sha256sum passed all nine entries. All ten uploaded digests and ten anonymous public downloads match. Five earlier releases, 51 asset identities/digests and ten existing remote tag refs remain unchanged.

This documentation-only completion record does not move the frozen tag or change any asset. No DLL/Papyrus compilation, broad suite, WSL, server/database/provider/gameplay start, installation, CHIM core or live change occurred. MP0.1.30 is now the exact accepted MP identity; PCV0.1.22 with its documented companion overlay, S&S0.1.11 and SFdev.21 remain unchanged. Newer PCV0.1.23/S&S0.1.12/SFdev.22 are not accepted. Known critique defects remain; runtime/Skyrim acceptance is still pending. Evidence is in artifacts/department-prealpha6-mp30.

## Latest owner pairing: PCV0.1.23 / S&S0.1.12 / SFdev.22

Goal: support the three newly published exact owner versions while retaining MP0.1.30, companion-only design, original PCV fallback and fail-closed source identities. Use Luna/max implementation workers; root reviews, verifies, commits/pushes and publishes a new immutable TEST-only package. No CHIM core/live changes, broad suite churn or unneeded compilation.

- [x] Review exact immutable owner diffs; port PCV companion overlay and update adapter pin/capability selections only where necessary.
- [x] Run focused positive/refusal and changed-boundary compatibility checks; preserve historical/runtime proof limits.
- [x] Update deterministic package construction, source allowlist and user upgrade documentation for the actual server delta.
- [x] Root independently review and audit, freeze source, construct package, verify ordinary checksums and publish.
- [x] Verify anonymous downloads and previous release immutability; synchronize clean primary and record completion.

Scope: preserve prealpha.6 and earlier tags/assets, unresolved operation history, replay/restore protection, game files and fallback. A source pairing cannot establish Skyrim or new database behavior. The previously recorded critique defects are outside this compatibility update unless a changed owner boundary makes one necessary to solve here. Existing untracked dist/evidence trees are preserved.

### Compatibility review checkpoint

Root verified the three published immutable tag targets, reviewed the complete adapter changes and the stock-PCV0.1.23-to-Department overlay diff, and checked every PCV base/postimage hash against the immutable owner Git bytes. The original fallback, locked commit callbacks, token route, and new owner scene-recovery/wrap-up changes remain in the overlay; no CHIM core or native wire contract changes were made.

Focused host verification passed: PCV source/temporary-state receipt (7 pins/8 checks), actual owner callback/scene seam with mbstring, and presence-reader check; S&S0.1.12 source/reader/refusal receipt (6 pins); SFdev22 source pairing (13 pins/5 checks), capability/drift regression, and dev21 control. The new S&S probe initially misclassified two pinned pure helper files as runtime; the corrected helper graph and actual empty-ledger projection pass. The first PCV seam run lacked mbstring and refused its Unicode case; enabling the real extension passed. Failed runs are preserved. A reused 1,100-operation retention test was started inadvertently, then stopped as outside this change; it is not accepted as a passing check. Its single owned scratch directory was verified and removed. The missing historical installed-dev14-core adapter fixture was not fabricated or counted as passing.

Root inspected all changed PCV callback code and confirmed the three stock .23 owner changes are retained. The merged preprocessing file and the two mechanically updated PowerShell source maps parse without invoking builders/compilers. MP0.1.30 and native/UI inputs remain unchanged. S&S and SF owners report no new Department-facing contract issue. No WSL, database, HTTP/provider, installed-server or Skyrim execution occurred. Prior critique findings and runtime limits remain. Frozen archive audit and publication follow the final source checkpoint.

Final source checkpoint: root reviewed all production and packaging deltas, corrected the server manifest delta expectation before building, and ran a bounded in-memory repack gate self-check. All three false owner receipts and an adapter hash mismatch were refused. The explicit allowlist is 134 paths; stale .22 overlay copies are retired from current source while old tags remain immutable. The upgrade guide preserves separate verified stock .23 rollback copies. Archive construction/audit, commit push and public verification follow this checkpoint.

### Prealpha.7 publication completed

Published [v0.1.0-prealpha.7](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.7) from immutable source 56368f42590894388f7151405fe74429af9ff358 at 2026-10-22T20:42:52Z. Root independently checked all 134 committed source files, all 24 server members, the exact nine changed/one added/one removed server delta, all 14 receipt members, nine unchanged game files/DLL and seven unchanged notices. MP0.1.30 remains byte-identical. Ordinary GNU sha256sum passed all nine entries; all ten uploaded digests and all ten anonymous public downloads matched. Six earlier releases' 61 assets and twelve prior remote tag refs remain unchanged.

Two older release descriptions showed dash-to-replacement-character text drift during the final comparison; that metadata was not edited by this task, and no blanket body-immutability claim is made. The first API list after draft creation was briefly stale; the existing single draft was resolved by ID without recreating it or duplicating assets. Evidence is in artifacts/department-prealpha7-owners, including the preserved failed/prerequisite runs and stopped-retention cleanup record.

This documentation-only completion record does not move the release tag or change any asset. The supported matrix is PCV0.1.23 with the matched seven-file overlay, MP0.1.30, S&S0.1.12 and SFdev.22 (earlier supported SF pins retained). The original PCV fallback and owner .23 fixes are preserved. No DLL/Papyrus/UI compilation, WSL/server/database/provider/gameplay start, installation, CHIM core or live change occurred. Focused source/temporary-state checks establish the reviewed compatibility boundary, not Skyrim or physical-transfer acceptance. Previously recorded critique defects remain outside this update.

## Install-and-use onboarding correction — 2026-10-23

Goal: ordinary game-mod plus CHIM server-plugin installation must connect without Linux commands, worker environment setup, or manually copying pairing tokens. Preserve companion-only ownership, original PCV fallback, private operation replay/restore fences, and all live/core files. Reuse existing development worktree; preserve its untracked dist/evidence.

- [x] Verify actual CHIM endpoint, authorization, plugin-install and private storage extension points from pinned source.
- [x] Record the smallest complete connection/setup design and exact changed contracts before coding.
- [x] Delegate implementation and focused behavioral regressions to GPT-6-LUNA/max workers with separate file ownership.
- [x] Independently review native/server/UI/package integration and verify a fresh-install scenario in isolated workspace/TEST only.
- [x] Produce the corrected installable candidate and a short user guide; distinguish package/automated checks from Skyrim acceptance.

Review: investigation in progress. Current live game reports successful MCM registration and view rendering, but the shipped blank companion configuration blocks all backend requests. No live server request or change is authorized. Do not repair usability by issuing anonymous mutation credentials or weakening replay/restore authority.
Onboarding execution ledger: native endpoint/trust implementation and pairing are owned by /root/onboarding_native; server/default storage/approval/setup by /root/onboarding_server; game UI diagnostics and Connect controls by /root/onboarding_package, all GPT-6-LUNA/max. Root reviewed the initial UI error fix and requested preserving generic non-bootstrap timeout messages and clearing old failures on successful rebootstrap. The first UI regression run reproduced the two intended failures; after the minimal fix all 42 cases passed with the existing native refusal fixture. Root reviewed endpoint-bound HTTP changes and required arbitrary configured CHIM installation paths, not a hardcoded HerikaServer folder. Protocol was narrowed so claimId stays native-only. Ruling: use stable core data/questionable_decisions-private guarded storage rather than extension mutable paths, because the actual core installer copies mutable paths during activation and could split active locks. No live/backend/game installation changes.
Onboarding integration review (in progress): UI suite reached 49/49 after plain-language refinements; mock screenshots are evidence/dev20-connection-onboarding/pending.png and setup-required.png. Root inspected both earlier screenshots and required removing developer-style authentication/operator terminology. UI/package worker now additionally owns only server/lib/overlay_setup.php and server/tests/onboarding/overlay.php; backend worker retains other server/** files and server/index.php. Native-only claimId contract is fixed. Root caught and reproduced a malformed PHP origin regex; backend fixed it and root independently passed actual same-origin/foreign-port/malformed-host checks with warnings promoted to exceptions. Root caught server begin returning approvalPath for approved/expired, conflicting with strict native parser; producer is fixed, actual PHP wire fixtures (beginPending/beginApproved/beginExpired/statusApproved) and native optional fixture consumption are being added. Root required webRoot default to actual trusted DOCUMENT_ROOT, rather than narrower CHIM root, while protecting alias-served core files. Native must block only actual HTTP writes, not retained unknown operations, during reconnect; preserve history and same bearer/pairId. Explicit endpoint derivation/trust slice is implemented; CHIM no-INI proxy/default discovery still needs completion before install-and-use acceptance. New native protocol target raises CTest count from four to five. No new DLL build, archive, commit, installation or publication has occurred yet. All work remains in the isolated checkout; live/core are untouched.

Independent checkpoint: root reran the actual PHP onboarding test (88 checks), emitted real begin/status wire responses to the isolated prealpha8 artifact directory, and independently passed the loopback guarded-private-file HTTP404 probe. Root ran all 49 browser UI cases using the existing C++ refusal fixture and inspected the updated pending-approval screenshot; both passed. Root caught two more integration faults before building: successful approval hid the optional PCV setup form, and absent-INI discovery was not yet carried through bootstrap/companion dispatch trust. Both are assigned back to their Luna/max owners; native review also caught its missing direct ConnectionProtocol header. No live HTTP requests or installed file changes.
Independent integration review: the successful-approval response now retains the PCV setup form using the freshly rotated CSRF, and root reran all 97 server onboarding checks successfully. Root independently reran the five real-overlay fixture cases; fresh installation, idempotent retry with unchanged backup, already-enabled detection, drift/missing-stage refusal, and injected mid-write rollback all passed. Root reviewed the corrected lock/rollback order and OPcache invalidation. Native 5/5 fixture-backed host tests passed; final DLL build started against pinned cached dependencies only. Root spotted and the native worker fixed one local array/template compile mismatch before Plugin.cpp compilation. That correction is tracked as a source-freeze delta; package acceptance must compare the final source to the compiled inputs. Live/core/game installs remain untouched.
Source freeze checkpoint: root independently passed 97 server onboarding checks, five overlay install/refusal/rollback cases, 49 browser cases and eight packaging regressions. The rebuilt native suite passed 5/5 with actual PHP wire fixtures; final DLL is 737280 bytes, SHA-256 8c65d467cc3a733af204bb529f31ac5dec94b04ed4889f098069ad1b27bcb32f. Full compilation exposed two missing MAXULONG constants after root's earlier array fix; Luna replaced them with numeric_limits and only the failed plugin target was rebuilt using the same dependency outputs. The unchanged original receipt phase verified the actual pinned compiler/SDK and five-test result. Root checked expected SKSE exports, Windows/runtime imports, path-scan absence and byte-identical regenerated UI refusal fixture. A second read-only Luna review found no remaining concrete native onboarding blocker. The exact frozen source is committed next solely so the deterministic builder can consume Git blobs; actual core-package activation, archive audit, public publication and Skyrim acceptance are not claimed by this checkpoint.

### Onboarding candidate review and publication completed

Published v0.1.0-prealpha.8 at 2026-10-23T11:52:09Z, release ID 421782612, frozen source c3d5e8cee660a9596f28917f12d7df32b52446c5. Root independently matched all 150 allowlisted source files, all 18 normal MO2 members, the 25 Department and four companion payload files, required notices, reused ESP/SEQ/PEX, and the new DLL to the frozen inputs. The primary download is WorldOfDramaLlama-0.1.0-prealpha.8.zip (539310 bytes); source ZIP and ordinary LF SHA256SUMS are the only other public assets. Both embedded schema-4 packages were accepted by the actual pinned CHIM manager in fresh temporary TEST layouts. Root's independent Linux fixture passed default path resolution without QD environment overrides, explicit approval/auth/bootstrap, guarded journal complete/replay, repeated extension replacement with the same private lock inode, and replay from a clean PHP process. Profile/lease/migration callbacks were synthetic; no database or provider was used.

All three anonymous public downloads matched their local bytes and GitHub upload digests. Ordinary sha256sum passed both public ZIPs, and the new tag peels to the frozen source; seven earlier releases' 71 asset identities/digests and 14 older remote tag refs remain unchanged. Native 5/5, server onboarding 97, UI 49/49, overlay five cases and packaging 8/8 are the focused evidence; preserved initial failures and the localized incremental DLL correction remain in artifacts/department-install-and-use-prealpha8-20261023. The existing untracked dist/evidence directories are preserved; only the two new Python cache files from this work were removed.

No live request, live/server installation, CHIM core/AIAgent.dll change, installed game/MO2 change, provider/database start or in-Skyrim execution was performed. The already-running TEST distro was used only for temporary CLI fixtures and checksum checks. MCM registration/view rendering in the earlier installed candidate was reported by the user; the new candidate's Skyrim behavior, actual in-game Credential Manager persistence, focus, NPC/audio/physical transfer and save/load acceptance remain pending. Absent-INI discovery remains a source-equivalent startup snapshot, not a getter for CHIM's cached native endpoint. Unknown/replay history and the original PCV fallback remain preserved. This completion-record commit does not move the release tag or alter its assets.

## Browser approval rejection investigation — 2026-10-24

Scope: diagnose the user-reported approval rejection and compare SHARMAT's existing integration; local source and isolated loopback browser only. No live endpoint access, installed changes, implementation or publication in this investigation.

- [x] Trace the exact rejection predicate and response headers.
- [x] Reproduce the browser request using the production PHP header/render/origin helpers.
- [x] Compare the local SHARMAT game/server setup with the separate Department pairing layer.
- [x] Establish and implement an automatic CHIM setup route; preserve the separate Skyrim acceptance limit.

Review: the actual browser POST under the production no-referrer policy carries Origin: null and is rejected even though Sec-Fetch-Site is same-origin. A single-variable same-origin referrer-policy control carries the correct Origin and passes the same production validator. Evidence: artifacts/department-approval-rejection-20261024/browser-origin-results.json. Earlier approval tests injected HTTP_ORIGIN manually and therefore did not exercise browser header generation. The screenshot reaches the same rejection page; no live request headers were inspected, so additional session/CSRF faults in the user's environment are not ruled out. Browser approval is a Department design choice, not a Skyrim/PRISMA requirement. Local SHARMAT source uses AIAgentFunctions.logMessage/logMessageForActor and CHIM server configuration directly; its native DLL/current installed runtime were not inspected. A form-only fix does not resolve the user's objection to manual pairing. Automatic setup feasibility and its authorization boundary remain to be established without weakening replay/restore protections or editing CHIM core.

## Automatic CHIM setup — 2026-10-24

Goal: install the Department and open its in-game interface without browser approval, manual token/INI provisioning, or a separate setup button. Use GPT-6-LUNA/max implementation agents; root reviews, verifies and publishes a new immutable TEST candidate. Preserve CHIM core/AIAgent.dll, live, owner fallback and operation/replay/restore history.

- [x] Verify the exact stock game-to-server request and plugin-hook route, its early exits, logging and available reply semantics.
- [x] Freeze the smallest automatic setup protocol and trust boundary; coordinate native/server/UI callers before coding.
- [x] Luna/max: implement automatic native/server/UI setup, optional PCV preparation and focused regressions; remove browser approval from the normal flow.
- [x] Root: independently verify actual producer-to-hook setup, retry/restart/revocation behavior, private state and package replacement; review the UI visually.
- [x] Build only the changed companion DLL, package/audit, commit/push/publish and verify public downloads. Preserve old releases.

Scope: reuse this isolated development checkout and cached pinned tools. Synthetic loopback/TEST temporary fixtures only; no live calls or installed modifications. A successful package or synthetic CHIM request does not prove actual Skyrim input/audio or final delivery. Keep prealpha.8 and its assets immutable.

### Source freeze review

Root independently reviewed native producer/VM dispatch and endpoint/single-flight guards, the owned server hook and claim transitions, authenticated overlay ordering, UI polling/recovery and package allowlists. Review found and assigned fixes for missing recovery after later auth/context loss, stale manual PCV setup documentation, GET/timestamp validation and terminal claim handling; the corrected focused checks pass. GPT-6-LUNA/max workers own all product code. Server regressions were written after initial implementation, not presented as test-first evidence.

The one final companion build passed all five native host targets against actual PHP-produced response fixtures, then compiled Plugin.cpp and linked the 737280-byte DLL on the pinned cached toolchain. DLL SHA-256: c8c77d9534d9a4df0acd18e3451718235b57bdea727b2c86770a31af49590b36. All 34 native inputs match the pre-build freeze; SKSE exports, imports, source-path scan and unchanged refusal fixture passed. Shell32 is no longer linked. Root passed connect 102, stock ingress 31, the optional-overlay refusal check, UI 50/50 and shared/new packaging 8+3. Connecting, stopped failure with Retry, and connected/recovery screenshots were visually inspected. Earlier stale .8 wire-fixture rejection is preserved as a correct strict-schema refusal, not counted as a source defect or passing .9 result.

Package installation/replacement and producer-to-installed-hook proof remain pending at this source checkpoint. TEST is currently registered as DwemerAI4Skyrim3-test2 (E:\WSL\DwemerAI4Skyrim3-test2); root started that initially stopped distro solely for later /tmp CLI fixtures. No live request, installed game/MO2 change or CHIM core/AIAgent.dll change was made. Fresh Skyrim execution, Credential Manager/game persistence, focus, NPC/audio and physical transfer acceptance remain untested.

### Completed review and publication

Published v0.1.0-prealpha.9 at 2026-10-24T12:46:01Z, release ID 422727072, immutable source 06769f0e4f3517fef83e9bc2e93284371dbd993d. Root independently matched all 155 source ZIP files, 18 MO2 members, 26 Department and four companion payload files, notices and unchanged ESP/SEQ/PEX to frozen Git/pinned assets and the final native receipt. WorldOfDramaLlama-0.1.0-prealpha.9.zip is 537073 bytes, SHA-256 feb591c6f273d1d803c8cfd07b55656c9d47149873cd35462884d5d84a1159f1. The two ZIPs and LF SHA256SUMS are the only public assets; anonymous bytes and GitHub digests match, and ordinary GNU checksums pass. All eight earlier releases, 74 assets and 16 older tag refs are unchanged.

The actual pinned CHIM installer accepted both DWPkgs in /tmp/qd-department-prealpha9-installer-20261024T124029Z on TEST2. It verified default paths without QD overrides, direct JSON-approval refusal, stock hook approval, automatic PCV setup before profile/scope/readiness callbacks, all exact postimages and three exact original-file backups. It completed/replayed a guarded mutation once, preserved private bytes and the held lock inode across extension replacement, then replayed from a clean PHP process without redispatch. Root additionally consumed the C++ producer's actual emitted event through the installed production preprocessing hook: HTTP begin alone and browser-shaped requests cannot approve it; a duplicate event preserves pair identity and physics_raw early-exit type. Full core main/DB/provider/game execution was not part of those synthetic checks.

Six protected cached core/client source files remain identical, as do the original PCV route/owner overlays, adapter pins, auth/journal/restore helpers and old packaging helper. No live call or installed game/server change was made. Primary investigation notes were copied into this source before the primary checkout was fast-forwarded; original snapshots remain in the artifact directory. Existing dist/evidence are preserved and own new Python cache files were removed. TEST2 remains running because an active PostgreSQL process is outside these CLI fixtures; no termination or database access was attempted. This completion commit changes only records; it does not move the published tag or alter assets. Skyrim acceptance remains pending.
## Brainwash Department PRISMA integration — 2026-10-24

- [x] Add literal PHP operation/scope/source-refusal, native payload/response, and browser tab/transport/reset regressions; compare against baseline and run current contracts green.
- [x] Add the Brainwash explicit scope to fresh connection issuance only; preserve old tokens and all four existing owner pins.
- [x] Add the fail-closed Brainwash runtime adapter, PHP operation/capability validation, native contract validation, and fifth PRISMA tab using the shared editor mount API.
- [x] Run focused Department PHP/UI/native host checks; record exact results and limits in `docs/BRAINWASH-IMPLEMENTATION.md`.
- [x] Review the diff and update this checklist with a short handoff review.

### Review

The focused Department contract passes 77 checks, including every frozen owner-file drift refusal, and the foundation suite passes 162 assertions with PCV readiness correctly refused until its existing overlay precondition is met. The directory-fsync guard passes. Browser functional/interaction checks pass 50/50 and 1/1; render captured 11 states. Coordinator receipts record native 5/5 and the installed TEST2/owner workflow and preservation checks. The installed harness fixture has already been consumed and cleaned. Restore-generation behavior was verified with isolated owner/dispatcher tests without mutating shared core generation. No Skyrim acceptance is claimed. Exact evidence and limits are in `docs/BRAINWASH-IMPLEMENTATION.md`.

## Sealed Fates dev.23 compatibility — 2026-10-24

Goal: pair the exact published SF dev.23 with a new Department candidate; keep PCV0.1.23, MP0.1.30, S&S0.1.12, old pins, automatic setup and original fallback. Requested Luna/max workers implement; root reviews, verifies and publishes after independent SF owner acceptance. Plan: docs/superpowers/plans/2026-10-24-sealed-fates-dev23-compatibility.md.

- [x] Freeze minimal adapter/UI contract and full dev.23 source closure.
- [x] Implement focused source/lifecycle/UI changes with exact positive/refusal regressions.
- [x] Verify actual facade on a fresh owned route-free TEST2 PG fixture; preserve shared/campaign/live/core and truthful distro lifecycle evidence.
- [x] Root independently review; obtain SF owner's independent frozen-pair acceptance.
- [x] Reuse .12 game binaries and unchanged Malpractice dev.3/PCV components, audit .13 archives/checksums, commit/push/publish and verify public downloads and old release preservation.

Review: completed prealpha.13 pairing and publication. Root and SF owner accepted the exact independent 38-case TEST run and release archives. Existing dist/evidence trees and older releases remain preserved; no live/core/game mutation or new DLL build occurred.

Baseline correction before product edits: fetched published .11/623343f, preserved the new Malpractice dev.2 fifth tab and both task records. Next candidate .12; published .11 native/Brainwash/PCV assets must remain byte-identical. The original .10 plan from .9 is superseded. Runtime window remains unused.

Review checkpoint: root independently passed all51 browser cases and the separate fifth-tab contract, inspected the actual closed-unknown screenshot, and confirmed the other three adapters/PCV setup are byte-identical across .9 to .11. The unchanged Brainwash dev.2 adapter accepts all8 exact frozen source files. Its existing77-check script requires an installed Linux absolute source path and was not run to completion on Windows; an initial direct source check lacked its runtime_support loader, then passed with the actual shared helper. These prerequisite failures are not product failures or passing runtime evidence. No TEST2 runtime, live access or native compilation has occurred for dev.23.

Isolation correction before runtime: pinned core ptp_product has no DB override and ptp_connect hardcodes localhost:5432. Preserve that core unchanged. The fixture therefore requires a route-free lo-only network namespace with a private127.0.0.1:5432 listener and unique admin socket/datadir. SF owner reservation update requested before launch; never describe this as socket-only. No TEST2 runtime launched.

Independent source checkpoint: root passed the final dev.23 focused source/identity/projection test and readiness probe (19/19 pins). Review found that new decision-row authority also affects mailbox pagination; the revision now binds a canonical bounded ownership map, with deletion/mutation/order regressions. TEST2 source-only hashing observed current core468584f; eight relevant PHP files match the cached0ec590b inputs after supported LF/CRLF normalization and both renderer assets match raw bytes. Actual PG execution will still name core0ec590b and claim only this bounded current-input equivalence. Initial unrelated missing-path and helper-loader prerequisite failures remain distinct from passing checks. Guarded runtime and both-owner acceptance are still pending.

Runtime freeze checkpoint: root reviewed the actual companion identity, payload, tick, lease, receipt and facade paths. All eight runner contracts, the no-WSL host self-test and the 33-case/19-pin/30-payload harness preflight pass. The 17-file frozen map is retained privately in runtime-inputs-reviewed.json; source commit precedes actual execution. No PG has run; root and independent SF owner acceptance remain pending.

## Malpractice Makes Perfect direct access - 2026-10-24
- [x] Preserve the upstream prealpha.12 / MMP dev.3 source and package changes.
Review: upstream owner verified the exact owner contract (76), PRISMA browser50/50 and focused tab contract, package/readback on TEST2. These remain their evidence, not a fresh SF dev.23 or Skyrim result. Upstream states no further Department release is planned; our next candidate is prealpha.13, preserving .11 and .12.

First isolated run 20261025T002354Z-da0f6d84 failed before case1 because the relocated runner passed its source directory as runtime-root rather than the artifact root. Eight host prechecks passed; the original catch hid the reason. Root verified exact owned PG PID17170/system7700395566356427528 stopped, source postcheck passed, TEST2 remained running and protected cached bytes matched. All raw files and the original freeze (SHA256 aa7a61cbaefeefde1674d71292ef6f96180618e2d995ba5a1231ffeeadb58ff7) are retained. The Windows-owner-path hypothesis was disproven by actual PHP comparison. Luna fixed only the caller argument and bounded preflight diagnostics; root reviewed and passed11 focused contracts plus PHP lint. This is fixture-failure evidence, not a product incompatibility or passing runtime result. Fresh freeze and independent recheck precede retry.

Second isolated run 20261025T003853Z-3e234a42 reached the case driver but its www-data children refused the fixture guard because /proc/1/ns/net is not readable by UID33. Root confirmed that OS permission boundary directly. Its 35 attempted/3 passed cases are not accepted product evidence; dependent failures cascaded before API behavior. Root verified exact owned PG PID17856/system7700399459830212009 stopped, source postcheck passed, TEST2 remained running and protected bytes matched. The second original freeze (SHA2569bc8b2b6cad4fd956d4f2b7b86458541ed1cacfb0c1250c680c26d31a8a47c70) and all raw records are preserved. SF owner accepted a protected root-issued initial-namespace reference for the unprivileged guard, retaining strict current namespace/path/ownership checks and requiring actual inside-positive/outside-negative role probes before PG. Production source remains unchanged.

Role-guard retry checkpoint: root reviewed the four-file fixture-only change and passed12 runner contracts, both PHP lint checks, Bash syntax, host lifecycle self-test and33-case harness preflight. The marker now records the protected root-observed initial namespace; UID33 must match the private namespace and differ from that reference. Actual www-data inside-positive and initial-namespace negative probes precede initdb. No production logic changed; both failed runs remain preserved. Fresh source/map and independent SF acceptance precede retry.

Third isolated run 20261025T010425Z-1d87b3fc passed37/38, including all5 dev.23 companion cases and both actual UID33 namespace probes. Sole failure: controller_pause_with_held_lease timed out waiting15s for paused; source/artifact evidence identifies its only runtimeRoot-as-source caller launching nonexistent artifactroot/controller_switch.php. Exact child stderr was not preserved and is not invented. Root verified ownPG PID20459/system7700406071428857825 stopped with source postcheck, TEST2 running preservation and protected bytes true. Original freeze SHA816c6e3204e10e47b3134fbbbe9ff25292cca581044037d00985c605c6018caa is retained in the raw run. Luna owns minimal caller/diagnostic regression; no product or timeout/assertion change. Both owners agreed SF will execute the next fresh full38 run and root will independently review its raw SQL/receipts/source/cleanup plus both gates, avoiding another duplicate full run after that if all pass.

Final retry freeze: root reviewed the testRoot controller caller and durable controller outcome, grepped every runtimeRoot helper use, and independently passed13 contracts, PHP lint and whitespace. No production source, case assertions or timeouts changed. The failed R3 raw receipt was correctly refused by the root acceptance gate without writing an acceptance. SF owns the next single fresh full run after exact source/map handoff.

Independent final run 20261025T011803Z-95a75e6d at79b7e2c passed38/38 plus8 prechecks. SF executor independently rehashed all3231 frozen inputs and38 SQL chunks/deltas. Exact privatePG PID22699/system7700409541917907104 stopped after identity check; TEST2 running/running preserved with protectedbytestrue/provider0. Freeze SHA06ccd015eda271136ec5d590a0f2e8045593ce74d820b7efacb948d5cbba2657. Root manually checked controller exit0/no timeout/empty stderr and both UID33 namespace probes. Raw runs remain immutable. Private acceptance-oracle corrections follow source-supported repeated restore checks and multiple read-only profile-metadata connections per API label; no product/runtime changes or another server run. Final fourJSON, archive acceptance and publication remain pending.

Root final acceptance: all38 actual cases,3231 bound inputs, raw SQL/deltas, exact owned cleanup and protected sources passed. Corrected private evidence oracles now enforce source-supported repeated restore samples and one fenced owner backend plus seven exact read-only metadata backends per API; positive/negative selfchecks and root captured missing-fence refusal pass. Final fourJSON were generated once from R4 and the pinned public SF tested-paired gate passed38. Publication remains gated on SF proof/archive reproduction and final package audit.

### Completed dev.23 release review

Published v0.1.0-prealpha.13 at 2026-10-25T01:48:19Z, release ID 423090352. Immutable source ada38ef84f7cb4e8a17684c4a5dfda4cd528d5a6; annotated tag 4f5b0e7b41883da665d68257b3a924bb679865d9. SF independently reproduced its four unchanged owner assets through the tested-paired gate and accepted all four Department archives before publication. Root independently compared all 186 source members with Git archive, all four proof receipts, and all 22 MO2 members against .12: 20 unchanged, app.js changed and Department package12 replaced by13. DLL SHA1451c64dc8285be897d6eeac8754980a0b90a3228f75c8780d2f5566aeacb4c9, PCV and Malpractice dev.3 components remain exact.

The 579302-byte installable ZIP SHA256 is039f0b40afa9173b82a21ea7d26cbe727d153a3d830c964aba0e35769feb5d7d. Source ZIP bb7c2ffb800fc4831791fa4ad6feed7654cd4f5ca8fded1a9bbcba68aab49534; pairing ZIP2f4f5e8e076de27e3bc8ad01c0b662b0e62dadd2395c9c2d233dcf462812e977. LF checksum manifest passed ordinary GNU sha256sum. All four draft downloads and anonymous public downloads match local bytes, GitHub digests and sizes. All11 prior releases,83 assets and22 tag refs are unchanged; totals12/87/24. Root freshly checked current published owner tags: PCV0.1.23, MP0.1.30, S&S0.1.12, SFdev.23 and Malpractice dev.3. Both plugin owners were notified.

Main was advanced only after public release availability. The previously clean primary checkout fast-forwarded from089067d to the release source. This completion record changes documentation only; the published tag and archives remain immutable. The isolated owned PostgreSQL instance is stopped; TEST2 remains running and original failed fixtures are preserved. No HTTP/game/provider/live acceptance is claimed. Skyrim focus/input/audio/transfers/save-load and broad coexistence remain for in-game acceptance.

## In-game connection failure investigation - 2026-10-25

Goal: identify why the actual game remains unauthenticated/uninitialized; distinguish local bridge startup from server pairing. Read-only installed/log investigation; no live requests, live/core/game edits, compilation or publication.

- [x] Compare installed Department files and SKSE/PRISMA logs with the released package.
- [x] Trace native-to-JavaScript initialization and game-to-server setup boundaries; establish the first failing boundary with evidence.
- [x] Report the confirmed startup boundary, unresolved trigger, proof limits and smallest next diagnostic.

Evidence so far: installed .13 package matches all released files except the expected user hotkey INI; SKSE loaded the DLL, PRISMA created the view and signaled DOM ready. The shown Waiting label is the pre-initialization/closed view branch; ordinary CHIM traffic succeeds in its local log. Do not infer a server outage from this label.

Investigation review: the Waiting branch requires initialized=false or closed=true; it precedes bootstrap and server authentication. The local DLL loaded and the Department DOM completed; all installed release members match except the user hotkey INI. No Department setup marker was found in the current AIAgent log. Exact installed Ultralight DLLs were loaded read-only in an isolated workspace Python process, without attaching to Skyrim. TextEncoder works; exact installed brainwash-editor.js and app.js evaluate without errors; a valid initialization returns true, changes Waiting to Connecting and emits bootstrap into a local capture stub. This rules out the tested web-API/handler incompatibility, but does not reproduce PRISMA scheduling, focus ownership, native callback delivery, external helper behavior or the real server handshake.

Confirmed design weakness: SendInitialize marks the event sent before void InteropCall and records no acknowledgement; missing/rejected startup can leave the page in its initial state with no actionable diagnostic. Existing logs cannot distinguish a skipped native focus/readiness gate, undelivered call, or reopened/closed helper view. Exact cause remains unresolved pending helper identity and targeted native startup evidence. No product edit, compile, game/server mutation or publication occurred. Probe and receipt: K:\ActorwrightExchange\artifacts\department-startup-20261025\ultralight_probe.py and ultralight_probe_results.txt. TEST2 remains reserved by the Sealed Fates audit.

## Continued startup root-cause investigation - 2026-10-25
- [x] Pin PRISMA 1.4.1 source to the installed log and trace callback/focus/interop ordering.
- [x] Reproduce the first concrete startup fault locally, without game/server mutations.
- [x] Report causal evidence and remaining limits; retain product files unchanged.

Review: exact PRISMA 1.4.1 queued-focus semantics plus the unchanged production initialization class reproduce the DOM-ready-before-focus skip; no later sender is wired. Exact installed Ultralight confirms deferred handlers are ready, late focus alone remains Waiting and explicit initialization starts bootstrap. Current logs cannot establish that event order in the actual session because native startup has no logger and PRISMA focus messages are debug-only. Full evidence and limits: K:\ActorwrightExchange\artifacts\department-startup-20261025\ROOT-CAUSE.md. No product changes or mod-DLL compilation.

## Startup handshake fix and useful logs - 2026-10-25
- [x] Luna/max native fix and bounded diagnostics, failing regression first.
- [x] Luna/max UI idempotence and truthful startup status, focused regression checks.
- [x] Root review, one release build and focused native/Ultralight checks.
- [x] Luna/max package update; root verifies exact source/package and unchanged owner components.
- [x] Root commit, push, publish and verify public installable bytes; hand off Skyrim acceptance.
Plan: docs/superpowers/plans/2026-10-25-startup-handshake.md. No WSL, server, installed-game or Credential Manager mutation performed.

Review checkpoint: root reviewed Luna/max native/UI/package changes and independently verified five native host targets, 19 exact installed-Ultralight cases and three renders, safe logging helpers and the x64 DLL version/exports. UI browser receipts pass 4/4 and 51/51. The first build stopped on an existing 512-byte valid catalog fixture above the unchanged 256-byte production bound; only the fixture was corrected to valid256/reject257 before resuming the same cached build. All 15 production build inputs and tested UI/script hashes remained frozen. Actual Skyrim and game-to-server acceptance remain unperformed; package and public-byte checks follow the source commit.

Final release review: published v0.1.0-prealpha.14 at2026-10-25T21:03:02Z, release423660715, frozen source b508076f40484f4dc588ddd5848b5a42a60d0fc6. Root independently compared22 installable members (only DLL/app.js/index.html changed),190 committed source files and all four provenance members. All three bundled server packages and owner pins remain exact to .13. Installable613452 bytes, SHA2561a68afa602760860e9a7b9be5c1b234264b9668f340367b5f0f1f7f90be529a6. Draft downloads, anonymous public downloads, GitHub sizes/digests and GNU checksums match. All12 earlier releases,87 assets and24 tag refs remain unchanged. Primary main fast-forwarded only after public-byte acceptance. This completion record does not move the tag or replace assets. No WSL, game installation, Credential Manager, live/core/provider/database mutation. Skyrim startup and actual game-to-server acceptance remain for the user in isolated TEST.

## Sealed Fates dev.24 compatibility release - 2026-10-25
Goal: accept the exact published dev.24 owner through existing capabilities while retaining dev.23, unchanged startup UI/DLL and all other owner pins. TEST artifacts only; no WSL/server/installed-game/provider changes or DLL compilation.
- [x] Luna/max compares public dev.23/dev.24 execution closure, adds exact pins and all compatible capability gates, with focused positive/drift/old-version checks.
- [x] Luna/max updates narrow package builder, release metadata and compatibility documentation; no game payload changes beyond Department DWPkg.
- [x] Root reviews actual source delta, runs focused pairing/contract checks, verifies unchanged native/UI/PCV/MMP bytes and archive consumer.
- [x] Root commits, builds from frozen source, audits and publishes prealpha.15; verifies public downloads and preserved earlier releases before advancing main.
Review checkpoint: root independently verified dev24 and dev23 source/projection/drift contracts, both source-readiness reports, all older pin maps and56 protected native/UI/PCV source files. All19 dev24 closure pins match the public owner at80821db59d3e1c299bee56b4496cf20a144984fd; only runtime.php and manifest differ from dev23. FourPHP files lint, allfourcapabilities accept24 and refuse19/25. Root packaging review found and Luna fixed unbound receipt pins and an inherited version-specific audit call; focused packaging tests pass9/9. No WSL, DB, HTTP/provider or native execution; historical dev23 PostgreSQL evidence does not establish a new dev24 runtime run. Final package/public audit pending.

Final dev24 release review: published v0.1.0-prealpha.15 at2026-10-25T21:32:22Z, release423674830, immutable source2c44c3fb30af4692319c0d9f09875b8cc411c7dc. Root independently verified22 MO2 members with21 unchanged, all194 source files against Git archive, both compatibility-proof members and full29-member Department DWPkg checksum closure. Exactly its outer/inner version manifests, correspondence adapter and checksum changed. DLL/UI/startup fix, PCV and Malpractice packages are exact to14. Installable613557bytes SHA25689675842fffde483998f7f127d6276841c461283ecb228de08cfb0e5954d2b09. Allfour draft and anonymous public downloads match local bytes, GitHub sizes/digests and GNU checksums. All13 earlier releases,91 assets and26 tag refs remain unchanged. Main advanced after public-byte verification. No DLL recompilation, WSL/server/core/live/game/provider/DB mutation or actual CHIM HTTP run; Skyrim and real dev24 server acceptance remain unperformed. This docs-only completion record does not move the published tag or replace assets.

## Actual server bootstrap / companion validator repair - 2026-10-25
Goal: current five-plugin PHP bootstrap reaches the actual native validator, while malformed/replayed/auth-invalid replies remain refused. Isolated host artifacts only; no WSL, live server, CHIM core, running game or credentials.
- [x] Luna/max native: expose and use one production bootstrap validator; capture old-four-key red, fix five-plugin validation and focused tests; align native build/version/fixture callers.
- [x] Luna/max server fixture: generate authenticated and unauthenticated serialized responses through actual qd_api_handle using isolated pairing/state and injected fixture dependencies. No hand-authored bootstrap fixture or production server edit.
- [x] Luna/max packaging/UI: clear invalid-response copy, narrow prealpha.16 package from15, matching source/provenance and focused tests; preserve all server components and pins.
- [x] Root reviews all paths, runs actual PHP-to-native acceptance and refusal checks, release DLL build and package/binary audit.
- [x] Root commits, pushes, publishes and verifies anonymous public assets before advancing main; record limits.
Review checkpoint: root reviewed the shared strict five-plugin validator and both its runtime/export callers; actual qd_api_handle responses traverse the final compiled DLL. Old four-key implementation failed first. Final DLL SHA256 bb901e6e423c19f63eb804f8303012dbfd8f759274ad719d31969076218cb6ef accepts four unmodified PHP wire cases, rejects51 invalid cases, and accepts11 explicitly derived capability controls. All6 host targets,9 packaging checks and5 startup browser cases passed. The first build exposed SKSE fourth-component overflow; its outputs are preserved privately and final metadata0.1.16.0 is independently read from the rebuilt PE. Root also fixed the package binding test-source digest from Git SHA1 to the stated SHA256. Source/protected-input freezes pass. Final source/package/public-byte checks passed. No actual SKSE entry point, game HTTP, owner DB/provider, live/core/game or credentials were touched; isolated readiness dependencies do not prove five owner operations or in-game connectivity.

Final release review: published v0.1.0-prealpha.16 at2026-10-26T03:19:43Z, release423826795, immutable source7aa6ec0033cfb72983c2235fea7ee929b5644d5c. Root audited22 installable members (only DLL/app.js changed),199 Git-matched source files, six bound proof records and exact preservation of all three server packages. Installable614863bytes SHA2565de96da71a044496d8d9e767165ef460c82725e708ba7920b40eebcededb30c1. Allfour draft/public downloads, GitHub digests/sizes and GNU checksum verification match. All14 earlier releases,95 assets and28 tag refs unchanged. Primary main advanced only after public verification; this docs-only record leaves tag/assets immutable. No installed game, SKSEPlugin_Load, real HTTP/provider/DB, WSL, CHIM core, live or credential mutation. Allfive schema fields pass the finalDLL; in-game connection and owner gameplay acceptance remain unperformed.

## Sealed Fates dev.25 compatibility - 2026-10-26
- [x] Add exact dev.25 pins and existing capability gates; preserve older versions and prove unsupported/drift refusal.
- [x] Build prealpha.17 from exact16, changing only Department DWPkg; preserve DLL/UI/PCV/MMP bytes.
- [x] Root review and focused source/pairing/package checks, then freeze source.
- [x] Publish and verify public assets before advancing main; no game/live/core/server or DLL build.
Review checkpoint: root matched published dev25 DWPkg to tag a28cb8333582c59a92c25f67f72073899cd0e63c and compared all30 owner server files. Only web index/view and version changed; all18 pinned execution files remain exact24. Original production adapter refuses25; candidate passes dev25 source/projection/drift checks, dev24/dev23 controls and allthree source-readiness probes. Allolder maps, four capability gates and73 protected native/UI/other plugin inputs independently verified. Root package review fixed inherited output names and an old-version MO2 audit call; 11 focused checks and actual22-member baseline consumer pass. Final source/package/public audits passed. No DLL recompilation, WSL, installed game, real HTTP/DB/provider/core/live or credential access.

Final release review: release424101520 published at2026-10-26T10:19:04Z. Published [prealpha.17](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.17) at2026-10-26T10:19:04Z from immutable source `b70a2951453d5c94f371a90bbed9876c5db11689`. Root verified22 installable members with21 unchanged,202 Git-matched source files, both proof records and the29-member Department DWPkg checksum closure. Only its manifests, correspondence adapter and checksums changed. Installable614946bytes SHA256 `0ba15af00904aa776c8186064d15d72608a8aeccd34a0aa70023be3857354197`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums. All15 previous releases,99 assets and30 tag refs remain unchanged. The unchanged native DLL retains prealpha.16 bytes and its historical proof; this update adds no Skyrim, provider, HTTP or database acceptance. Main advanced only after public-byte verification. This docs-only completion does not change the immutable tag/assets. Live/core/running game, WSL, providers, credentials and installed server remain untouched.

## Maintainer audit against the real host - 2026-10-26
- [x] Adapt the supplied seven-lens prompt to the frozen Department, host/client versions and available database.
- [x] Build host-contract and test-stub inventories; trace host equivalents and engine-visible effects.
- [x] Inspect default hot paths, growth, UI outcomes and actual package consumers; run bounded external-contract probes.
- [x] Write numbered evidence-backed findings and lens coverage, separating executed/read/missing evidence.
Review: audit only; no fixes, issue/PR reads, publication, live/core/game or provider changes.

Review: completed the adapted prompt, numbered findings, seven-lens coverage and contract/guard/test appendix in docs/audits/. Reproduced authenticated/unready PCV misdiagnosis in the real browser page and an unbounded initial profile SQL wait on an isolated TEST2 PostgreSQL15.14 cluster; recorded two smaller issues. Four server/three client snapshots and real package-consumer staging were inspected/executed. Actual host updater indexes ruled out the suspected MP history full scan (720000 synthetic events, 0.528ms for40 source checks). Both owned clusters stopped; TEST2/live stopped in final host inventory. No production-code changes, DLL builds, issue/PR reads, publication, provider/credential use, existing campaign DB, installed core or running game access. Stable installer provenance, production DB version, all owner contention paths and real Skyrim/provider acceptance remain unverified; see coverage.

## Maintainer audit fixes and prealpha.18 - 2026-10-26
- [x] UI dependency/auth diagnosis and complete wire-error mapping with regression proof.
- [x] Bound initial/owned profile SQL without loosening limits or changing caller transaction; exact overlay upgrade if needed.
- [x] Update current build docs and deterministic18 package; preserve DLL/core/owner contracts.
- [x] Independent focused bug hunt, actual PG/browser/validator/package verification.
- [x] Commit, push, publish verified18 assets; preserve older releases and advance main after public verification.
Review: root and independent final review are clean after fixing real permission-denied bootstrap diagnosis and the CHIM newest-file upgrade timestamp. Focused checks: packaging9/9, startup28/28, functional51/51, actual isolated PostgreSQL helper11/11, adapter5/5 and standalone identity/fallback3/3, overlay7/7. Fresh server envelopes passed the unchanged DLL pure validator; all40 protected source inputs are unchanged. Five stopped disposable clusters were verified and removed with logs retained. Frozen-commit build, actual archive-consumer and draft/public-byte verification passed. TEST/disposable only; live, installed CHIM core and running Skyrim untouched.

Final release review: Published [prealpha.18](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.18) at 2026-10-26T18:06:34Z from immutable source `b0c577cb8db58e7453cd7b4819c5c437849b79b2`. Root verified 22 installable members (19 unchanged payloads), all 210 source files against Git blobs, and all three bundled DWPkgs through the unmodified official CHIM archive validator without activation or migration. Installable: 617088 bytes, SHA-256 `24c558a938db919fc39ac5b16ca0a15e46738b0d9d82e4332c6711f3c6c0bd02`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums. All 16 previous releases, 103 assets and 32 tag refs remain unchanged. The unchanged DLL pure-validator checks remain distinct from Skyrim startup. This docs-only completion does not alter the immutable tag or assets. Live, installed CHIM core, existing campaign databases and the running game were untouched; no DLL compilation. TEST2 is stopped and all five owned scratch clusters were removed.

## Sealed Fates dev.26 compatibility and prealpha.19 — 2026-10-26
- [x] Compare exact published owner source/package; LUNA/max adapter and focused regressions.
- [x] LUNA/max minimal19 packaging/docs; root reviews and verifies actual archive consumer and retained payloads.
- [x] Commit, push and publish after checks; verify public bytes, preserve older releases and synchronize main.
Review: Published [prealpha.19](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.19) at 2026-10-26T19:07:40Z from immutable source `138f6d19acc5b4751af16c67b276949e6169c02c`. Root reviewed the full dev.25-to-dev.26 owner delta and connected adapter paths, then verified exact dev.26 source/drift/identity/receipt checks, retained dev.25/dev.24 controls, three source-readiness probes, all 19 pins and four capability gates. Packaging7/7 passes. The actual build contains 22 installable members, with 21 unchanged payloads, and 215 source members matched to Git. The unmodified CHIM archive validator accepted Department19 without activation or migration. Installable617200bytes, SHA-256 `d7481f55074025650628644df7e914ad78bc1f6cf1762faac3d3fac7a3e55a93`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums. All17 earlier releases,107 assets and34 tag refs are unchanged. No DLL rebuild, installed-core/live/game/campaign-DB/provider operation or new PostgreSQL execution occurred. This docs-only completion leaves the tag and assets immutable. PCV author confirmed exact0.1.23 compatibility and separately identified native identity/catalog wait bounds for a future coordinated owner/overlay upgrade; no PCV bytes changed here.

## Paired PCV SQL bounds and Department overlay upgrade — 2026-10-26
- [x] Coordinate exact owner timeout candidate and disposable TEST proof; preserve every other plugin.
- [x] Rebase matching overlay with known23 backup migration and rollback; narrow package update and root review.
- [x] Verify and publish both paired releases, public bytes and clean synchronized main.
Review: root independently accepted owner source ce0a998773237a9fc91f6914725a327d9e621718 and all21server files against Git/package, inspected actual isolated PostgreSQL18/18 and overlay 6/6 receipts, and executed final literal-pinned15migration cases, six focusedPHP gates,17syntax checks and 7 packaging checks. Allfour latestpublished other owners retain39 exactpins and 61protected sources. Root caught and verified the official restore-guard omission and rollback archive-order fix. Retention stress was interrupted, not passed; store/fallback implementation is unchanged. Frozen build, actual3archive consumer and paired publication passed. See docs/superpowers/plans/2026-10-26-pcv24-paired.md.
Compatibility checkpoint: root executed all four exact owner manifest/source readiness checks (MP 0.1.30, SAS 0.1.12, SFdev.26 and MMPdev.3; 39 owner pins) and verified all58 protected source hashes unchanged. The focused synthetic five-key bootstrap regression passes with PCV refused and all four independent tabs still available. This establishes source/readiness isolation, not installed DB/gameplay acceptance. Owner24 SQL, overlay migration, final package/publication remain pending.

SQL checkpoint: root inspected accepted owner 18/18 and exact rebased overlay 6/6 on disposable PostgreSQL 15.14/PHP 8.2.35. Actual2s lock waits,3s statement cancellation, stricter positive limits, untouched shared caller state, empty-versus-failed catalog distinction, native3x29field parity, and official restore barrier exit75 are proved at their stated scope. Executed owner/core/harness hashes match supplied snapshots; both clusters stopped and scratch removed, TEST2 returned Stopped. Root caught and returned a dropped host restore lease and premature archive deletion on rollback; both corrections are implemented. Final literal owner pin, root focused checks, archive consumer and paired publication remain pending.


Final paired release review: Published [prealpha.20](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.20) at 2026-10-26T20:53:15Z from immutable source `cc33082885aa938d588eeaf5462e67b557ab282e`, paired with PCV 0.1.24 at `ce0a998773237a9fc91f6914725a327d9e621718` and bundled PCV companion 11. Root verified 22 installable members with 20 unchanged payloads, 227 Git-matched public source files, all three new DWPkgs through the unmodified CHIM archive validator, and all four draft/anonymous-public asset downloads against local bytes, GitHub digests and GNU checksums. Installable: 618763 bytes, SHA-256 `2a60c5ac9d012c7ee30d6286b876ec3d117566ea1374ff2e9801bed34416b720`. All 18 prior releases, 111 assets and 36 tag refs remain unchanged. This docs-only completion leaves the tag and assets immutable. Actual isolated PostgreSQL 15.14/PHP 8.2.35: owner 18/18 and exact overlay 6/6 passed, including 2s lock bounds, 3s statement cancellation, stricter positive settings, shared caller-state preservation, full native catalog parity and official restore-barrier refusal. Root final literal-pinned migration 15/15, six focused PHP checks, 17 PHP syntax checks and 7 packaging checks passed. All 39 other-owner source pins and 61 protected sources match. The interrupted retention stress is not a pass; its production store/fallback implementation is byte-identical after the owner pin header. No HTTP/provider operation, whole-request deadline, native startup/build or Skyrim acceptance is inferred; production database behavior is unverified. Both disposable clusters were removed and TEST2 returned Stopped. Live, installed CHIM core, campaign databases and the running game were left alone.

## Running-game hotkey inspection - 2026-10-26
- [x] Inspect current process, companion and PRISMA logs without controlling the game or contacting the server.
- [x] Check selected MO2 profile, installed package identity and shortcut configuration.
- [x] Trace native key loading and MCM assignment; provide the smallest in-game recovery step.
Review: installed DLL matches published prealpha.16 SHA-256 bb901e6e423c19f63eb804f8303012dbfd8f759274ad719d31969076218cb6ef; selected profile enables Department ESP and prealpha.20 package. Current logs show loaded/native functions registered/PRISMA available/input registered, with no Department view-open attempt. Sole installed Department INI has OpenKeyCode=-1 (unassigned); LoadOpenKey reads it once at startup. MCM assignment invokes native SetOpenKey immediately and persists the INI. Replacing the mod can reset this file; historical upgrade action and current in-memory key were not inspected. Recommend assigning Open department in MCM, exiting menus and pressing it during normal gameplay. No game control, live/core/server requests or changes, compilation or publication. Actual opening after reassignment remains user verification.

## Running-game connection inspection - 2026-10-26
- [x] Correlate companion startup/HTTP/claim logs with bounded live Apache log reads.
- [x] Trace installed extension preprocessing order and reserved-event collision.
- [x] Reproduce installed guard behavior offline without executing any live PHP or mutating live state.
Review: UI startup and direct HTTP work. At19:10:07 and19:10:35 native physics_raw connection packets reached live main.php and returned200, but AIAGENTNSFW logged them as malformed. Its preprocessing.php:15-32 rewrites Department's reserved physics_raw event to nsfw_blocked_blank_input because the connection payload is not an actor^bodypart^action physics payload. Department preprocessing requires physics_raw and therefore skips confirmation afterward. Offline extracted installed guard with synthetic noncredential packet reproduced rewrittenType=nsfw_blocked_blank_input and departmentHandlerEligible=false. Evidence artifacts/department-connection-inspection-20261026/diagnosis.json. No live/core/game edits, HTTP requests, SQL, provider calls or builds. Corrective implementation not performed; needs coexistence-safe routing, not longer polling or weaker authentication.

## SHARMAT automatic connection fix / prealpha.21 - 2026-10-26
- [x] Reproduce collision against frozen unmodified SHARMAT and trace supported host early hook.
- [x] LUNA/max: implement smallest Department-only fix and auth/ordinary-event regressions.
- [x] LUNA/max: deterministic prealpha.21 package and focused packaging checks; preserve DLL/UI/owner payloads.
- [x] Root: review, bug hunt, verify real automatic HTTP claim and bootstrap through unchanged DLL with SHARMAT present.
- [x] Root: verify all five owner compatibility boundaries and public package consumer.
- [x] Freeze, clean-build, commit, push, draft/download/verify, publish, verify public bytes, advance main.
Review: independent and root reviews completed. Actual private TEST2 main.php/SHARMAT HTTP claim moves pending to approved; unauthenticated, invalid-bearer and authenticated bodies pass the unchanged DLL validator, with 47 negative and 11 derived positive controls. Clean final run has no PHP/SQL warnings. Focused ingress64/64 and package10/10 pass; all five owner source contracts and 75 protected sources match. HTTP owner capabilities are false (owners not staged), so no owner-operation proof is claimed. Minimal synthetic schema/profile rows and PHP test mode; no provider/game/live/core/SHARMAT edits or DLL build. Fixture attempts/failures retained; cluster/scratch removed, TEST2 Stopped. Final archive, clean-build, publication and anonymous public-byte closure passed; main synchronization follows this documentation commit.

Final release review: Published [prealpha.21](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.21) at 2026-10-27T00:17:19Z from immutable source `b34c86f59d5cebc3de84a420c5f108b056e865e1`. Root verified 22 installable members with 21 unchanged payloads, the four-file Department DWPkg delta, all 231 public source members against Git, five proof members and all three bundled archives through the unmodified CHIM validator without activation. A clean detached-source rebuild reproduced all four assets byte for byte. Installable: 619778 bytes, SHA-256 `53cc3fcf7d625a8e2694a5ab857c39b488854d6060bcf87bf346fdc67a2081d0`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums; all 19 prior releases, 115 assets and 38 tag refs remain unchanged. Actual isolated HTTP/SHARMAT connection and unchanged DLL wire validation passed; five-owner compatibility is source/readiness evidence, not owner-operation or Skyrim acceptance. Live/core/running game were untouched and no DLL was rebuilt. TEST2 is Stopped and the owned cluster/scratch were removed. This docs-only completion leaves the immutable source tag and release assets unchanged.

## Sealed Fates dev.27 compatibility / prealpha.22 - 2026-10-26
- [x] Exact published owner/tag comparison and focused LUNA/max adapter update.
- [x] LUNA/max narrow package update; preserve DLL/UI/CHIM ingress and other owners.
- [x] Root review, focused verification, archive consumer and clean reproducible build.
- [x] Commit, push, verified publication and clean main synchronization.
Review: root reviewed owner, adapter, builder and focused tests. Exact27 + retained26/25, two readiness checks,19pins,12retainedmaps,4gates and75protected sources pass. Package guards7/7 and pre-freeze assembly against actual public21 pass. Review caught/fixed inherited20filename and committed-globals binding gaps. Final frozen build/consumer/publication passed; main synchronization follows this docs-only completion commit. TEST only; no WSL/DB/HTTP/game/live/core access or DLL build.

Final release review: Published [prealpha.22](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.22) at 2026-10-27T00:51:32Z from immutable source `2e0c5a42e3904a72e5382ff46fbbf90e6680a1cd` for exact Sealed Fates dev.27 (`d1eaf714a7661a1f785a4d8c2131c3565a6eddee`). Root verified the 19-file owner contract, retained26/25 controls, 12 historical maps, four capability gates and 75 protected sources. Package tests7/7, the changed Department archive through the unmodified CHIM validator (no activation), independent Git/archive audit and clean-source byte-identical rebuild passed. All22 installable members are accounted for, with21 payloads unchanged and only the four-file Department DWPkg delta; all236 public source files match Git. Installable619846bytes, SHA-256 `688c6bd761031902d5017a6593b2ff50e13a191f154d7950708adefdffe94bfd`. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums; all20 prior releases,119assets and40tag refs remain unchanged. No DLL rebuild, WSL/database/CHIM HTTP/provider/game or installed/live/core operation occurred. This docs-only completion leaves the tag and assets immutable.

## Installed authenticated bootstrap inspection - 2026-10-26
- [x] Correlate current native stages with bounded read-only server log and source hashes.
- [x] Separate confirmed pairing success, authenticated503 and independent PCV core-hash refusal.
- [x] Identify exact503 branch from active-profile metadata or isolated reproduction before proposing another fix.
Review: actual game pairs successfully at21:26:20, then authenticated bootstrap fails503 onthree attempts. The current handler discards the underlying exception. Saved core readers match pins; strict PCV main hash separately refuses the captured installed spell-blacklist variant. SealedFates26 was selected from duplicate game packages but is supported. No conclusion from failed DB inspection: user stopped live for a TEST experiment. Stop all environment access until availability is clarified; use captured sources only. No live changes, game control, HTTP calls or DB writes. Evidence artifacts/department-live-bootstrap-inspection-20261026/.

2026-10-27 completion: bounded read-only live catalog confirms no active saved-playthrough profile, no32hex character ID and no PAS settings/session keys. Department requires an active profile before authenticated bootstrap, while host PAS defaults off; pure workspace scope validation reproduces refusal. Prior HTTP fixture seeded both prerequisites and missed this normal-install case. Current source hashes match. Independent strict PCV main-hash refusal also confirmed; it is not the global503 cause. Evidence artifacts/department-live-bootstrap-inspection-20261027/FINDINGS.md. No live/game/TEST changes; no further live access needed for diagnosis. Fix not implemented.

## Normal CHIM automatic startup and PCV guard - 2026-10-27
- [x] Establish real ordinary-CHIM save identity and owner contracts; coordinate PCV guard and all five plugins.
- [x] LUNA/max implements minimal companion-only normal-mode scope/isolation and narrowly verified PCV guard support, with targeted regressions.
- [x] Root reviews actual code and verifies TEST HTTP bootstrap without Playthrough Saves, all five capabilities ready, exact DLL consumer, save-switch/restore/replay refusal and SHARMAT coexistence.
- [x] Build, audit, clean-rebuild, commit, push and publish verified assets; preserve old releases and record unperformed gameplay proof.
Constraints: TEST/scratch only; no live, running game, installed CHIM core or speculative owner mutation. No synthetic active saved-profile prerequisite for the ordinary-mode acceptance.

Review checkpoint: root verified real final13 HTTP, all five owner reads, fourteen actual PostgreSQL cases, managed A/B stale-context and work.lock refusal/recovery, and manual MMP draft/selective apply/new-request replay/undo. Raw/normalized full-database cleanup verified; TEST2 stopped and lease released. Exact unchanged DLL and current four-line UI copy fix passed the same final13 raw wire in separate native/headless consumers; root viewed panels. Independent review found and LUNA fixed UI-replay source hash binding, with sixteen package guards passing. MMP dev.4 public bytes independently match the tested candidate. Source freeze and publication remain. No live/core/game/provider or existing campaign access; actual native init/restore and Skyrim save/load unperformed.

Final release review: Published [prealpha.23](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.23) at 2026-10-27T14:45:01Z from immutable source `d78631929da1cea74a044252b5c259583edec08f`. The installable is 620880 bytes, SHA-256 `1d2cc2aaf1472dcfdc7dc6d979ae29d748ff3687bee1f0d05a85f7a390b9cf28`. All 240 source members match Git; the official CHIM archive validator accepted both changed server packages without activation or migration. A clean detached-source rebuild reproduced all four assets byte-for-byte. Draft and anonymous public downloads match local bytes, GitHub digests/sizes and GNU checksums; all 21 prior releases, 123 assets and 42 tag refs remain unchanged. Nineteen of 22 installable payloads are unchanged; the remaining changes are the Department and MMP packages and the reviewed four-line UI status fix. No DLL build, live/core/game/provider change or existing campaign access occurred. TEST2 is Stopped and its owned cluster/scratch are removed. This documentation completion leaves the source tag and assets immutable.

## PCV textbox rejected after successful arm - 2026-10-27
- [x] Read-only correlate screenshot, native dispatch, real stream HTTP409 and terminal receipt.
- [x] Verify installed companion source and exact raw routing-snapshot guard offline.
- [x] Isolate the first rejecting guard using actual host/owner contracts; preserve scene/replay protection.
- [x] Record bounded diagnosis and repair scope; no live/core/game modifications or resend.
Constraints: observation only on live; no handler execution, SQL writes, HTTP retries, installation, restart or publication.
Review: canonical PCV Solo configuration requires actor_b:null; the companion send projector rejects that valid nullable slot while ARM projection succeeds. Actual owner-normalize/validate versus companion-project LOCAL RED confirms the mismatch, independently source-reviewed. Existing Solo fixture omits the mandatory slot. Findings artifacts/department-pcv-send-inspection-20261027/FINDINGS.md. No product fix, live mutation, resend or publication performed in this diagnosis.
Additional confirmed Department defect: installer template preprocessing.php under ext/questionable_decisions/setup is recursively loaded as another live PCV hook. A valid excluded-player Solo input becomes instruction, then the duplicate hook blocks it as background. Root verified live identical source hashes/stockloader and retained read-only safe event projections. Repair must rename non-live templates/update exact package mapping, not relax privacy. No implementation/live changes.


## Offline PCV template collision and native gold repair - 2026-10-27
Global constraints: workspace-only source/archive/native checks. No distro entry, server/DB/HTTP/provider test, installed-game access, live change or game control. Preserve CHIM/SHARMAT/PCV owner and all five plugin contracts. LUNA/max implements; root reviews and owns publication.
- [x] Reproduce canonical Solo projection offline against actual owner validity; recursive installed-layout regression pending.
- [x] Correct Solo projection and strengthen nonmember fixture; root independent source/seam checks pass.
- [x] Make overlay transport hook templates inert; root actual captured-loader and19migration/rollback cases pass.
- [x] Repair both native gold-count callers; RED/GREEN native boundary, one DLL emission, root and SF independent binary audits pass.
- [x] Independently review focused fixes and emitted native binary; root and final LUNA/max review find no blockers.
- [x] Build and verify new immutable package; commit, push and publish prealpha.24 with runtime gates explicitly pending.
Review checkpoint: root independently reviewed Solo/null projection and exact dev.28 map/capability addition. PCV source/owner seam and SF28 exact19-pin drift/pairing checks pass. MP and SAS source checks pass; MMP exact7-pin readiness passes. Its separate Department mutation fixture is64/76 on Windows with12 failures identically reproduced on untouched23; the real journal directory-fsync helper returns unavailable on Windows. No durability guard weakened. SF author independently reviewed both gold callers and requested stronger no-gold test ordering. Native build, template regression, final package/review/publication pending. No distro/server/DB/HTTP/provider/game/installed access. Server-dependent and Skyrim acceptance remain unperformed.

Offline final review: all19 overlay cases,18 package guards, native RED/GREEN and emitted-binary audits, historical-wire pure-DLL replay, and five owner source-readiness gates passed at their stated scope. New native header is included in the explicit public-source/native27-input bindings. Final review PASS; unused provenance constant removed. No server/database/HTTP/provider/installed-game/live/Skyrim test or change. MMP mutation fixture remains64/76 on Windows, identical to23baseline; directory-fsync protections unchanged. Frozen build/public-byte verification follows.

Published [prealpha.24](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.24) at 2026-10-27T23:16:13Z from immutable source `5b0fa12db93000a866493548b913cf6d6e16a7fd`. The installable is 620772 bytes, SHA-256 `3d4a8cfbf8c27b7b655865c5191c8a5d45e6d3fb4f9c999184098786b9c5e237`. Root verified all 245 source members against Git, 19 unchanged installable payloads, both new DWPkgs through the unmodified official archive validator without activation, and a clean-checkout byte-identical rebuild of all four assets. Draft and anonymous public downloads match local bytes, GitHub sizes/digests and GNU checksums; all 22 prior releases, 127 assets and 44 tag refs are unchanged. Native 0.1.17.0 is source-bound to 27 inputs, has independently reviewed gold callsites, and passes the focused native regression plus historical-wire pure-validator replay. All 19 overlay and 18 package cases and all five owner source-readiness gates pass. Server/bootstrap/database/provider/physical-transfer and Skyrim 1.5.97 acceptance remain unperformed; the MMP mutation fixture is 64/76 on Windows with 12 identical prealpha.23 baseline failures, not counted as passing. No live/core/installed-game change or distro access occurred during this repair. This completion note does not alter the immutable tag or assets.


## Focused MMP Windows debug run - 2026-10-28
- [x] Reproduce all12 assertions; current failures match retained prealpha.23 output exactly.
- [x] File fsync succeeds on both drives; Windows PHP directory opening fails on both.
- [x] Observed10 actual journal failure stacks before owner callbacks; no guard bypass or product fix.
Constraints: offline fixtures only; no distro/server/database/HTTP/provider/installed-game access, code rebuild or publication.
Review: pending.

Review: fresh debug confirms one Windows PHP directory-handle prerequisite blocks10 synthetic mutation attempts and causes12 assertion failures. Actual journal failure precedes the callback; current production/fixture files match23baseline. Keep durability intact; run that integration gate on authorized Linux TEST, not the game client OS. Evidence artifacts/department-mmp-debug-20261028/DEBUG-REPORT.md. No runtime/server/game access, rebuild or publication.


## Sealed Fates dev.29 compatibility preflight - 2026-10-28
- [x] Inspect both production CorrespondenceStore implementations, snapshot lifetime and shared test fixture.
- [ ] Await frozen dev.29 source closure before pinning, packaging or release.
Review: read-only preflight sent to owner; mandatory memo method would affect both commit-boundary and read-only snapshot adapters, not just the read adapter. No signature guessed, source guard loosened, code/test/build or runtime/publication action. Evidence artifacts/department-sf29-preflight-20261028/ADAPTER-PREFLIGHT.md.


## Sealed Fates transaction memo interface preparation - 2026-10-28
- [x] Reproduce missing read-adapter method with the frozen28 interface fixture before implementing.
- [x] LUNA/max implements exact delegation and per-callback memo scope, including falsey/exception/overlapping-instance tests.
- [x] Root independently verifies memo tests, syntax, unchanged28/27 source pairing, no SQL/commit additions and scoped cleanup.
- [x] Immutable dev.29 freeze received and all20 pins/public owner bytes independently verified.
Constraints: workspace-only tests; no distro/server/DB/HTTP/provider/game access, native rebuild, speculative pins or release. Existing task-note edits preserved.
Review: owner clarified that direct read-adapter calls must rebuild; only adapter-owned transaction/readTransaction callbacks may reuse memo. No SQL/global cache or inferred object-lifetime scope.

Memo preparation review: root focused regression PASS,3 PHP lints and whitespace PASS; real source-pairing probes for28 and27 PASS. Wrapper delegates without commit; direct reads do not retain values; callback cache is per-instance, nested safely, exception-safe and cleared on outer completion. No source pins/versions/native/UI changes, commit, package or publication. Actual29 service/interface/source acceptance awaits immutable freeze, including the new006 migration closure.


## Sealed Fates dev.29 source pairing and offline release - 2026-10-28
- [x] Export immutable owner29 source and verify all20 declared pins, including migration006.
- [x] LUNA/max updates exact20 pins; root actual29 service/interface and retained28/27 contracts pass.
- [x] LUNA/max prepares25 builder/docs; root14 guards and actual21-of22 unchanged assembly pass.
- [x] Root reviews actual frozen contract, runs focused offline checks and bug hunt; migration lock limitation documented.
- [x] Freeze, official archive validate, clean rebuild; publish after owner public bytes verified.
Constraints: no distro/server/DB/HTTP-to-CHIM/provider/installed-game/live access, no native rebuild; source/offline compatibility wording only. Preserve uncommitted debug/memo preparation.
Review: root bughunt reviewed the owner-source migration limit: `lock_timeout='3s'` bounds acquisition waits only; ordinary `CREATE INDEX` holds `SHARE ROW EXCLUSIVE` on `public.eventlog` through commit and can block writers for the full build on large histories. Frozen `writerTransaction` sets no `statement_timeout`, so no three-second build bound is claimed. This is operational risk from source, not a measured delay or runtime failure. Owner accepted the stopped-writer maintenance requirement; publication checks completed below.

Final release review: Published [prealpha.25](https://github.com/Francisco-boop-001/CHIM-DepartmentOfQuestionableDecisions/releases/tag/v0.1.0-prealpha.25) at 2026-10-28T22:13:37Z from immutable source `224d2bb473b86e6087a9711d6a42d716e46d9ba0`, paired with Sealed Fates dev.29 `dd128bb7568e0095423c49e02c0e70a395208a18`. The installable is 621286 bytes, SHA-256 `52569ac52dfcf1814edcabfa1e86f2c730fb83b0cec359e86a5811408348f666`. Root verified the exact 20-file owner closure, actual dev.29 PHP service/memo interface and retained dev.28/dev.27 contracts, 14 focused package guards and 55 protected source inputs. All 250 public source members match Git; only four Department DWPkg members change and the other 21 installable payloads match prealpha.24. The unchanged official archive validator accepted the new Department package without activation or migration. A clean detached-source rebuild reproduced all four assets byte for byte; external checksums and draft/anonymous public downloads match local bytes and GitHub sizes/digests. All 23 prior releases, 131 assets and 46 old tag refs are preserved. Native 0.1.17.0, UI, PCV companion 12, MMP dev.4 and the other owner contracts remain unchanged. Independent bughunt found the owner's first-upgrade index-lock limitation: its three-second timeout bounds acquisition only, not the index build; the owner accepts a stopped-writer maintenance window/admin pre-creation requirement. No runtime acceptance is inferred. Current server/database/HTTP/provider/installed-game/Skyrim proof is unperformed; the 12 known Windows MMP journal-fixture failures remain failures. No distro, live/core/running-game access or DLL compilation occurred. This documentation closure does not alter the immutable tag or assets.


# Queued-letter resume implementation plan

Goal: explicit safe recovery of an existing queued manual letter with truthful reason. Architecture: new Department write wraps existing SF30 owner dispatch under its writer fence; original owner request/document identities persist. Tech: existing PHP/PostgreSQL, JS, C++ companion. Spec: ../specs/2026-10-30-letter-resume-design.md.

- [x] Confirm human authorization and component ownership; isolate worktree at 3342e2d, preserve mouse records.
- [x] Trace owner dispatch, exact protocol, native transport, journal and UI; coordinate short design.
- [x] Backend LUNA/max RED/GREEN: explicit resume mutation/attempt identity, transaction/ownership/fence, bounded reason+canResume projection, unchanged read-only reconcile.
- [x] UI LUNA/max RED/GREEN: explicit same-letter action, truthful reasons, legacy absence, duplicate/unknown/closed/ownership/context guards.
- [x] Native LUNA/max RED/GREEN: exact operation allowlist/payload, true write/access handling, emitted binary/source receipts; no input/mouse changes.
- [x] Root review and focused independent bughunt; fix findings and rerun affected checks only.
- [x] Coordinate isolated TEST2 owner integration/concurrency/read-only trace and cleanup; obtain owner acceptance.
- [x] Build fresh prealpha28 package, exact source/current pins/archive/checksum/clean rebuild verification and publication workflow.
- [x] Commit/push/publish after both reviews; anonymous public bytes and historical asset preservation, task/doc closure.

Review: complete at the stated source/runtime/archive/publication authority. Primary/old worktree clean product baseline preserved; live/game/core untouched. Runtime mouse fix is outside this change.

Checkpoint: root independently verified UI15/15, nativecursor1/1 and package15/15, reviewed actual recovery screenshots. Independent owner found late-committed backdated manual insert can evade maximum-tuple pagination fence; minimal scopedcount cursor correction/regression is required before finalsource/PGfreeze. Native18 build alreadyinflight, no input/mouse changes; finalPHPfixture replay will transparently rebind corrected14PHPsource without needlessDLLrecompile if wire fixtures match. Publication/PG/owneracceptance remainpending.

Final verification checkpoint: frozen29dca91 passed actual6PGgroups/83assertions with45independently hash-checked children,22Department sources,20ownerpins,11coreinputs; ownedPGstopped/scratchremoved andTEST2initialStopped restored. Prior0casefixtureidentityfailure and5casefailedintegrationrun remainpreserved. R12fresh-ingress andbackdatedcursor issues repaired withoutweakeningrestore/replay. RootUI16/package15/nativehost6 andactual4PHPbootstrap->emittedDLL plusnegative pass. Mouse/game/provider/physicaldelivery remainunverified; finalowneracceptance/archive/publication stillpending.

Packaging closure: actualassemblycaughtR13oldPCV24validatoragainstcorrectpublic27PCV25stage. ReusedstrictPCV25auditoratall3calls; actualpublic27+committedsource regression androot16/16packagechecks pass. No runtime/native/PGinputs changed; archiveassembly/reproducibility/publication gates remainpending.

Published prealpha.28 at2026-10-30T17:05:55Z, immutabletag sourceb66568de0b9411bacd114a15e99e118776e81764. Installable633379bytes SHA25673665957569091e4cbd307bb85d65a3f236cafef5f55472fe82ccdb803c7c97b; source285Git-exact,22payloads/18unchanged; all4clean/draft/anonymous assets match,3officialarchivesaccepted/noactivation,26oldreleases143assets52refs preserved. RootandSFownerindependent6PG/83/45childhash+namespace+shutdown proofs,16UI,6nativehost,16package and4PHP->DLL+negative pass. TEST2initialStoppedrestored; no CHIMcore/live/game/provider/actualplayer-letter change. Mousefault/physicaldelivery/gameplay remainunverified. Mainpromotion/docclosureonly; immutabletag/assets unchanged.

# PCV receipt and mouse-input repair — 2026-10-30

Goal: a queued input must be shown truthfully and followed automatically without replay; independently identify the text-edit mouse lock. TEST source/offline only; never alter CHIM core, live, installed files or the running game.

- [x] Reuse clean isolated workspace at 8daa9c2; inspect captured evidence and receipt lifecycle.
- [x] LUNA/max: reproduce early prepared receipt; implement bounded, context-fenced receipt polling and automatic owner scene read, preserving replay/draft locks.
- [x] LUNA/max: trace native/PRISMA input lifecycle against captured source; no safe correction proved. Companion-only onset counters remain the missing TEST game gate; do not patch foreign/core input.
- [x] Root review, focused verification and bug hunt; independently inspect queued/Active screenshots and real-interval older-owner-read race. PCV7/7 and connection4/4 pass; mouse remains unresolved.
- [x] Assemble prealpha29 from exact public28 baseline; 20 payloads including native18 and PCV13 unchanged; official consumer/checksums/clean rebuild pass.
- [x] Commit, push, publish and verify all four public assets; mouse and Skyrim acceptance remain open.

Design: prepared means queued, never delivery failure/success. Poll read-only at 2-second intervals for at most 30 seconds per operation/view; no overlapping reads or automatic resends. Cancel stale view/auth/scope work. Refresh owner state after a terminal receipt, without recapturing nearby actors unnecessarily. Preserve manual refresh and unknown-operation locks.

Review checkpoint: root independently reproduced the queued-receipt red error in Chromium (root-pcv-before.log); no CHIM/native/game execution. Mouse report reviewed and corrected to a companion-only future trace: no CHIM/PRISMA patches, hook or foreign sink reordering. Source evidence does not establish the private CHIM suppression flag at onset, so no speculative mouse fix will ship. Packaging review corrected checksum coverage to include the audit JSON as well as both ZIPs. All runtime/native/owner inputs remain fixed apart from app.js and Department version metadata.

Review: published prealpha.29 at 2026-10-30T21:23:51Z, source 6f540338f9910b7e24127a961c41ceeda55a9547. Root independently inspected queued/Active rendering, real 2s follow-up, exactly one send and older-owner-read race; PCV7/7, connection4/4, package5/5 pass. Source287Git-exact, native18/PCV13/owner contracts unchanged, all four clean/draft/anonymous assets exact; 27 old releases/147 assets/54 tag refs preserved. No DLL recompilation, CHIM core/live/game/installed modlist/server/DB/provider changes. Mouse lock remains unresolved, requiring companion-only TEST onset evidence; this documentation closure does not change tagged runtime bytes.

# Sealed Fates dev.31 consumer port — verified publication

Authorization: the human request in “Sealed fates plugin” explicitly asks for coordinated NPC-independent delivery, safeguarded TEST2 verification, and publication. No live server, installed files, running game, provider or CHIM core access. Any server run requires the coordinating chat to warn the human and agree an exclusive TEST2 window first.

- [x] Reuse the clean isolated branch from published prealpha.29; verify the direct human authorization and owner handoff.
- [x] Add the exact dev.31 closure of 21 files, including preprocessing.php. Preserve all 16 older maps and extend the explicit capability and pending/resume gates.
- [x] Keep the existing native protocol. Use one fixed hint that explains dev.31 polling and earlier versions' NPC reports; make Interaction On conditional where that control exists.
- [x] Independently verify all 21 source members in the anonymous public owner DWPkg against the handoff and tagged Git bytes.
- [x] Review the production adapter and UI changes. Run the source, interface and resume checks; inspect the rendered cold-recovery panel.
- [x] Prepare and lint the opt-in dev.31 API/PG harness: 11 groups, actual cold helper initialization, unprofiled zero-nearby-NPC saved 500-gold recovery, concurrency, refusals and existing relevant controls.
- [x] Freeze the candidate, obtain owner review of the runner, then run only after the coordinated warning/window. Verify namespace, source, database and child identities; prove owned cleanup and initial stopped-state restoration.
- [x] Verify reproducible packages, exact source bytes, the host archive consumer, checksums and public downloads; then commit, push and publish the paired consumer release.

Review: all 21 public owner archive members match the public handoff; all 16 older map bodies are preserved. Native18, PCV25/companion13 and the other owner pins remain unchanged. Root explicitly invoked the PHP source/interface/resume scripts: three PASS results, with two Linux-only bootstrap/fsync gates still deferred. Both focused UI cases passed; root also reran and inspected cold recovery. The worker's initial no-script PHP invocation is retained as INVALID_NOT_EXECUTED and is not verification.

The cold write path reaches qd_runtime_with_owned_connection → correspondenceNativeConnection → correspondenceEnterRuntime before observedExecutor. The positive cold API fixture must stage the real helper and owned state without preloading the helper. This source trace does not replace the pending actual API/PG run. The mouse lock and Skyrim/native delivery remain unverified.

Final offline review: the 11 selected groups bind 25 unique source inputs, 21 public owner pins and the captured helper hash. The cold saved-500 checks assert actual delivery generation 7; passive/Off/generation/real 46-second expiry must return queued/executor_unavailable, while pending/changed restore must return stale_context without writes. The test fixture adds only the captured host BIGINT column, not a production schema change. Root lint, source inventory and whitespace checks pass. TEST2 has not been entered; the full candidate must be clean and commit-bound before the coordinated warning/window.

Review: prealpha.30 published 2026-10-31T00:55:07Z from immutable source 496f816356ce0af8d6b4fb67e720f90e9bba0ebe. Both maintainers independently accepted actual TEST2 API/PG run 20261031T004858Z-6954a1bb: 11/11, 137 assertions, 25 Department + 21 owner Git inputs, 12 captured core files and 52 raw child trace/stream triples. Exact once/concurrent saved 500-gold recovery, generation 7, genuine 46-second expiry and restore/no-renewal postconditions passed. Earlier two pre-API runner failures are retained as failed evidence. Owned PG stopped/scratch removed, all leases released, initial TEST2 stopped restored, existing host listener unchanged; no live/game/core/provider/installation access. 297 source files match Git, official archive accepted, all four clean/draft/anonymous assets exact, 28 old releases/151 assets/56 refs preserved. Source tag and assets remain immutable; this completion changes documentation only. Mouse capture and physical Skyrim/native delivery remain unresolved/unverified.

# Focused bug hunt — 2026-10-30

Scope: current prealpha.30 source, recent PCV receipt polling, PRISMA input lifecycle, and Sealed Fates recovery. TEST source/offline evidence only; no CHIM core/live/running-game/installation changes, server runs, DLL builds or publication.

- [x] Trace reported mouse capture and relevant native/CHIM/PRISMA boundaries against captured sources; separate confirmed defects from runtime hypotheses.
- [x] Review receipt polling and recovery failure/race paths; create minimal offline reproductions for concrete candidates.
- [x] Review version/identity and saved-letter recovery boundaries against the current owner source; avoid unaffected suites.
- [x] Write ranked findings with file/line evidence, reproduction results and remaining limits; close the review checklist.

Review: focused hunt completed against exact published prealpha.30 source bytes. Two new defects reproduced with an isolated browser/fake bridge: an empty complete waiting-letter scan loses an uncertain local paid-send lock and permits a second request; a local native target-loss stale_context clears global UI access and both PCV/letter drafts. Two control probes passed, both safety assertions correctly fail. All 21 public dev.31 owner pins match. Ranked evidence and minimal suggested fixes: artifacts/department-bughunt-20261030/FINDINGS.md. No product fixes or publication performed; no server/DB/DLL/game/live/core/installed-file access. Mouse remains unlocalized and needs a TEST onset trace; browser success is not native proof.

# Two-defect repair and prealpha.31 release — 2026-10-31

Spec: repair the two reproduced findings in artifacts/department-bughunt-20261030/FINDINGS.md. Preserve unresolved operation IDs/fingerprints/transfer locks across discovery absence; release only through existing definitive same-ID reconciliation. Use actor-specific native refusal without weakening genuine authentication/save/scope invalidation. TEST/offline only; no CHIM core, live, installed files, running game, provider or server/DB calls. A companion DLL rebuild is necessary for the native error-code fix; build once after source review.

- [x] LUNA/max: regression RED then minimal UI recovery fix and targeted GREEN, including pagination/empty/nonempty omission and definitive reconciliation.
- [x] LUNA/max: regression RED then native target-loss code fix; preserve true scope/auth refusal, review before one isolated DLL19 build.
- [x] Root spec/code review and independent targeted reproductions; check relevant replay/privacy/failure edges without broad suites.
- [x] LUNA/max: source-bound prealpha.31 package from exact public30 plus reviewed DLL; clean reproducibility, checksums and archive-consumer verification.
- [x] Root final audit, commit/push/prerelease publication, anonymous asset/history verification and clean main promotion.

Review: completed at the source, offline fixture, archive and publication authority described below. Mouse capture is a separate unresolved issue and is not repaired by these fixes.

Source-freeze review: root accepted the narrow UI deletion and actor-only native error reclassification; actual replay probe now passes3/3 with original ID retained/one compose/no external request, and source-emitted actor-error UI probe preserves connection/both drafts with no resend. Worker4repair regressions and privacy/limited/stale controls passed; root reviewed the screenshot. Native27 sources are frozen and unchanged during the single build;6hosttests passed, DLL compilation and PE/emitted-validator/package gates remain pending. No server/DB/WSL/core/live/game/installed-file access.

Final review: prealpha.31 published 2026-10-31T09:19:59Z from immutable source 5a148429c9f182062091148212e80b32f7a66dd2. LUNA/max implemented the two defects; root reviewed the runtime changes and an independent LUNA/max source review found no blocker. Unknown paid-letter tests RED then GREEN 4/4, paginated-server-accurate and actor-unavailable/auth controls passed; root original replay 3/3 and source-producer-to-real-UI probe passed with exactly one compose and no external requests. One native DLL19 build passed six host tests; root verified all 27 native inputs and 14 PHP fixture sources against Git, actual PE version/exports and four actual serialized PHP bootstrap cases through the emitted DLL validator. The separate synthetic all-five-ready envelope is not actual PCV owner-readiness proof. Four focused package tests passed; 300 source files are Git-exact, 22 installable members retain 19 unchanged payloads, the inner Department delta is only manifests/checksums, and internal/external checksums match. All four clean-clone outputs and draft/anonymous public downloads are byte-identical; the captured unmodified official archive validator accepted without activation or migration. The 29 prior releases, 155 assets and 58 old tag refs remain unchanged. Installable: 634879 bytes, SHA-256 029c33426c1e620b649ad3b6c8e6800d15819856b04a76846b1465f4d765708d. Existing owner contracts/pins, CHIM DLL/core, input handling and replay/save/auth fences remain unchanged. Nonblocking review note: the builder allows an unused native/CMakeLists.txt delta; this candidate leaves that file and the locked recipe unchanged. Preserved setup/precondition failures are not counted as successful verification. No server/DB/provider/WSL/live/running-game/installed-file access. Mouse capture and physical Skyrim delivery remain unresolved/unverified. This documentation closure does not change the immutable release tag or assets.

## MMP authoring source correction — 2026-10-31
- [x] Reproduce and fix missing native MMP delivery, write/capability tracking and AI wait.
- [x] Extend strict PHP/JS/native optional authoring DTOs; pin exact dev.5 owner and sync canonical assets.
- [x] Run26ownerchecks,6nativehost suites, fullDLLbuild and actual integrated browser fixture; independent review approved.
- [ ] Database/provider/Skyrim acceptance deferred by direct source-checks-only instruction.
Review: source candidate prealpha.32/native0.1.20; primary, installed and live remain untouched. Windows legacy journal fixture failures reproduce on unchanged baseline; no durability guard relaxed. See docs/MMP-AUTHORING-CANDIDATE.md.

## Evidence desk integration - 2026-11-01
- [x] Add RED/GREEN intent and assessment regressions across PHP, JS and native boundaries.
- [x] Extend strict bounded DTO validation; preserve legacy shapes.
- [x] Sync frozen dev.6 editor and exact source pins; update local candidate versions.
- [x] Review source diff and record source-only verification limits.

Review: PHP43/43, actual JS bridge and actual Department shell/editor fixtures pass. All11 exact dev.6 pins and synchronized asset bytes pass; dev.3/dev.4/dev.5 maps remain unchanged. Single MMP masthead and PHP/JS/native Unicode blank-reason parity corrected. Root verified native six-suite pass, then final parity rebuild and targeted Contract pass. Legacy Windows contract68/80 retains the same12 journal-fsync failures; no guard relaxed. Source-only, unpublished/uninstalled; no WSL/DB/provider/live/game access. See docs/MMP-EVIDENCE-DESK-CANDIDATE.md and common integration-report.md.

## Sealed Fates dev.32 compatibility candidate (2026-11-06)

- [x] Verify the exact owner package and show the prealpha.33 adapter rejects dev.32.
- [x] Add exact dev.32 pins and preserve dev.31 capabilities and earlier maps.
- [x] Verify real packaged source, tamper rejection and the normal installable ZIP.
- [x] Record the result and verification boundaries for the Sealed Fates owner.
- [x] Commit the reviewed source, verify the draft assets, publish, and confirm the public bytes.

Review: exact dev.31/dev.32 owner loader and read/commit fixture checks passed. Historical source maps are byte-identical. Captured CHIM archive validation accepted both packages without activation. The normal candidate ZIP changes only the Department server package and rebuilds identically. No runtime, installation or publication work.

Published v0.1.0-prealpha.34 from b5b10ed58fe85d5821f765fd86954c70e295b2f7. All five public assets matched the verified draft and local files. The MO2 ZIP SHA-256 is a6bb404d1b1afc163caca4479088df3bbaf8cfe68898b4d3b9842062a922c134. Installed HTTP, PostgreSQL and Skyrim remain untested.

## Offline expired-scene send lock (2026-12-03)

- [x] Trace the reported stale_revision refusal and preserve the uncertain-send fence; adversarial design review.
- [x] Add failing regressions, then fix exact native refusal recovery and automatic owner-state refresh.
- [x] Independently run focused native/UI checks and syntax validation.
- [x] Run GPT-6.2 Astra/high adversarial review; fix verified findings and repeat relevant checks.

Review: Fixed the exact fresh, correlated HTTP409 stale_revision refusal without broad 4xx or unknown unlocks. Drafts and original operation/scope/scene fences remain intact. Added automatic owner refresh and fenced all four status publication paths against pre-refusal snapshots. Astra/high found and closed delayed Arm/End readbacks and a missing per-view epoch initializer; final re-review found no remaining correctness issues. Coordinator independently passed 10 focused browser cases, targeted native policy 1/1, two real PHP serializer responses through the native parser/classifier, and Plugin.cpp syntax-only compilation. Final source hashes remained unchanged during checks. Receipt: artifacts/department-pcv-stale-refusal-20261203/verification.json. Offline only: no DLL, install, commit, push, publication, WSL, core, servers, database, providers or running-game access.
## Alpha.3 expired-scene PCV release

- [ ] Seal only the reviewed fix, version metadata and owned task notes; verify the commit export.
- [ ] Build the companion from clean source, validate PE identity and package exact unchanged plugin payloads.
- [ ] Run focused packaged UI/native checks and final GPT-6.2 Astra/high release review.
- [ ] Push tag, verify draft assets, publish, verify anonymous downloads, then advance discovery main non-force.

Review: Pending. No installed-game, live, WSL, CHIM core, database or provider access. Draft download verification uses authentication; public verification follows publication. A repeated package build reuses the single compiled DLL and proves packaging reproducibility only.