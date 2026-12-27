# Test coverage

[Detailed notes in Chinese](测试记录.md)

Run commands from the [build guide](BUILD.md) using synthetic text and isolated profiles.

- Reply routing covers 177 baseline scenarios plus context and style checks. Language tests cover Chinese first launch, English switching, persistence, unchanged writing and narrow layouts.
- Mock API tests check opt-in, destination validation, redirection policy, excluded local history, the six-exchange limit, cancellation, credentials in headers only and rejection of direct key echoes. They do not contact a paid provider.
- Browser tests cover input methods, reading sizes, six practice scenes, collection search, backup imports, invalid passphrases, duplicate handling and rest timers.
- Mac tests use a separate container for restart and cross-platform encrypted backup checks. Android tests load the packaged page with a simulated host. The earlier Android build was also exercised on an Android 15 ARM64 emulator.

Real device biometrics, provider-specific CORS, physical Android and Windows devices, Mac distribution signing and notarization remain outstanding. No independent security audit has been conducted.
