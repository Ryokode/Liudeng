# Liudeng · 留灯

**English** · [简体中文](README.zh-CN.md) · [Download v1.1.1](https://github.com/Ryokode/Liudeng/releases/tag/v1.1.1)

A quiet room you can open offline. Write down something you wanted to share, leave a letter unsent, or watch the snow fall for a few minutes.

![A sleeping cat and a warm lamp by a rainy window, beside a writing space.](docs/images/en-night.png)

**The app starts in Simplified Chinese.** Open **设置** in the navigation bar and choose **语言 · English**. Your language preference stays on this device. Changing languages leaves your writing intact. You can use Liudeng offline without an account or an API key. Each window starts in **Write** mode without automatic replies. Optional local replies come from a collection of handwritten lines selected by topic and a few keywords. They can miss the point. Liudeng cannot assess your mental health, monitor your safety, or call for help.

**Online chat (联网模型)** replaces local replies after setup. Enter a trusted HTTPS Chat Completions base URL, model ID and key. Each submission sends your new text and up to six completed online exchanges without further prompts. Switching to either offline mode clears the session key and context. Providers may log requests or charge for usage.

Use a short-lived, limited credential or a gateway you control. Never put a shared provider secret in a distributed client. [Privacy and limitations](docs/PRIVACY.md).

For an optional external reply, enable **Ask API (问 API)** in Settings. Supply a trusted HTTPS Chat Completions endpoint, model name, and key. You can preview the selected message before each request. The provider may retain content or charge for usage.

## A room of your own

Open **Mood** to check in, revisit a day or see how a week or month felt. A tap on a face starts an entry. You choose whether to save it. Your notes and check-ins share one collection, with room for 400 entries. The calendar never infers feelings from what you write.

In **Settings**, try seven palettes, follow system colors or let the room change with the time of day. Pick a view separately. The evening train crosses the bay, the cat stirs when touched, and the lamp dims to your liking. All four scenes work offline. On a phone the five pages sit along the bottom. On a wide display you can collapse the side navigation.

| Evening train | Settings |
| --- | --- |
| ![A train crossing a bay at dusk](docs/images/en-dusk.png) | ![Appearance and motion controls in Settings](docs/images/en-settings.png) |

## Choose a download

Open [Releases](https://github.com/Ryokode/Liudeng/releases/tag/v1.1.1) and expand **Assets**. Choose the Android, iOS, Mac or Windows package that matches your device. If you installed a previous build under the same version number, export an encrypted backup before updating.

| Home on Android | Mood calendar | Phone settings |
| --- | --- | --- |
| ![Check in from the home screen](docs/images/en-phone.png) | ![Choose a date in Mood](docs/images/en-calendar.png) | ![Choose a theme or view on Android](docs/images/en-phone-settings.png) |

| Platform | How to start | Saved entries |
| --- | --- | --- |
| iPhone and iPad · iOS 16+ | Experimental unsigned IPA. Requires compatible signing and provisioning before installation. No device testing yet. | Passphrase-encrypted in private WKWebView storage |
| Android 10+ | Install the universal APK. Use an up-to-date Android System WebView. | Passphrase-encrypted in the app’s private WebView storage |
| Apple silicon Mac | Open the DMG or extract the Mac ZIP, then open 留灯.app. | Passphrase-encrypted in the app container |
| Windows x64 / ARM64 | Extract the complete matching ZIP and open Liudeng.exe. Microsoft Edge is required for the app window. | Passphrase-encrypted in the local Edge profile |

**v1.1.1 is a test build.** Android was tested on an Android 15 ARM64 emulator. Physical phones and the Windows launchers still need device testing. The Windows launchers are unsigned. The Mac build is ad hoc signed and has not been notarized by Apple. Keep operating system protections enabled.

## Spend a few minutes in the room

- **Write (此刻).** Switch between writing only and local replies (短句). Enter starts a new line. Cmd/Ctrl + Enter adds your text to the room. Choose one of six reply styles in Settings. If a line feels off, use 没说到点上 to replace it, remove it, or pause replies.
- **Take a break (小歇).** Pet the cat, pick a note, read a short story, or set a timer for 1–60 minutes. Sound fades out if you turned it on. There is no alarm or automatic reminder.
- **Unsent letters (未寄信).** Start with a prompt or practice opening and ending a conversation in fictional situations. The app never reads contacts or sends messages to them. You can protect one draft with a separate passphrase. Drafts are excluded from collection backups.
- **Collection (收藏夹).** Search, tag, filter by date, or continue a saved letter while keeping the original. You have 30 seconds to undo the latest removal.
- **Continue elsewhere (接着聊).** Review what to copy. Only your last message is selected by default. Drafts, saved entries, notes, and local replies are excluded.

| Morning by the sea | A snowy night |
| --- | --- |
| ![A lighthouse and sailboats in the morning light](docs/images/en-dawn.png) | ![A lit cabin below snowy mountains](docs/images/en-snow.png) |

## Before you leave

Conversations and unsaved letters normally disappear when you close or reload the window. Esc covers the screen, but anyone can uncover it. Use 锁上 to lock the encrypted collection on Android, iOS, Mac, and Windows. Keep your passphrases safe. They cannot be recovered.

Collections do not sync automatically. Before changing devices, browsers, file locations, or versions, export an encrypted backup and check that you can restore it. Keep the old copy until you finish checking.

## Start developing

Clone the repository and run the following commands with Python 3.10+ (on Windows use `py -3` in place of `python3`). The shared interface builds with the Python standard library.

```sh
git clone https://github.com/Ryokode/Liudeng.git
cd Liudeng
python3 -B dev.py --check
python3 -B dev.py
```

Edit the interface and local replies in `src/`, then rerun the build. The default command compiles the Windows client resource and runs reply and architecture tests when Node is installed. Use `python3 -B dev.py --test` with Node.js 22+ and Chromium to test the shared client. Set `LIUDENG_CHROMIUM` to the browser executable if needed.

For Android, install a JDK, Android SDK Platform 35 and Build Tools 35.0.0. Set `ANDROID_HOME` to the SDK directory. Run `python3 -B dev.py --android` to build `out/Liudeng-Android-dev.apk`. This uses a separate app ID, storage and local development key. No release key is needed. Build the unsigned iOS preview with Xcode and `python3 -B ios/build.py`. Native sources live in `ios/`, `android/`, `mac/` and `win/`. Build the Mac app on Apple silicon with Xcode Command Line Tools and `zsh mac/build.zsh release`. For Windows EXEs, use Go 1.23+ and `python3 -B win/build.py --exe`. Never commit signing material or personal data.

## Documentation

[User guide](GUIDE.md) · [Privacy](docs/PRIVACY.md) · [Client architecture](docs/ARCHITECTURE.md) · [Build and test](docs/BUILD.md) · [Test coverage](docs/TESTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [Release checklist](docs/RELEASE.md)

## License

No open-source license has been selected. Windows launcher packages include the Go runtime license separately.
