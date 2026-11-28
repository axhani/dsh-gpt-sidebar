# ChatGPT Sidebar for DeepSeek Harness

A DeepSeek Harness desktop plugin. Click **ChatGPT** in the conversation header, or pick **ChatGPT** from the right sidebar's add page, and chat with GPT beside your current Harness conversation. The GPT tab ships its own reload and new-chat buttons.

[中文说明](README.zh.md)

## Keeping the sign-in (1.1.0)

The GPT tab uses its own persistent browser partition, `persist:dsh-gpt-sidebar-v1`. On the same machine and the same Harness user-data directory, Chromium keeps GPT's cookies, localStorage and IndexedDB on disk, so every workspace shares the same GPT sign-in. Collapsing the sidebar or switching Harness sessions no longer tears the page down.

Harness `0.2.1-rc.2` exposes no persistence hook to plugins, so this part needs the desktop adapter script in this directory. It only makes the workspace identity `dsh-gpt-sidebar:v1` use a persistent partition; every other sidebar browser keeps its process-lifetime partition. The host's sandbox, page isolation and permission limits stay in place. It does not extract, export or store credentials.

1. Install and enable the plugin.
2. Check the desktop build from a terminal (use your real `app.asar` path):
   `node desktop-adapter.mjs --check "D:/A/deepseek/resources/app.asar"`
3. Save your work, fully quit Harness, then run:
   `node desktop-adapter.mjs --apply "D:/A/deepseek/resources/app.asar"`
4. Reopen Harness and sign in once in the dedicated **ChatGPT** tab. A sign-in made in the old "browser" tab is not migrated.
5. Quit and reopen Harness normally; the ChatGPT tab reuses the local storage. Unsent input is not restored.

The adapter rewrites the desktop main script inside `app.asar` and updates its integrity metadata; the untouched archive is backed up under `.desktop-backups/`. An unsupported host version is refused rather than patched with checks disabled. Backups contain no separately exported cookies.

Re-run `--check` after a Harness update, since an upgrade can overwrite the patch. **Do not describe this as "install the marketplace plugin and stay signed in".**

## Compatibility

| Item | Status |
| --- | --- |
| Harness version tested | `0.2.1-rc.2`, desktop |
| Platform | DeepSeek Harness Desktop; creates the persistent `webview` through the `dshDesktop.browser` bridge |
| Plain web UI / browser | Does not work. The page says the desktop app is required, which is intended |
| OpenAI API key | Not used |
| Automatic Harness conversation sync | Not implemented |
| Logged-in chat | The author verified page loading and the persistent partition locally; a full cross-machine, cross-account chat flow is not verified |
| Host browser tab | From 1.1.0 the plugin no longer delegates to the host sidebar browser; it owns its own `webview` |
| File downloads, microphone, some login popups | Limited by Harness and Chromium; not bypassed by the plugin |

## Limits

No OpenAI API key is needed. The model, plan, sign-in and chat are all handled by the ChatGPT website; the plugin never sends your Harness conversation to it.

Keeping local storage is not a guarantee of never signing in again: an expired website session, an explicit sign-out, cleared app data, another computer or another user-data directory can still require a login or a verification. The plugin neither bypasses site verification nor extends cookie lifetime.

## Install

### Local directory

1. Open **Plugins → Add plugin**, choose the local directory option and select this folder.
2. Install and enable it, then run the adapter steps above.

### From GitHub

- **Plugin manager → Add plugin**, enter `https://github.com/axhani/dsh-gpt-sidebar`;
- or on the command line: `dsh plugin add github:axhani/dsh-gpt-sidebar`.

The package has no dependencies and no install scripts. Note that a marketplace install only brings the plugin itself — **persistence still requires running the desktop adapter once**.

## Rollback

Uninstalling or disabling the plugin does not clear GPT's data. Fully quit Harness, then:

`node desktop-adapter.mjs --restore "D:/A/deepseek/resources/app.asar" "<full path to the backup>"`

Restore only the backup that matches the installed build; never put an old backup over an upgraded program. A local install links to this directory, so keep it. Uninstall through the Harness plugin manager.

## Files

- [package.json](package.json) — package metadata, `dsh.bundle` manifest, `dsh.client` entry
- [cordis.patch.yml](cordis.patch.yml) — the bundle patch
- [index.js](index.js) — plugin entry (server side, intentionally empty)
- [client.js](client.js) — browser-side UI and the `webview`
- [desktop-adapter.mjs](desktop-adapter.mjs) — desktop persistence adapter (`--check` / `--apply` / `--restore`)
- [locale/en.json](locale/en.json), [locale/zh.json](locale/zh.json) — storefront metadata
- [icon.svg](icon.svg) — source icon (the marketplace asks for a raster image separately)

## License

[MIT](LICENSE)
