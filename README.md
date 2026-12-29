# Liudeng · 留灯

**English** · [简体中文](README.zh-CN.md)　 |　 [Download v1.3.0](#downloads) · [User guide](GUIDE.md) · [What’s new](CHANGELOG.md)

A quiet place to put the words you almost sent.

Write a line, leave a letter unsent, or listen to the last train cross the bay. **Liudeng opens in Write mode, with sound off.** You can stay offline, without an account, an API key or a reply.

**First launch is in Simplified Chinese.** Choose **设置 → 语言 · English** to switch. Liudeng remembers your choice on this device and leaves your writing as you wrote it.

## Six windows, sixteen sounds

| Rainy night · Soft rain or rain on the eaves | Morning sea · Rolling surf or sea breeze |
| --- | --- |
| ![A white cat asleep beside a lamp at a rainy window](docs/images/en-night.png) | ![A sail passing a lighthouse in the morning light](docs/images/en-dawn.png) |
| *Rain writes on the glass, then starts over.* | *A sail stitches dawn into the sea.* |

| Evening train · Distant train or rustling reeds | Snowy cabin · Snowfall or a crackling hearth |
| --- | --- |
| ![A train crossing the bay at dusk](docs/images/en-dusk.png) | ![A cabin lit against the snowy mountains](docs/images/en-snow.png) |
| *Dusk takes the window seat.* | *Snow hides the way. A light remembers.* |

| Summer fields · Cicadas or a brook | Midnight city · Traffic or an air conditioner |
| --- | --- |
| ![Rice fields and a cottage under summer clouds](docs/images/en-summer.png) | ![A bus passing neon rooftops under a crescent moon](docs/images/en-city.png) |
| *A small road winds through the rice fields.* | *A bus crosses the last pool of light.* |

Open **Scene → Seasons** to see cherry blossoms, summer fireflies, maple leaves or snow. Pick one season to keep it, follow the months in either hemisphere or turn seasonal details off. The setting uses your local date without requesting location. **Seasonal sound** is optional.

Open **Arrange the desk** to move six objects, put them away or try another finish. Save the layout on this device or undo a change.

Tap **Sound** to listen. By default, sounds follow the view. Switch on **Mix independently of the view** to blend sixteen sounds and save a favorite combination. All sounds are generated locally without a microphone.

- **Pet the cat.** Touch its face, back or front paws to see it look outside, roll over, stretch or yawn. Turn on **Soft cat snores** and lower **Ambience** to zero to hear just the cat.
- **Take a break.** Set a timer for 1–60 minutes. Both sounds fade over the last 12 seconds and end without an alarm. Hiding the room stops playback.
- **Settle in.** Keep a favorite view or follow the local clock. Choose from seven palettes, dim the lamp, turn off weather effects or reduce motion.

## A little room on any screen

| Write | Mood | Settings |
| --- | --- | --- |
| ![Writing space on a phone](docs/images/en-phone.png) | ![A month in the mood calendar](docs/images/en-calendar.png) | ![Appearance controls on a phone](docs/images/en-phone-settings.png) |

On a phone, start typing just below the window. Tap **Write** to choose a reply mode or **Find a prompt** when you want an opening line. On a larger screen, collapse the side rail for more writing space. Press Enter for a new line and Cmd/Ctrl + Enter to add your words to the room.

**Write and save.** Choose **Save** for anything you want to keep. Unsaved writing normally disappears when you close or reload the window. In **Mood**, pick a face for today or an earlier day and look back over a week or a month. Select a bar to revisit those days or expand the previous period to compare counts. You choose the feeling yourself. Check-ins and other saved items share a limit of 2,000 entries or 1,800 KB, whichever comes first.

**Write to your future self.** In **Letters**, choose **Seal for later**, pick a future date and confirm. Open **Time mailbox** when the day arrives. These letters belong to your encrypted collection and can be backed up and synced. The mailbox checks the local date on each device. Changing the clock or using an older client can reveal the text early after unlock.

**Leave a letter unsent.** Bring your own messages into a letter. When you add more, only new paragraphs are preselected. You can also try a difficult conversation in a fictional scene. Liudeng never contacts the recipient. You can protect one draft with a separate passphrase. Collection backups exclude that draft.

<details>
<summary>See desktop settings</summary>

![Desktop controls for appearance, scenery and motion](docs/images/en-settings.png)

</details>

## Downloads

[v1.3.0 test builds](https://github.com/Ryokode/Liudeng/releases/tag/v1.3.0) · [Source ZIP](https://github.com/Ryokode/Liudeng/releases/download/v1.3.0/Liudeng-Source-v1.3.0.zip) · [SHA-256 checksums](https://github.com/Ryokode/Liudeng/releases/download/v1.3.0/SHA256SUMS.txt)

| Device | Download | Before you install |
| --- | --- | --- |
| Android 10+ | [Universal APK](https://github.com/Ryokode/Liudeng/releases/download/v1.3.0/Liudeng-Android-v1.3.0.apk) | Update Android System WebView. Testing includes an Android 15 emulator. |
| iPhone and iPad · iOS 16+ | [Unsigned IPA](https://github.com/Ryokode/Liudeng/releases/download/v1.3.0/Liudeng-iOS-v1.3.0-no-sign.ipa) | Experimental arm64 build. Requires signing and provisioning before installation. No device testing yet. |
| Apple silicon Mac · macOS 13+ | [DMG](https://github.com/Ryokode/Liudeng/releases/download/v1.3.0/Liudeng-Mac-arm64.dmg) or [ZIP](https://github.com/Ryokode/Liudeng/releases/download/v1.3.0/Liudeng-Mac.zip) | Open the disk image or extract the ZIP, then open 留灯.app. Ad hoc signed, without Apple notarization. |
| Windows | [x64 ZIP](https://github.com/Ryokode/Liudeng/releases/download/v1.3.0/Liudeng-Windows-x64.zip) or [ARM64 ZIP](https://github.com/Ryokode/Liudeng/releases/download/v1.3.0/Liudeng-Windows-ARM64.zip) | Extract the entire archive and run Liudeng.exe with Edge installed. Both launchers are unsigned and await device testing. |

Keep system protections enabled. The iOS preview was cross-built without the iPhoneOS SDK. Only its packaged interface was tested with a simulated host. See [test coverage](docs/TESTING.md).

## What stays on your device

With [encrypted WebDAV sync](docs/SYNC.md), you can share Saved entries including time letters, moods and calendar notes across devices using a folder you control. Review the first transfer. **Auto-sync is off by default.** Enabling it saves an encrypted connection on this device and resumes foreground sync when you unlock Saved. Drafts and Trash stay local.

On Mac you can opt in to Keychain separately for Saved, each draft, backups and sync. Each request requires system authentication. Keep an independent copy of your passphrases.

**Back up before updating or moving devices.** Saved collections are encrypted with your passphrase and sync only if you opt in. Export an encrypted backup and verify that it restores before removing the original. Lost passphrases cannot be recovered. Esc covers the screen for a moment of privacy. Use **Lock** to protect the collection.

<details>
<summary>Optional replies and what leaves the room</summary>

- **Local** picks from prewritten lines using topics and keywords. A line can miss the point. You can replace it, remove it or return to **Write**.
- **Ask API** lets you preview one selected message before sending it to an external provider.
- **Online** sends each new submission and up to six completed online exchanges without asking again. Switching to Write or Local clears the session key and chat context.
- **Copy for chat** opens an editable preview with only your last message selected by default. Copying does not send it anywhere.

For either API option, use a trusted HTTPS Chat Completions endpoint, a model ID and a short-lived, limited key. Providers may retain requests or charge for use. See [privacy and limitations](docs/PRIVACY.md).

</details>

Liudeng cannot assess your mental health, monitor your safety or call for help.

## Build and contribute

Start with Python 3.10+ and Git. On Windows, use `py -3` in place of `python3`.

```sh
git clone https://github.com/Ryokode/Liudeng.git
cd Liudeng
python3 -B dev.py --check
python3 -B dev.py
```

The shared interface lives in `src/`. Run `python3 -B dev.py --isolated --test` with Node.js 22+ and Chromium for the isolated suite. The [build guide](docs/BUILD.md) covers Android, iOS, Mac and Windows packaging.

[Architecture](docs/ARCHITECTURE.md) · [Security](SECURITY.md) · [Release checklist](docs/RELEASE.md)

No open-source license has been selected. Windows packages include the Go runtime license separately.
