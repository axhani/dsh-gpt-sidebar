# ChatGPT Sidebar for DeepSeek Harness

A DeepSeek Harness plugin that puts the official ChatGPT website in the right sidebar, next to your current conversation.

Click **ChatGPT** in the conversation session header, or pick **ChatGPT** from the right sidebar's add page. The plugin opens `https://chatgpt.com/` in the isolated browser that Harness already ships, as a normal sidebar browser tab.

[中文说明](README.zh.md)

## What it does

- Adds a **ChatGPT** button to the conversation session header actions.
- Registers a **ChatGPT** entry on the right sidebar add page (`sidebar.right.tab.guide.entry`), so the sidebar is discoverable without hunting for the header button.
- Registers a sidebar tab of its own that explains the plugin and can (re)open the page.
- Opens the real `https://chatgpt.com/` site through Harness's built-in, isolated browser: the plugin delegates navigation, leases, popups and teardown to the host instead of embedding its own `<iframe>`.
- Remembers the tab it opened per session. Clicking the button again focuses the existing tab and expands the sidebar instead of opening a duplicate.
- Ships Chinese and English strings through the Harness locale service.

## What it does not do

These are deliberate limits, not missing features:

- **No OpenAI API key.** Nothing is configured, stored or sent by the plugin. The ChatGPT web session itself handles login, plan and model selection.
- **No conversation sync.** The plugin does not read your Harness conversation and does not send it to ChatGPT. You type into ChatGPT yourself.
- **No proxy, no scraping, no header tricks.** It is an entry point to the official site in the host's own browser.

## Requirements

- DeepSeek Harness with the right sidebar and the built-in browser enabled (the desktop app, or the web UI served by it).
- Verified against Harness `0.2.1-rc.2`. The plugin uses the host's `sidebarRight`, `sidebarRightTabs`, `slots` and `locale` services plus the sidebar browser tab kind; a host that predates those services will not load it.

## Install

### From the plugin manager (local directory)

1. Open **Plugins → Add plugin**.
2. Choose the local directory (folder) option and select this folder.
3. Install and enable it, then reload the window if the button does not appear immediately.

The plugin is linked from where it lives, so keep the folder.

### From GitHub

Pick whichever your Harness build offers:

- **Plugin manager → Add plugin**, and enter the Git address `https://github.com/axhani/dsh-gpt-sidebar` (some builds accept `github:axhani/dsh-gpt-sidebar`).
- **Command line**, in a Harness profile:
  ```sh
  dsh plugin add github:axhani/dsh-gpt-sidebar
  ```
  Use `dsh plugin --profile <name> add ...` if you are not on the default profile.

A GitHub install is built from source by pnpm. This package has **no dependencies and no install scripts**, so there is nothing to approve.

### Uninstall

Use the plugin manager's uninstall entry for `dsh-gpt-sidebar`. Do not delete the patch by hand.

## Compatibility and known limits

| Item | Status |
| --- | --- |
| Harness version tested | `0.2.1-rc.2` (desktop profile) |
| Platform | Any platform that runs the Harness web UI; the plugin is plain browser-side JavaScript |
| OpenAI API key | Not used |
| Automatic conversation sync | Not implemented |
| Logged-in ChatGPT chat | **Not verified.** The page opens; a conversation inside it has not been tested end to end. |
| Login persistence | The host's built-in browser keeps login storage only for the current application process. After fully quitting Harness you may have to log in again. |
| File downloads, microphone, some login popups | Limited by the host browser, not by this plugin |
| Network, site verification or login failures | Not bypassed by the plugin |

The plugin does not change any Harness setting and does not patch host files.

## How it works

```text
package.json        dsh.bundle.patch -> cordis.patch.yml, dsh.client.platform = web
cordis.patch.yml    inserts the gpt-sidebar bundle into the Harness profile
index.js            plugin entry (server side, intentionally empty)
client.js           browser bundle: slots, sidebar tab, locale strings
locale/*.json       storefront metadata
```

`client.js` runs inside Harness's module loader. It injects the four host services it needs, registers the header button and the sidebar entries, and opens the ChatGPT URL through `ctx.sidebarRight.openTab('browser', { params: { url } })` — the same call the host's own browser tab uses.

## Files

- [package.json](package.json) — package metadata, `dsh.bundle` manifest, `dsh.client` entry
- [cordis.patch.yml](cordis.patch.yml) — the bundle patch
- [index.js](index.js) — plugin entry
- [client.js](client.js) — browser-side UI
- [locale/en.json](locale/en.json), [locale/zh.json](locale/zh.json) — storefront metadata
- [icon.svg](icon.svg) — source icon (SVG; the plugin marketplace asks for a raster image separately)

## License

[MIT](LICENSE)
