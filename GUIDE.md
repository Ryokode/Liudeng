# User guide

[简体中文](使用说明.md)

## Choose a language

The first launch uses Simplified Chinese, regardless of your device language. Open the settings icon in the top-right corner. Tap **语言 · English**. To switch back, choose **Language · 简体中文**. The setting stays on this device while app storage is available. Your existing messages, letters, tags and saved text keep their original wording.

## Write or chat

- Choose **Write** for a private note or **Local** for short offline replies. Enter starts a line. Cmd/Ctrl + Enter submits it. On phones, use the submit button.
- Choose **Online** for continuous external replies. Enter a trusted HTTPS base URL or full Chat Completions endpoint, model ID and short-lived key. Check the destination before enabling. Each submission sends your new text with up to six completed online exchanges. Selecting Write or Local, clearing the conversation, changing configuration or closing the page ends the session.
- For one message, enable **Ask API** in Settings. Use the action next to your message, provide a full endpoint and review the preview. The one-time request excludes other messages.
- The provider must accept JSON POST requests with an Authorization header and allow CORS for the app origin. Android uses https://appassets.androidplatform.net as its bundled page origin. Replies must use a non-streaming Chat Completions response. Requests time out after 30 seconds with no automatic retries. Avoid disabling browser protection. See [Privacy](docs/PRIVACY.md).
- **Copy for chat** prepares an editable preview for your clipboard. Nothing is sent by that action.

## Take a break

Select Scene for the rainy window, morning sea or snowy cabin. Sound stays off until you turn it on. Rest offers 1–60 minutes with a quiet fade. You can end early or use the view-only button. Esc or Android Back leaves view-only mode.

## Keep your writing

Use Letters to start a draft, try fictional conversation practice or save a letter. Private draft protects one rolling copy under a separate passphrase. Wait until the encrypted status appears before closing. Clear the encrypted copy separately from the page.

Open Saved to search, tag or continue a letter. Undo applies to the most recent removal for 30 seconds. Use Back up to export an encrypted .liudeng file and Import to review and merge entries. Drafts stay separate. Verify a restore before uninstalling or moving your files. Standalone HTML stores saved entries in plaintext.

On Android, optional app lock accepts system authentication. Collection and draft passphrases remain separate. On Mac and Windows, use Lock before leaving a shared device. The screen cover alone can be dismissed by anyone.
