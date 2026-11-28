# ChatGPT 侧边聊天

DeepSeek Harness 桌面插件。会话顶部点击 **ChatGPT**，或从右侧栏添加页选择 **ChatGPT**，与当前 Harness 会话并排聊天。GPT 标签页自带刷新和新对话按钮。

[English](README.md)

## 保留登录状态（1.1.0）

GPT 使用独立的持久化浏览器分区 `persist:dsh-gpt-sidebar-v1`。同一台电脑、同一个 Harness 用户数据目录下，GPT 的 Cookie、localStorage 和 IndexedDB 由 Chromium 保存在本机，跨工作区共用同一个 GPT 登录。收起侧栏或切换 Harness 会话不会主动销毁页面。

当前 Harness 0.2.1-rc.2 没有提供插件侧的持久化接口，因此这项功能需要本目录里的桌面适配脚本。它只让工作区标识 `dsh-gpt-sidebar:v1` 使用持久化分区，其余侧栏浏览器继续用原来的临时分区；宿主的沙箱、网页隔离和权限限制都保留。它不提取、不导出、也不自行保存登录凭据。

1. 安装并启用本插件。
2. 在终端检查桌面版本（按实际位置替换 app.asar 路径）：
   `node desktop-adapter.mjs --check "D:/A/deepseek/resources/app.asar"`
3. 保存工作并彻底退出 Harness 后，执行：
   `node desktop-adapter.mjs --apply "D:/A/deepseek/resources/app.asar"`
4. 重新打开 Harness，在 **ChatGPT** 专用标签页里登录一次。旧版「浏览器」标签页里的临时登录不会自动迁移。
5. 正常退出并重新打开 Harness，再打开 ChatGPT 标签页即可复用本机存储。不会自动恢复未发送的输入内容。

适配会修改 `app.asar` 中的桌面主进程脚本并更新文件完整性信息，原始归档备份在 `.desktop-backups/`。不支持的宿主版本会被拒绝修改，不会关闭安全校验来强行适配。备份不包含单独导出的 Cookie。

更新 Harness 后请重新执行 `--check`，升级可能覆盖适配。**不能把这项功能描述成「只装市场插件就自动保持登录」。**

## 兼容性

| 项目 | 状态 |
| --- | --- |
| 已验证的 Harness 版本 | `0.2.1-rc.2` 桌面版 |
| 平台 | DeepSeek Harness 桌面版；通过 `dshDesktop.browser` 桥接创建持久化 `webview` |
| 纯 Web UI / 浏览器 | 不工作。页面会提示需要桌面版，这是预期行为 |
| OpenAI API Key | 不使用 |
| 自动同步 Harness 对话 | 未实现 |
| 登录后的聊天 | 插件作者在本机验证了页面加载与持久化分区；跨机器、跨账号的完整聊天流程未验证 |
| 宿主浏览器标签页 | 1.1.0 起不再复用宿主的侧栏浏览器，改由插件自行持有 `webview` |
| 文件下载、麦克风、部分登录弹窗 | 受 Harness 与 Chromium 限制，插件不绕过 |

## 限制

不需要 OpenAI API Key。模型、套餐、登录和聊天都由 ChatGPT 官网处理，不会自动把 Harness 对话发送给 GPT。

保留本机存储不保证账号永久免登录：官网会话过期、主动退出账号、清理应用数据、更换电脑或用户数据目录后，仍可能需要登录或验证。插件不绕过官网验证，也不修改 Cookie 有效期。

## 安装

### 本地目录

1. 打开 **插件 → 添加插件**，选择本地目录并选中本文件夹。
2. 安装并启用，按上面的持久化步骤执行适配脚本。

### 从 GitHub

- **插件管理页 → 添加插件**，填 `https://github.com/axhani/dsh-gpt-sidebar`；
- 或命令行：`dsh plugin add github:axhani/dsh-gpt-sidebar`。

本包没有依赖、没有安装脚本。注意市场安装只装插件本体，**持久化仍需要手动执行一次桌面适配脚本**。

## 回滚

卸载或禁用插件不会主动清空 GPT 登录数据。恢复宿主前先彻底退出 Harness，再执行：

`node desktop-adapter.mjs --restore "D:/A/deepseek/resources/app.asar" "备份文件的完整路径"`

只恢复对应安装版本的备份，不要用旧备份覆盖升级后的程序。本地安装链接到此目录，请保留它；卸载请用 Harness 插件管理页。

## 文件

- [package.json](package.json) — 包信息、`dsh.bundle` manifest、`dsh.client` 入口
- [cordis.patch.yml](cordis.patch.yml) — bundle patch
- [index.js](index.js) — 插件入口（服务端，故意留空）
- [client.js](client.js) — 浏览器端界面与 `webview`
- [desktop-adapter.mjs](desktop-adapter.mjs) — 桌面持久化适配（`--check` / `--apply` / `--restore`）
- [locale/en.json](locale/en.json)、[locale/zh.json](locale/zh.json) — 市场元数据
- [icon.svg](icon.svg) — 源图标（市场卡片另需位图）

## 许可证

[MIT](LICENSE)
