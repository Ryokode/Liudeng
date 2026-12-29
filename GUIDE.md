# User guide

[简体中文](使用说明.md)

## New in 1.3.0

- Open **Scene** to choose a season or arrange the desk. You can keep a season year-round and opt in to seasonal sounds. Touch the cat’s face, back and paws for different reactions.
- In **Letters**, choose **Seal for later**. An older app or a changed device date can reveal a letter early after you unlock Saved.
- In **Mood**, choose **Week** or **Month**. Select a bar to revisit days or compare check-in counts with the previous period.
- Cover the room or switch to another app to pause sound and motion. Sound stays off until you choose to play it again.

## Features introduced in 1.2.2

- Tap the cat’s back twice to watch a yawn and paw stretch. The cat also stretches on its own with full motion and the lamp on. Turning off motion or enabling system reduced motion stops the animation.
- In **Settings → Data & backups → Cloud sync**, connect to Nutstore or an HTTPS WebDAV folder. Use a separate sync passphrase on both devices. Manual sync asks before every transfer. **Auto-sync** is off by default. If enabled, the encrypted connection stays on that device. Unlocking Saved resumes automatic sync of new entries while the app is in front. Turn it off to remove the saved connection. Drafts and trash stay local. Deletions do not propagate. See [WebDAV sync](docs/SYNC.md).

- In **Settings → Data & backups → Verify backup**, select a file and enter its backup passphrase. Check the dates, entry count and space used. Open Saved first if you want a comparison with your current collection. Checking a readable file leaves the reminder date unchanged. An old file can still be readable.
- In **Mood**, choose a date and tap **Add a note**. A separate entry records the selected day and when you wrote the note. It leaves the original entries and mood counts alone. In earlier versions, look in Saved for the date on the first line.
- In **Saved**, tap a tag or choose **Tags** to browse counts within the current results. Separate tags with commas. Tap × to remove just that filter. A tag on the calendar opens all matching live entries, including archived ones.
- In **Letters**, choose **Focus on writing**. Use **Exit focus**, Esc or Android Back to return to the page. Use the eye button to cover the text. **Private draft** remains optional.

## Choose a language

The first launch uses Simplified Chinese, regardless of your device language. Open **设置** in the navigation bar. Tap **语言 · English**. To switch back, choose **Language · 简体中文**. The setting stays on this device while app storage is available. Your existing messages, letters, tags and saved text keep their original wording.

## Find your way around

Phones keep the navigation bar below the scrolling page. Wide windows put it beside the writing area. Use the bottom button on the side rail to hide or show the labels. With a navigation button focused, press an arrow key to move between pages. The eye button covers your writing. Use Lock to protect an open collection.

## Set up the room

In **Settings → Appearance**, choose a palette or let the device or time of day choose one. The daily schedule starts with Woodland at 06:00, After rain at 11:00, Autumn at 17:00 and Midnight at 20:00. Compatible Android 12+ devices can supply their own accent colors.

**Window & motion** has a separate clock. It shows the sea from 06:00, the train from 16:00 and the rainy window from 20:00 with seasonal details. Select a fixed view to keep it all day. The room uses your local clock and month without requesting location or weather data. Adjust lamp brightness, turn off weather effects or pick a lower-motion setting. The system setting for reduced motion takes priority. Reading size, contrast, appearance and language stay on this device. Playback stays off on launch.

Open **Scene → Seasons**. The default follows the northern calendar, with spring in March, summer in June, autumn in September and winter in December. Select the southern calendar to shift the seasons by six months, tap a season to keep it all year or turn the layer off. Weather effects stop the drifting particles and leave the branch in place.

Turn on **Seasonal sound** to pair cherry blossoms with a brook, fireflies with cicadas, maple leaves with rustling reeds and snowy branches with snowfall. The winter night window uses snowfall unless you choose rain. Choosing a track restores view-based sound. Custom mixing takes precedence while active. Season preferences stay on this device.

## Check in

Choose a face on the first page or open **Mood** and select today or a past day. Add a word, tags or a note of up to 600 characters if you like, then save. You can record more than one feeling a day. Tap the month heading to jump to a date. Review weekly or monthly counts, edit a check-in, or open saved items for the selected day.

Each check-in is a saved item. The 2000-item limit, passphrase, backups, removal and undo are shared with **Saved**. Older exports keep their original contents. The app never sends calendar entries to a model on its own.

## Write or chat

On a phone, start writing just below the window or greeting. Tap **Write** above the input to choose how the app responds. Open **Find a prompt** for the four writing themes, a new opening line or the no-typing options. **Watch the view** and **Check in** are available without opening the prompts.

- Each window starts in **Write**. Your words appear without a reply. Use **Save** to keep a note before closing. **Watch the view** leaves the text in the input box untouched. Select **Local** to turn on prewritten replies. Enter starts a line. Cmd/Ctrl + Enter submits it. On phones, use the submit button.
- Choose **Online** for continuous external replies. Enter a trusted HTTPS base URL or full Chat Completions endpoint, model ID and short-lived key. Check the destination before enabling. Each submission sends your new text with up to six completed online exchanges. Selecting Write or Local, clearing the conversation, changing configuration or closing the page ends the session.
- For one message, enable **Ask API** in Settings. Use the action next to your message, provide a full endpoint and review the preview. The one-time request excludes other messages.
- The provider must accept JSON POST requests with an Authorization header and allow CORS for the app origin. Android uses https://appassets.androidplatform.net as its bundled page origin. Replies must use a non-streaming Chat Completions response. Requests time out after 30 seconds with no automatic retries. Avoid disabling browser protection. See [Privacy](docs/PRIVACY.md).
- **Copy for chat** prepares an editable preview for your clipboard. Nothing is sent by that action.

### Send a letter to your future self

In **Letters**, write a letter, choose **Seal for later** and unlock Saved. Pick tomorrow or a later date and confirm. Month and year shortcuts use the last day if the target month is shorter. After a successful save, the page clears and draft saving pauses. Copies you saved earlier, including private drafts, remain separate.

Open **Time mailbox** and choose **Ready** to read a letter on or after the selected date. Waiting letters show their date and countdown. Nothing is sent to a recipient. Time letters are part of your encrypted collection and its backups. They can sync through WebDAV if you opt in. Manage, delete or restore them in Saved.

The opening date follows the local calendar on each device. Anyone who unlocks the collection can see the text early by changing the clock or using an older app. Use the same version on all your devices if you want to keep the surprise.

## Take a break

When the room scrolls completely out of view, its animations stop. Sounds you chose keep playing. A cover or a backgrounded app mutes them and pauses the room clock until you return. At zero volume the mixer fades out and stops the affected loops. Raising the level starts them again if playback is still on.

Select Scene for the rainy window, morning sea, evening train, snowy cabin, summer fields or midnight city. Tap **Sound** to listen. Tap the sliders beside it or open **Settings → Window & motion → Ambience & sleeping cat** to mix the sounds. The room starts silent. Choose a listening spot and press **Play**.

| Window | Local sounds |
| --- | --- |
| Rainy night | Soft rain or rain on the eaves |
| Morning sea | Rolling surf or sea breeze |
| Evening train | A distant train or rustling reeds |
| Snowy cabin | Snowfall or a crackling hearth |
| Summer fields | Cicadas or brook |
| Midnight city | Traffic or air conditioner |

In view-only mode, controls fade after three seconds. Tap to show them. Clock is optional. Full screen and Keep awake appear on supported devices. Covering the room releases the screen wake lock.

Enable **Mix independently of the view** for 16 local layers. Pick a starting mix or adjust sliders. Save mix replaces one local preset. My mix recalls it without turning playback on. Master volume stays separate.

By default, changing the view changes the sound. Selecting a sound from another window switches to that view. Choose **By time** again to resume automatic scenery. The mixer remembers each window’s sound for this session. Set **Ambience** to zero and enable **Soft cat snores** to listen to the cat alone. The room generates these sounds locally without a microphone or an internet connection.

Rest offers 1–60 minutes. Both layers fade together over the final 12 seconds. Covering the room or hiding the page stops playback. Tap **Sound** to resume. You can end early or use the view-only button. Esc or Android Back leaves view-only mode.

### Pet the sleeping cat

Tap the head to look out of the window, the back to roll over or the paws to stretch. Try a second tap for another reaction. Keyboard activation cycles through the poses. In reduced motion you still get a caption. These gestures do not read your writing or start any audio.

### Arrange the desk

Select **Scene → Arrange the desk** or find it in **Settings → Window & motion**. Drag the lamp, plant, mug, book, journal or whale. Select a piece to move it with the arrow buttons or keys. Hold Shift for larger steps. You can also put it away, undo a change or try oak and walnut finishes. Choose **Save** to keep the layout on this device. Cancel leaves the room untouched.

## Keep your writing

Use Letters to start a draft, try fictional conversation practice or save a letter. **Make a letter** brings over your messages without replies. When adding to an existing letter, only messages you have yet to add are preselected. Change the selection to repeat or skip a paragraph. Clearing the page, opening a saved letter or restoring a draft resets these selections.

Private draft protects one rolling copy under a separate passphrase. Hiding the page or leaving the app triggers a save of pending edits. A forced shutdown can interrupt it, so wait for **Encrypted** before closing. Clearing the encrypted copy stops autosave and leaves the page and passphrase intact. Wait for confirmation.

Switching languages changes the displayed salutation on the writing page. Saving or importing the same addressed letter again keeps the original text and tags. This check uses the stored recipient length. It does not rewrite older entries.

Open Saved to search, tag or continue a letter. With Trash off, you can undo a single removal for 30 seconds. Look for **Undo removal** in the list or below it if you change filters. Use Back up to export an encrypted .liudeng file and Import to review and merge entries. Drafts stay separate. Verify a restore before uninstalling or moving your files. To migrate from a retired build, export an encrypted backup there first. The new clients do not read or delete old browser data.

If two check-ins share a day and creation time but have different text, review them before importing. The default keeps the local version. You can keep both or, for an unambiguous pair, use the backup text and tags while keeping local pin and archive settings. Identical entries keep their current tags. Check-ins made at different times stay separate. Cancel leaves the collection unchanged.

On Android, optional app lock accepts system authentication. Collection and draft passphrases remain separate. On Mac and Windows, use Lock before leaving a shared device. The screen cover alone can be dismissed by anyone.

### Review mood changes

Unlock Mood. Choose Week for daily columns or Month for seven-day groups starting on the first. Column height counts check-ins. Select a column for a text breakdown, then a date to reopen the entry. Expand Previous to compare the preceding period. A period in progress uses the same elapsed days, capped at the previous month's end. Archived check-ins count, Trash does not. Gaps do not imply a feeling.

## Mac Keychain

In a passphrase dialog, select **Save this passphrase to Keychain** and complete the operation. Confirm the system prompt. Next time choose **Unlock with Keychain** and authenticate. You can always enter the passphrase yourself. Keep your own copy, especially before moving to a different Mac.

Saved, the Write copy, the letter draft, backups and cloud sync each have a separate entry. Saving replaces the previous passphrase of that kind. A backup or sync file must match the one you saved. Keep older backup passphrases separately. The WebDAV app password and online model keys are excluded.

Go to **Settings → Privacy & backups → Manage Keychain passphrases** to remove one entry. Your encrypted files stay in place. To remove a saved WebDAV connection, turn off **Auto-sync** separately.

## Storage in 1.2.2

Use **Private copy** before submitting to keep the input. Unlock it there to restore, replace or clear it. Wait for the encrypted confirmation. Submission leaves the copy intact. Letter drafts and backups are separate.

After 15 idle minutes Saved and Mood lock. Open text editors defer locking and use the dismissible cover. Finish editing and lock manually on shared devices. The collection holds up to 2,000 entries or 1,800,000 bytes, whichever comes first. Check the projected usage before saving. If a letter would exceed a limit, it stays on the page. Save a private draft before closing. Before upgrading, keep a backup. Versions through 1.1.1 cannot open collections or backups over 400 entries.

### Organize Saved

Inbox hides archived entries. All includes them. Pins appear first, then items follow the selected time order. Archiving leaves mood history intact. Select entries to archive, unarchive or remove together. Changing filters clears selection. The meter shows whichever limit is closer, entries or serialized bytes.

When you edit a tag, pin or archive an entry, the list keeps its expanded rows and follows the item. If it leaves the current filter, choose **Show all** to find it again.

Trash is off in each new window. Single removal then allows 30 seconds to undo, while confirmed bulk removal is permanent. Choose 7 or 30 days before removing to retain entries inside the encrypted collection. Trash uses capacity and is excluded from exports. Unlocking clears expired entries. Changing the setting leaves existing deadlines alone. Restore or permanently remove trashed items before downgrading. Older apps ignore organization flags and may display trashed entries as ordinary records.

If only some selected entries can be restored, review the counts before confirming. Duplicates stay in Trash with their tags and original expiration dates. Among matching copies in the selection, the first one selected is eligible if no copy is already saved.

Settings → Data & backups shows capacity after unlock. Choose 1, 5, 15 (default), 30 or 60 minutes for locking. Optional reminders appear in Saved and Settings after 7 or 30 days. No background jobs run. On Windows and iOS, verify the exported file before marking the request confirmed. Reminder settings and export dates stay on this device.
