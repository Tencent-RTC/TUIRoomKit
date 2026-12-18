# TUIRoomKit Electron 接入示例（tui-room-kit-react-access）

基于 `@tencentcloud/roomkit-electron-react`（tui-room-kit-react）+ `tuikit-atomicx-react-electron`（WASM 引擎）的 React Electron 多人会议 demo，包含完整的**登录 → 首页（会前）→ 会议页**链路。

页面链路：`HashRouter` + `LoginGuard`，凭据存 `sessionStorage['tuiRoom-userInfo']`（`SDKAppID` / `userID` / `userSig`）；首页用 demo 自实现的 `Preconference`（会前卡片 / 预约列表 / 会外邀请）发起或加入会议；`ConferencePage` 把 `RoomKit.createAndJoin` / `join` 注入的容器交给 kit 单例渲染会中 UI，`exited` 时以纯路径回首页并清掉 URL query。UserSig 仅由本地密钥签发，不提供云函数兜底。

## 环境要求

- Node.js ≥ 18
- Windows 10+ / macOS 11+（trtc-electron-sdk 平台要求）
- 腾讯云 SDKAppID 与 SecretKey（[控制台](https://console.cloud.tencent.com/trtc) 创建应用后获取），填入 `src/renderer/src/config/basic-info-config.ts`；登录页只需输入 userID，UserSig 由本地签发（**仅调试**）
  - 该文件由 `basic-info-config.example.ts` 复制而来，**已被 .gitignore 排除**（内含私钥，禁止提交）；`npm run dev` / `npm run build` / `npm run typecheck` 会在其缺失时自动从模板生成
  - CI 可注入 `SDKAPPID` 与 `SDKSECRETKEY` 环境变量（必须成对提供）；脚本不会打印密钥本身

## 快速开始

```bash
# 1. 构建引擎（仅需一次，产物在 atomic_engine/.../react-electron/dist）
cd ../../../atomic_engine/src/atomic/web/react-electron && npm install && npm run build

# 2. 安装 demo 依赖（kit 与引擎经 file: 协议源码联调）
cd ../../../../atomic_uikit/electron/room/tui-room-kit-react-access && npm install

# 3. 准备应用凭据（dev / build / typecheck 会自动从模板生成）
cp src/renderer/src/config/basic-info-config.example.ts src/renderer/src/config/basic-info-config.ts
# 编辑 basic-info-config.ts，填入 SDKAPPID 与 SDKSECRETKEY

# 4. 启动开发模式 / 类型检查 / 页面测试 / 构建
npm run dev
npm run typecheck
npm test
npm run build
```

`npm test` 在 jsdom 下覆盖登录守卫、首页创建/加入/登出、会议页进房参数与 `exited` 清理；kit、原生 Engine 根 API 与本地凭据模块由 `test/setup.ts` 统一 mock，不加载 WASM 或原生 `.node` 模块。

打包安装包（Q7：本机只验证配置可解析，实际出包由整体交付验证）：

```bash
npm run pack:win   # Windows NSIS -> release/TUIRoomKitReactAccess-<version>-Setup-x64.exe
npm run pack:mac   # macOS DMG，一次产出 arm64 与 x64 两个包
                   #   scripts/pack-mac.sh 分两轮：替换对应架构的 .node、暂存框架到
                   #   Contents/Frameworks，结束后恢复开发用二进制
```

## 工程要点

- **开发期源码依赖**：`electron.vite.config.ts` 把 `@tencentcloud/roomkit-electron-react` 别名到 `../../roomkit/react/roomkit/index.ts` 源码，改 kit 即时生效；预约/邀请直接复用 RoomKit 包根和原生 Engine 根 API。引擎包通过 npm `file:` 依赖消费其 `dist` 产物。
- **单 React 实例**：`react` / `react-dom` / `react/jsx-runtime` / `react/jsx-dev-runtime` 四个 alias 加 `dedupe`，避免 kit 源码与 demo 各自解析到不同 React 副本导致 `Invalid hook call`。
- **原生模块加载**：`trtc-electron-sdk` 是 native `.node` 模块，不能进入 bundler 的静态依赖图 —— 由 `src/renderer/src/shims/trtc-electron-sdk.ts` 在运行时经 `globalThis.require` 加载（渲染进程 `nodeIntegration: true`）。**该 shim 必须被打进 renderer bundle**：alias 指向 shim，`optimizeDeps.exclude` 只服务于 dev；禁止把该 id 列入 `rollupOptions.external`，否则产物会保留裸 `import ... from "trtc-electron-sdk"`，打包后 `file://` 下的原生 ESM 无法解析该 specifier，页面直接白屏。`test/native-sdk-bundle.test.ts` 会在构建后扫描产物守住这条红线。打包时 `asarUnpack` 释放 `build/Release/**`。
- **扬声器测试音频**：`electron-builder.yml` 的 `extraResources` 把 `../../roomkit/react/roomkit/assets/TestSpeaker.mp3` 放到 `resources/TestSpeaker.mp3`；kit 的 `getSpeakerTestAudioPath()` 通过 `process.resourcesPath` 解析。
- **macOS 设备权限**：主进程 `src/main/media-access.ts` 在 `app.whenReady()` 后查询并申请麦克风/摄像头权限；被拒绝时弹窗并可跳转系统设置。权限文案随系统语言切换（Info.plist 英文兜底 + `Resources/<lang>.lproj/InfoPlist.strings`）。`packaging/entitlements.mac.plist` 为后续签名/公证准备。
- **WASM 引擎**：`tuikit-atomicx-react-electron` 随 renderer 打包（wasm 内嵌进 glue 单文件）。embind 初始化依赖 `new Function`，`index.html` 的 CSP `script-src` 必须同时含 `'unsafe-eval'` 与 `'wasm-unsafe-eval'`，否则引擎初始化静默失败、所有 API 报 `Pipeline not initialized`。

## 安全说明（重要）

本 demo 为降低接入门槛，渲染进程直接使用：

```js
webPreferences: { nodeIntegration: true, contextIsolation: false }
```

这让渲染进程页面拥有完整 Node.js 能力。**生产应用不要这样做**：

1. 关闭 `nodeIntegration`、保持 `contextIsolation: true`；
2. 在 `src/preload/index.ts` 用 `contextBridge` 暴露最小 API（如 `require('trtc-electron-sdk')` 的受控包装）；
3. 收紧 `index.html` 的 CSP（当前为兼容 wasm / 远程资源已放宽松）。

另外：**SecretKey 本地生成 UserSig 仅限调试**，且不提供任何云函数兜底；生产环境 UserSig 必须由业务服务端签发。

### 外部链接策略

登录页的《隐私保护指引》《用户协议》不再在 Electron 新窗口内加载，统一由主进程 `src/main/external-links.ts` 与 `registerExternalLinkGuard()` 处理：

- `setWindowOpenHandler` 覆盖 `target="_blank"` / `window.open`，`will-navigate` 覆盖当前窗口导航；两者都拒绝在应用窗口内加载外部页面。
- `http/https` 公网链接交给 `shell.openExternal()` 在系统浏览器打开；`file:` / `javascript:` / `data:`、未知协议以及本机与内网地址（`localhost`、私网段、内网段）一律拒绝。
- 设备权限弹窗使用的系统设置 deep link（`x-apple.systempreferences:` / `ms-settings:`）按平台精确白名单保留，仍由系统打开对应面板。
- 应用自身页面（开发期 dev server origin、打包后 `file:`）保持站内导航，不影响路由、刷新与 HMR。

> 这属于纵深防御，不是沙箱加固：渲染进程仍开启 `nodeIntegration`，若已被注入任意 JS 仍可绕过主进程守卫。彻底加固见上面 1~3 条。
