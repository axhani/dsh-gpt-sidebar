<div align="center">

# ChatGPT Sidebar

**ChatGPT, beside your conversation — inside DeepSeek Harness.**

[中文](README.md) · [**English**](README.en.md)

</div>

---

> **In one line:** click **ChatGPT** in the session header and the right sidebar opens a real `chatgpt.com` page next to your current Harness session.
> No OpenAI API key, and your Harness conversation is never sent to it.

## Features

| | What | Detail |
| :--: | --- | --- |
| 💬 | **Session header entry** | One ChatGPT button in the conversation actions |
| 🗂️ | **Sidebar entry** | Also on the right sidebar's add page, no need to hunt for the header button |
| 🔒 | **Persistent partition** | Its own `persist:dsh-gpt-sidebar-v1`; collapsing the sidebar or switching sessions does not tear the page down |
| 🔄 | **Reload / new chat** | Both buttons live on the tab itself |
| 📎 | **Carry conversation** | Composes the last few Harness turns into a prompt and writes it into the ChatGPT composer — **it stops there and does not submit** |
| 🌐 | **Chinese and English UI** | Follows the Harness locale |

## Quick start

1. **Plugins → Add plugin**, pick the local directory option, select this folder
2. Install and enable it
3. Click **ChatGPT** in the session header

> Want a first look? The page opens right away, but **keeping the sign-in across restarts** needs the desktop adapter below.

## Carrying the conversation

Click **📎 Carry conversation** on the ChatGPT tab. The plugin reads the current Harness session's recent turns, composes a prompt and writes it into the ChatGPT composer, with the cursor left there — **it never presses Enter for you**, so you can edit first. The dropdown beside it offers 1 / 3 / 5 / 10 / 20 turns, defaulting to 5.

It does not touch your Harness session: no messages sent, no fork, no session file written. The text is read once and dropped.

> [!NOTE]
> Only "you" and "assistant" messages are read. Harness-injected turns (working directory, time, skill catalogue) are filtered out, and the assistant's reasoning is not included.
>
> If ChatGPT is not signed in yet, the composer may not exist on the first click; the plugin then shows a selectable text box you can copy from. Any write failure falls back to that box, so the feature degrades instead of breaking.

## Keeping the sign-in (1.1.0)

Harness `0.2.1-rc.2` exposes no persistence hook to plugins, so this step uses the desktop adapter shipped in this repository.

It only makes the workspace identity `dsh-gpt-sidebar:v1` use a persistent partition; every other sidebar browser keeps its process-lifetime one. **The host's sandbox, page isolation and permission limits stay in place.** It does not extract, export or store credentials.

```sh
# 1. Check whether your desktop build is supported (use your real app.asar path)
node desktop-adapter.mjs --check "D:/A/deepseek/resources/app.asar"

# 2. Save your work, fully quit Harness, then run
node desktop-adapter.mjs --apply "D:/A/deepseek/resources/app.asar"
```

3. Reopen Harness and sign in once in the **ChatGPT** tab
4. Quit and reopen Harness normally; the ChatGPT tab reuses the local storage

> [!NOTE]
> Unsent input is not restored. The adapter rewrites the desktop main script inside `app.asar` and updates its integrity metadata; the untouched archive is backed up under `.desktop-backups/`. An unsupported host version is **refused outright** rather than patched with checks disabled.

> [!WARNING]
> Re-run `--check` after a Harness update, since an upgrade can overwrite the patch. **Do not describe this as "install the marketplace plugin and stay signed in"** — it is not.

## Compatibility

| Item | Status |
| --- | --- |
| Version tested | Harness `0.2.1-rc.2`, desktop |
| Runtime | **Desktop only**; creates the persistent `webview` through the `dshDesktop.browser` bridge |
| Plain web UI / browser | Does not work; the page says the desktop app is required (intended) |
| OpenAI API key | Not used |
| Automatic Harness conversation sync | Not implemented |
| Logged-in chat | Page loading and the persistent partition were verified locally; a full cross-machine, cross-account chat flow is not verified |
| File downloads, microphone, some login popups | Limited by Harness and Chromium; not bypassed |

## Limits

Keeping local storage **is not a guarantee of never signing in again**. An expired website session, an explicit sign-out, cleared app data, another computer or another user-data directory can still require a login or a verification.

The plugin neither bypasses site verification nor extends cookie lifetime. The model, plan, sign-in and chat are all handled by the ChatGPT website.

## Rollback

Uninstalling or disabling the plugin does **not** clear GPT's data. Fully quit Harness, then restore the host:

```sh
node desktop-adapter.mjs --restore "D:/A/deepseek/resources/app.asar" "<full path to the backup>"
```

Restore only the backup that matches the installed build; **never put an old backup over an upgraded program**.

## Install

| Way | Command / location | Persistence |
| --- | --- | :--: |
| Local directory | Plugins → Add plugin → local directory | Run the adapter once by hand |
| GitHub | `dsh plugin add github:axhani/dsh-gpt-sidebar` | Run the adapter once by hand |

The package has no dependencies and no install scripts. A marketplace install only brings the plugin itself — **persistence still needs the desktop adapter run once**.

## How it works

<details>
<summary>Implementation details</summary>

```text
package.json         dsh.bundle.patch -> cordis.patch.yml
                     dsh.client.platform = web
cordis.patch.yml     inserts the gpt-sidebar bundle into the Harness profile
index.js             plugin entry (server side, intentionally empty)
client.js            browser side: entries, webview, lease management
desktop-adapter.mjs  desktop persistence adapter (--check / --apply / --restore)
```

`client.js` runs inside Harness's module loader, asks `dshDesktop.browser` for a lease (`acquire`), creates its own `<webview>` with the returned partition and mounts it in the tab, then hands the lease back with `release` on teardown. Navigation, process and storage stay on the plugin side; the host only supplies the isolated browser session.

</details>

## Files

| File | Role |
| --- | --- |
| [package.json](package.json) | Package metadata, `dsh.bundle` manifest, `dsh.client` entry |
| [cordis.patch.yml](cordis.patch.yml) | The bundle patch |
| [index.js](index.js) | Plugin entry (server side, intentionally empty) |
| [client.js](client.js) | Browser-side UI and the `webview` |
| [desktop-adapter.mjs](desktop-adapter.mjs) | Desktop persistence adapter |
| [locale/](locale) | Storefront metadata (`en.json` / `zh.json`) |
| [icon.svg](icon.svg) | Source icon (the marketplace asks for a raster image separately) |
| [README.md](README.md) | 中文说明 |

## License

[MIT](LICENSE)

<div align="center">
<sub>Not affiliated with OpenAI; ChatGPT is a trademark of its respective owner.</sub>
</div>
