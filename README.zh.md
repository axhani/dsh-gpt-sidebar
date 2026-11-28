# ChatGPT 侧边聊天

DeepSeek Harness 插件：把 ChatGPT 官方网页放进右侧栏，和当前对话并排使用。

在会话顶部点 **ChatGPT**，或在右侧栏的添加页选择 **ChatGPT**，插件会用 Harness 自带的隔离浏览器打开 `https://chatgpt.com/`，作为一个普通的右侧栏浏览器标签。

[English](README.md)

## 它做什么

- 在「会话顶部操作区」加一个 **ChatGPT** 按钮。
- 在右侧栏添加页（`sidebar.right.tab.guide.entry`）注册 **ChatGPT** 入口，不用去顶部找按钮也能发现它。
- 注册一个属于自己的右侧栏标签页，用来介绍插件并（重新）打开页面。
- 通过 Harness 内置的隔离浏览器打开真正的 `https://chatgpt.com/`：导航、租约、弹窗和销毁都交给宿主处理，插件不自己嵌 `<iframe>`。
- 按会话记住自己打开的标签页。再次点击按钮会聚焦已有标签并展开侧栏，而不是开第二个。
- 通过 Harness 的 locale 服务提供中英文文案。

## 它不做什么

这些是刻意的边界，不是缺失的功能：

- **不需要 OpenAI API Key。** 插件不配置、不保存、不发送任何密钥。登录、套餐和模型选择都由 ChatGPT 网页自己处理。
- **不会同步对话。** 插件不读取你的 Harness 会话，也不会把它发给 ChatGPT。内容由你自己在 ChatGPT 里输入。
- **不代理、不抓取、不改请求头。** 它只是在宿主自己的浏览器里打开官网的入口。

## 环境要求

- DeepSeek Harness，且右侧栏与内置浏览器可用（桌面端，或由它提供的 Web UI）。
- 已在 Harness `0.2.1-rc.2` 上验证。插件使用宿主的 `sidebarRight`、`sidebarRightTabs`、`slots`、`locale` 服务以及侧栏浏览器标签类型；缺少这些服务的旧版本无法加载。

## 安装

### 从插件管理页安装（本地目录）

1. 打开 **插件 → 添加插件**。
2. 选择本地目录方式，选中本文件夹。
3. 安装并启用；如果按钮没有立刻出现，刷新一次窗口。

插件是从它所在的位置链接过去的，请保留这个目录。

### 从 GitHub 安装

按你的 Harness 版本二选一：

- **插件管理页 → 添加插件**，填入 Git 地址 `https://github.com/axhani/dsh-gpt-sidebar`（部分版本接受 `github:axhani/dsh-gpt-sidebar`）。
- **命令行**，在 Harness profile 中执行：
  ```sh
  dsh plugin add github:axhani/dsh-gpt-sidebar
  ```
  不在默认 profile 上时用 `dsh plugin --profile <名称> add ...`。

从 GitHub 安装时由 pnpm 从源码构建。本包**没有依赖、没有安装脚本**，所以不需要额外放行。

### 卸载

用插件管理页里的卸载入口卸载 `dsh-gpt-sidebar`，不要手工删 patch。

## 兼容性与已知限制

| 项目 | 状态 |
| --- | --- |
| 已验证的 Harness 版本 | `0.2.1-rc.2`（desktop profile） |
| 平台 | 能跑 Harness Web UI 的平台即可，插件是纯浏览器端 JavaScript |
| OpenAI API Key | 不使用 |
| 自动同步对话 | 未实现 |
| 登录后的 ChatGPT 聊天 | **尚未验证。** 页面能打开，页面内的完整对话流程没有测过。 |
| 登录态保持 | 宿主内置浏览器只在本次应用进程内保留登录存储；彻底退出 Harness 后可能需要重新登录。 |
| 文件下载、麦克风、部分登录弹窗 | 受宿主浏览器限制，不是本插件的能力缺失 |
| 网络、官网验证或登录故障 | 插件不会绕过 |

插件不修改任何 Harness 设置，也不改动宿主文件。

## 工作原理

```text
package.json        dsh.bundle.patch -> cordis.patch.yml, dsh.client.platform = web
cordis.patch.yml    把 gpt-sidebar bundle 插入 Harness profile
index.js            插件入口（服务端，故意留空）
client.js           浏览器端：slots、侧栏标签、locale 文案
locale/*.json       市场元数据
```

`client.js` 在 Harness 的模块加载器里运行，注入它需要的四个宿主服务，注册顶部按钮和侧栏入口，并通过 `ctx.sidebarRight.openTab('browser', { params: { url } })` 打开 ChatGPT——和宿主自己的浏览器标签用的是同一个调用。

## 文件

- [package.json](package.json) — 包信息、`dsh.bundle` manifest、`dsh.client` 入口
- [cordis.patch.yml](cordis.patch.yml) — bundle patch
- [index.js](index.js) — 插件入口
- [client.js](client.js) — 浏览器端界面
- [locale/en.json](locale/en.json)、[locale/zh.json](locale/zh.json) — 市场元数据
- [icon.svg](icon.svg) — 源图标（SVG；市场卡片另需位图）

## 许可证

[MIT](LICENSE)
