<div align="center">

# ChatGPT 侧边聊天

**在 DeepSeek Harness 里，把 ChatGPT 放在你的对话旁边。**

[**中文**](README.md) · [English](README.en.md)

</div>

---

> **一句话说明**：点在会话顶部的 **ChatGPT**，右侧栏就会开出一个真正的 `chatgpt.com` 页面，和当前 Harness 会话并排。
> 不需要 OpenAI API Key，也不会把你的 Harness 对话发给它。

## 功能

| | 能力 | 说明 |
| :--: | --- | --- |
| 💬 | **会话顶部入口** | 会话操作区一个 ChatGPT 按钮，随手点开 |
| 🗂️ | **右侧栏入口** | 添加页里也有 ChatGPT，不用去找顶部按钮 |
| 🔒 | **持久化分区** | 独立的 `persist:dsh-gpt-sidebar-v1`，收起侧栏、切换会话都不会销毁页面 |
| 🔄 | **刷新 / 新对话** | 标签页自带两个按钮，不用退回官网首页 |
| 📎 | **带上当前对话** | 把最近几轮 Harness 对话拼成提示词写进 ChatGPT 输入框，**停在输入框不自动发送** |
| 🌐 | **中英文界面** | 跟随 Harness 语言 |

## 快速开始

1. **插件 → 添加插件**，选择本地目录并选中本项目文件夹
2. 安装并启用
3. 点会话顶部的 **ChatGPT**

> 只想先看看效果？装完就能打开页面，但**登录状态跨重启保留**还需要往下做桌面适配。

## 带上当前对话

在 ChatGPT 标签页点 **📎 带上当前对话**，插件会读当前 Harness 会话最近的对话，拼成一段提示词写进 ChatGPT 的输入框，光标停在那里 —— **不会自动按回车**，你可以先改再发。旁边下拉框可选 1 / 3 / 5 / 10 / 20 轮，默认 5 轮。

它不会改动你的 Harness 会话：不发送消息、不 fork、不写会话文件，读完就丢。

> [!NOTE]
> 只读取「你」和「助手」两类消息。工作目录、时间、技能目录这些 Harness 自动注入的内容会被过滤掉，助手回复里的思考过程（reasoning）也不带上。
>
> 第一次点击时如果 ChatGPT 还没登录，输入框可能还不存在，插件会弹出一个可全选复制的文本框作为兜底。任何情况下写入失败都会走这个兜底，功能不会断。

## 保留登录状态（1.1.0）

当前 Harness `0.2.1-rc.2` 没有给插件提供持久化接口，所以这一步需要项目里的桌面适配脚本。

它只让工作区标识 `dsh-gpt-sidebar:v1` 使用持久化分区，其余侧栏浏览器继续用原来的临时分区；**宿主的沙箱、网页隔离和权限限制都保留**。它不提取、不导出、也不自行保存登录凭据。

```sh
# 1. 先检查你的桌面版本是否支持（换成实际的 app.asar 路径）
node desktop-adapter.mjs --check "D:/A/deepseek/resources/app.asar"

# 2. 保存工作并彻底退出 Harness 后，执行
node desktop-adapter.mjs --apply "D:/A/deepseek/resources/app.asar"
```

3. 重新打开 Harness，在 **ChatGPT** 标签页里登录一次
4. 正常退出再重开 Harness，ChatGPT 标签页就能复用本机存储了

> [!NOTE]
> 不会自动恢复未发送的输入内容。适配会修改 `app.asar` 中的桌面主进程脚本并更新文件完整性信息，原始归档备份在 `.desktop-backups/`。不支持的宿主版本会**直接拒绝修改**，不会关闭安全校验来强行适配。

> [!WARNING]
> 更新 Harness 后请重新执行 `--check`，升级可能覆盖适配。**不要把这项功能描述成「只装市场插件就自动保持登录」**——它不是。

## 兼容性

| 项目 | 状态 |
| --- | --- |
| 已验证版本 | Harness `0.2.1-rc.2` 桌面版 |
| 运行环境 | **仅桌面版**，通过 `dshDesktop.browser` 桥接创建持久化 `webview` |
| 纯 Web UI / 浏览器 | 不工作，页面会提示需要桌面版（预期行为） |
| OpenAI API Key | 不使用 |
| 自动同步 Harness 对话 | 未实现 |
| 登录后的聊天 | 页面加载与持久化分区在本机验证过；跨机器、跨账号的完整聊天流程未验证 |
| 文件下载、麦克风、部分登录弹窗 | 受 Harness 与 Chromium 限制，插件不绕过 |

## 限制

保留本机存储**并不保证账号永久免登录**。官网会话过期、主动退出账号、清理应用数据、更换电脑或用户数据目录之后，仍然可能需要重新登录或验证。

插件不绕过官网验证，也不修改 Cookie 有效期。模型、套餐、登录和聊天全部由 ChatGPT 官网处理。

## 回滚

卸载或禁用插件**不会**主动清空 GPT 登录数据。先彻底退出 Harness，再恢复宿主：

```sh
node desktop-adapter.mjs --restore "D:/A/deepseek/resources/app.asar" "<备份文件的完整路径>"
```

只恢复对应安装版本的备份，**不要用旧备份覆盖升级后的程序**。

## 安装方式

| 方式 | 命令 / 位置 | 持久化 |
| --- | --- | :--: |
| 本地目录 | 插件 → 添加插件 → 本地目录 | 需手动跑一次适配脚本 |
| GitHub | `dsh plugin add github:axhani/dsh-gpt-sidebar` | 需手动跑一次适配脚本 |

本包没有依赖、没有安装脚本。注意市场安装只装插件本体，**持久化仍需要手动执行一次桌面适配**。

## 工作原理

<details>
<summary>展开看实现细节</summary>

```text
package.json         dsh.bundle.patch -> cordis.patch.yml
                     dsh.client.platform = web
cordis.patch.yml     把 gpt-sidebar bundle 插入 Harness profile
index.js             插件入口（服务端，故意留空）
client.js            浏览器端：注册入口、创建 webview、管理租约
desktop-adapter.mjs  桌面持久化适配（--check / --apply / --restore）
```

`client.js` 在 Harness 模块加载器里运行，向 `dshDesktop.browser` 申请一个租约（`acquire`），拿到分区名后自己创建 `<webview>` 并挂载到标签页里；销毁时 `release` 归还租约。这样导航、进程和存储都由插件这侧控制，宿主只提供隔离的浏览器会话。

</details>

## 文件

| 文件 | 作用 |
| --- | --- |
| [package.json](package.json) | 包信息、`dsh.bundle` manifest、`dsh.client` 入口 |
| [cordis.patch.yml](cordis.patch.yml) | bundle patch |
| [index.js](index.js) | 插件入口（服务端，故意留空） |
| [client.js](client.js) | 浏览器端界面与 `webview` |
| [desktop-adapter.mjs](desktop-adapter.mjs) | 桌面持久化适配脚本 |
| [locale/](locale) | 市场元数据（`en.json` / `zh.json`） |
| [icon.svg](icon.svg) | 源图标（市场卡片另需位图） |
| [README.en.md](README.en.md) | English README |

## 许可证

[MIT](LICENSE)

<div align="center">
<sub>本插件不隶属于 OpenAI；ChatGPT 是其各自权利人的商标。</sub>
</div>
