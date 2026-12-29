# Test coverage

[Detailed notes in Chinese](测试记录.md)

Run commands from the [build guide](BUILD.md) using synthetic text and isolated profiles.

## Version 1.3.0

- A synthetic round trip between 1.3.0 and 1.2.2 preserved a full-length time letter, a check-in, an unsent letter, a calendar note, a tag, a pin and an archive flag. An older reader can show sealed text after unlock.
- Run the isolated suite. The layout and seasons checks cover touch, mouse, keys, compact screens, saved options, 24 month and hemisphere combinations, silent launch, custom mixes and motion settings. Appearance checks cover the cat's touch zones and interruption.
- Mailbox checks cover month ends, leap years, local date changes, failed saves, pending and ready letters, locking, pagination, trash, backups and WebDAV previews. Mood checks include partial periods, archive handling and date navigation.
- Run the Mac restart and exchange scripts on a clean local copy. The restart test includes a sealed letter, the seasonal selection and desk layout. Use only synthetic test credentials.
- The Android 15 emulator check used the same embedded HTML in a temporary test host. Ten native taps exercised the season, desk, letter and mailbox. The app paused, resumed and restored its preferences after a cold start. Physical device performance and listener acceptance still require manual checks.

## Version 1.2.2

- In a separate loopback HTTPS test, the production Java adapter made ten requests to a disposable TLS server. The test verified conditional creation, read-back, a 304 response, conflicting writes, authentication failure and redirect refusal. Web Crypto read back all three synthetic records. The fixture used process-local trust. No provider credentials or public WebDAV accounts were involved.

- Run `node tests/keychain.cjs` after building the Mac and Android pages. The synthetic bridge checks five opt-in slots, a rejected prompt, cancelled and late responses, salt mismatch, manual entry, deletion and separation from auto-sync. Mac check builds use memory fixtures and native key derivation. The real system authentication prompt and login Keychain remain manual checks.
- Another window's disconnect prevented an authenticated read. A corrupt or oversized local profile could be cleared without changing the collection. The sync planner held a returning old entry for review after it disappeared from both sides.
- The published 1.2.1 Windows page created an encrypted collection, independent draft and backup with fictional data. Version 1.2.2 preserved pins, archives, tags, check-ins and addressed letters. A repeat import left the local copy unchanged. Version 1.2.1 restored the new export, which excluded drafts.

- `tests/autosync.cjs` covers default-off setup, cancelled consent, first sync with an empty collection, encrypted restoration on unlock, foreground checks, coalesced saves, conflicts, offline and conditional reads, stale credentials, missing files, cancellation and failed profile writes or removals. `tests/sync.cjs` uses a controlled clock for backoff and checks that profile tampering and the wrong local key fail closed.
- The Mac check verifies the isolated profile file across two processes. On restart, it checks the locked state, unlocks Saved, reads the test server and uploads a new check-in. A disposable Android 15 ARM64 emulator ran the development APK with a test-only in-process WebDAV peer. It exercised activation, lock and unlock, activity pause and resume, a delayed write, a periodic check and disconnection. External networking was disabled.
- Sample the cat's anticipation, peak and settling shapes. Verify that a new touch and a system motion change clear the animation without leaving a hidden pose active.
- Exercise the sync planner and Web Crypto with `node tests/sync.cjs`. The isolated browser suite also runs `tests/cloud.cjs` with simulated Mac and Android bridges and a portable fetch adapter. Cases include selective upload and receive, edited moods, metadata, expired sessions, cancellation, concurrent changes, missing strong ETags and local failure after a verified remote write.
- The Mac check build intercepts its own requests using an in-process URL protocol. Run `javac --release 11 -d tests/build android/WebDAV.java tests/WebDAVCheck.java` and `java -cp tests/build app.liudeng.room.WebDAVCheck` in a disposable JVM to test the Android adapter. Both use synthetic data. No production provider was contacted.
- A local Mac check and a disposable Android 15 ARM64 emulator exchanged encrypted fixtures in both directions. The emulator checked selective receipt from a 2,000-item file at the byte limit. Provider-specific WebDAV behavior, physical Android devices, Windows and iOS device behavior remain unverified.

`python3 -B dev.py --isolated --test` includes selection and input-method checks, practice, six scenes, timer cancellation and a long conversation at four viewport sizes. Use `node tests/rest.cjs --real` separately for a full minute of playback timing.

- Verify a file before collection setup and while unlocked. Compare local storage before and after, including mismatched tags, cancellation, bad passphrases, malformed data and a different record order.
- Add, remove and undo a leap-day note, then reopen it in a different time zone. Check the original entries and mood counts, exact tag filters, archive and trash separation, and lock cleanup.
- Enter and exit writing focus with a backward selection. Check composition, cover, draft controls and six viewport sizes. Android Back exits focus before leaving Letters.

## Shared coverage

- Reply routing covers 177 baseline scenarios plus context and style checks. Language tests cover Chinese first launch, English switching, persistence, unchanged writing and narrow layouts.
- Mock API tests check opt-in, destination validation, redirection policy, excluded local history, the six-exchange limit, cancellation, credentials in headers only and rejection of direct key echoes. They do not contact a paid provider.
- Browser tests cover input methods, reading sizes, six practice scenes, collection search, backup imports, invalid passphrases, duplicate handling and rest timers.
- The phone home test covers six viewport sizes in two languages at regular and maximum reading size. It checks the first screen, touch targets, prompt and reply menus, online consent, text selection, orientation changes and the visible area above the dock.
- Backup tests compare edited check-ins with earlier versions, exercise explicit keep and replace choices, and check 400, 401 and 2,000 entries, long letters, competing writes and list position after editing row 80. Mixer tests check slider values, visible labels, accessibility text and gain after a scene change.
- Version 1.2.1 checks include removing and undoing row 80 on desktop and phone, suspended undo timers, and backups containing both versions of one check-in. A separate compatibility run used the published 1.2.0 Windows page with fictional text. It opened the encrypted collection and letter draft in 1.2.1, then restored a new export in 1.2.0. An Android 15 emulator with WebView 124 exercised the new composer with the system keyboard.
- `node tests/storage.cjs` holds a Web Lock across a confirmed draft clear, simulates suspended timers, checks the final encrypted copy on reload and exercises conflicts, mixed restores and failed writes. The model tests also merge 2,000 addressed letters across languages. Mobile package tests simulate a pause. Mac restart tests cover quit and blur while edits are pending.
- The isolated test suite includes `node tests/ambience.cjs`. It checks sixteen generated sound buffers, scene selection, animation timing, cat-only output, privacy mute, narrow layouts and silent restart. Use `node tests/rest.cjs --real` for the one-minute fade test.
- Appearance tests exercise seven palettes, clock boundaries, reduced motion, lighting, rail state and offline persistence. Scroll tests use emulated touch and an automated pointer drag in Chromium, including forced colors and clearance above the dock.
- Calendar tests cover explicit saves, repeated entries, editing, removal, undo, leap days, timezone changes, weekly totals, language switching, encryption and exclusion from simulated online requests.
- Mac tests use a separate container for restart and cross-platform encrypted backup checks. Android tests load the packaged page with a simulated host. The APK test exports a fictional note and check-in together for a restore into the Windows client. On an isolated Android 15 ARM64 emulator, an in-place upgrade with the same signing identity preserved the encrypted note. A cold start recovered a new check-in and a selected palette. Device colors, the evening train, scrolling and bottom navigation were exercised.

The iOS preview was cross-built without the iPhoneOS SDK. The packaged HTML was exercised in isolated Chromium with a simulated share sheet, including Chinese first launch, English persistence, phone and tablet layouts, the cover callback and encrypted export to Windows. Native iOS installation, storage, keyboard and sharing still need device checks.

Real device biometrics, provider-specific CORS, physical Android and Windows devices, Mac distribution signing and notarization remain outstanding. No independent security audit has been conducted.
