# TUIRoomKit Electron 接入示例（tui-room-kit-vue3-access）

基于 `@tencentcloud/roomkit-electron-vue3`（tui-room-kit-vue3）+ `tuikit-atomicx-vue3-electron`（WASM 引擎）的 Electron 多人会议 demo，演示完整接入流程：

**登录（userID）→ 首页（创建/加入/预约/会外邀请）→ 会议页（ConferenceView）**

## 环境要求

- Node.js ≥ 18
- Windows 10+ / macOS 11+（trtc-electron-sdk 平台要求）
- 腾讯云 SDKAppID 与 SecretKey（[控制台](https://console.cloud.tencent.com/trtc) 创建应用后获取），填入 `src/renderer/src/config/basic-info-config.ts`；登录页只需输入 userID，UserSig 由本地签发（**仅调试**）
  - 该文件由 `basic-info-config.example.ts` 复制而来，**已被 .gitignore 排除**（内含私钥，禁止提交）；`npm run dev` / `npm run build` 会在其缺失时自动从模板生成

## 快速开始

```bash
# 1. 构建引擎（仅需一次，产物在 atomic_engine/.../vue3-electron/dist）
cd ../../../atomic_engine/src/atomic/web/vue3-electron && npm install && npm run build

# 2. 安装 demo 依赖（kit 与引擎经 file: 协议源码联调）
cd ../../../../atomic_uikit/electron/room/tui-room-kit-vue3-access && npm install

# 3. 准备应用凭据（npm run dev / build 也会在文件缺失时自动从模板生成）
cp src/renderer/src/config/basic-info-config.example.ts src/renderer/src/config/basic-info-config.ts
# 编辑 basic-info-config.ts，填入 SDKAPPID 与 SDKSECRETKEY

# 4. 启动开发模式
npm run dev
```

打包安装包：

```bash
npm run pack:win   # Windows NSIS 安装包 -> release/TUIRoomKitAccess-<version>-Setup-x64.exe
npm run pack:mac   # macOS DMG（一次产出 arm64 与 x64 两个包）
                   #   release/TUIRoomKitAccess-<version>-arm64.dmg
                   #   release/TUIRoomKitAccess-<version>-x64.dmg
                   # scripts/pack-mac.sh 分两轮打包，每轮：
                   #   1) 把 build/Release/<arch>/trtc_electron_sdk.node 换到 Release 根目录
                   #   2) 把 build/mac-framework/<arch>/ 拷到包的 Contents/Frameworks
                   #      （.node 通过 @rpath 到那里加载 TXLiteAVSDK_TRTC_Mac.framework）
                   # 结束后自动恢复开发用二进制并清理临时目录
```

## 接入指引

| 步骤 | 代码位置 | 说明 |
| ---- | -------- | ---- |
| 登录 | `src/renderer/src/views/LoginView.vue` | 输入 userID 并勾选协议后，用 `config/basic-info-config.ts` 里的 SecretKey 本地签发 UserSig（`genTestUserSig`，**仅调试**），再 `useLoginState().login()` |
| 首页 | `src/renderer/src/views/HomeView.vue` | 创建/加入跳转会议页；预约用 kit 的 `ScheduledListPC` + `SchedulePanel` 组件装配；会外邀请由 demo 自实现（kit 不内置该 UI） |
| 会议 | `src/renderer/src/views/ConferencePage.vue` | `RoomKit.getInstance(credentials)` 后 `createAndJoin` / `join`，`container.appendTo` 指定挂载节点；监听 `exited` 事件返回首页 |

kit 公开 API（`@tencentcloud/roomkit-electron-vue3`）：`RoomKit`、`ConferenceView`、`ScheduledListPC`、`SchedulePanel`、`SettingsDialogPC`、`LanguageButton`、`ThemeButton`、`RoomKitProvider`、`genTestUserSig`、`i18n` 等，详见 `../../roomkit/vue3/README` 与公开导出面（`roomkit/index.ts`）。

## 工程要点

- **开发期源码依赖**：`electron.vite.config.ts` 把 `@tencentcloud/roomkit-electron-vue3` 别名到 `../../roomkit/vue3/roomkit/index.ts` 源码，改 kit 即时生效；预约/邀请直接复用 RoomKit 包根和原生 Engine 根 API。引擎包通过 npm `file:` 依赖消费其 `dist` 产物；若 Windows junction 在目录重命名后失效，删除 `node_modules` 中的失效链接并用 `New-Item -ItemType Junction` 重建即可。
- **单 vue 实例**：别名强制 kit 源码与 demo 共用 demo 的 `vue`，避免响应式上下文分裂。
- **原生模块加载**：`trtc-electron-sdk` 是 native `.node` 模块，不进 renderer bundle —— 经 `src/renderer/src/shims/trtc-electron-sdk.ts` 垫片在运行时 Node `require` 加载（渲染进程 `nodeIntegration: true`）。打包时 `asarUnpack` 释放 `.node` 产物。
- **macOS 设备权限**：主进程 `src/main/media-access.ts` 在 `app.whenReady()` 后查询并申请麦克风/摄像头权限（`systemPreferences.getMediaAccessStatus` / `askForMediaAccess`）；被拒绝时弹窗并可一键跳到系统设置对应面板。权限文案随系统语言切换（Info.plist 英文兜底 + `Resources/<lang>.lproj/InfoPlist.strings` 中文）。`build/entitlements.mac.plist` 为将来 Mac 签名/公证准备（Hardened Runtime 例外 + 设备权限）。
- **WASM 引擎**：`tuikit-atomicx-vue3-electron` 随 renderer 打包（wasm 已内嵌进 glue 单文件，无额外资源拷贝）。注意 embind 初始化依赖 `new Function`，CSP `script-src` 必须同时含 `'unsafe-eval'` 与 `'wasm-unsafe-eval'`，否则引擎初始化静默失败、所有 API 报 `Pipeline not initialized`。

## 安全说明（重要）

本 demo 为降低接入门槛，渲染进程直接使用：

```js
webPreferences: { nodeIntegration: true, contextIsolation: false }
```

这让渲染进程页面拥有完整 Node.js 能力。**生产应用不要这样做**：

1. 关闭 `nodeIntegration`、保持 `contextIsolation: true`；
2. 在 `src/preload/index.ts` 用 `contextBridge` 暴露最小 API（如 `require('trtc-electron-sdk')` 的受控包装）；
3. `index.html` 收紧 CSP（当前为兼容 wasm/远程资源已放宽松）。

另外：**SecretKey 本地生成 UserSig 仅限调试**；生产环境 UserSig 必须由业务服务端签发。

### 外部链接策略

登录页的《隐私保护指引》《用户协议》不再在 Electron 新窗口内加载，统一由主进程 `src/main/external-links.ts` 与 `registerExternalLinkGuard()` 处理：

- `setWindowOpenHandler` 覆盖 `target="_blank"` / `window.open`，`will-navigate` 覆盖当前窗口导航；两者都拒绝在应用窗口内加载外部页面。
- `http/https` 公网链接交给 `shell.openExternal()` 在系统浏览器打开；`file:` / `javascript:` / `data:`、未知协议以及本机与内网地址（`localhost`、私网段、内网段）一律拒绝。
- 设备权限弹窗使用的系统设置 deep link（`x-apple.systempreferences:` / `ms-settings:`）按平台精确白名单保留，仍由系统打开对应面板。
- 应用自身页面（开发期 dev server origin、打包后 `file:`）保持站内导航，不影响路由、刷新与 HMR。

> 这属于纵深防御，不是沙箱加固：渲染进程仍开启 `nodeIntegration`，若已被注入任意 JS 仍可绕过主进程守卫。彻底加固见上面 1~3 条。

## 测试与类型检查

```bash
npm test        # vitest：外链分类纯函数单测 + 主进程静态契约
npm run typecheck
```
