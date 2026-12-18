# 更新日志

[English](./CHANGELOG.md) | **简体中文**

---

## [7.3.0] - 2026-12-18

### 新增

- 新增与各平台接口对齐的 `RoomKitManager`，支持进退房、按指定房间号预约、界面配置、联系人、课件、退出事件和屏幕共享拦截。原有 `RoomKit` 仍可使用，两者共用账号和房间会话。
- 设置 `theme: 'auto'` 可跟随系统主题。
- PC 和 H5 会议新增「质量监测」面板，可查看网络延迟、丢包率、上下行带宽以及音视频和屏幕共享的实时统计。

### 变更

- `RoomKitManager.setCoursewareList()` 和 `RoomKit.setCoursewareList()` 现在会实时更新当前课堂的课件列表。传入 `[]` 只清空预设课件，不影响本地上传的文件。
- 优化成员搜索和邀请流程，已入会成员不可重复邀请；结束会议和退出登录前增加二次确认。
- 升级 `tuikit-atomicx-vue3` 至 6.8.2，`@tencentcloud/tuiroom-engine-js` 至 4.3.8（`trtc-cloud-js-sdk` 2.16.2）。

### 升级说明

- `RoomKit.join(options)` 的调用方式不变。若在 TypeScript 中显式使用 `RoomKitJoinOptions` 标注其参数，请改用 `LegacyRoomKitJoinOptions`。`RoomKitJoinOptions` 现用于 `RoomKitManager.join(roomId, options)`。
- Electron 屏幕共享改为自动识别宿主桥接。原 `RoomKit.setScreenSourceProvider()` 和 `ScreenSourceProvider`、`ScreenSource`、`ScreenPermissionStatus` 类型不再对外提供。此前使用这些接口的宿主请改为接入 `electron/main.cjs` 和 `electron/preload.cjs`。

## [7.2.0] - 2026-12-11

### 新增

- 教育场景支持课件：新增 `RoomKit.setCoursewareList(coursewareList)` 与类型 `CoursewareItem`，进入课堂前传入课件列表后，老师可在课堂内打开 PPT、PDF、文档和图片课件。
- 新增导出 `DeviceDetect` 设备检测组件，宿主可在自己的会前页完成摄像头、麦克风、扬声器检测，并把检测结果作为 `mediaPreference` 传给 `createAndJoin` / `join`。
- 预约会议支持直接输入 userId 添加参会人，校验用户存在后即可加入名单。
- 课堂信息面板新增本地网络信息（信号强度、延迟、丢包等指标）。

### 变更

- 升级 `tuikit-atomicx-vue3` 至 6.8.0，`@tencentcloud/tuiroom-engine-js` 至 4.3.6（`trtc-cloud-js-sdk` 2.16.1）。
- 屏幕共享与白板默认推流码率调整为 3000 kbps。
- 教育场景课前检测移至宿主会前页，进入课堂后不再重复弹出设备检测。
- 优化会中聊天的消息列表、输入框与成员进出提示；同步教育场景 PC、H5 与 Electron 的界面样式。
- 成员人数为 0 时成员按钮不再显示角标；开始屏幕共享前先校验当前是否允许共享。

### 修复

- 修复卸载视图后未停止拉流，导致翻页后仍拉取非当前页视频流、之后无法打开本地摄像头的问题。
- 修复 PC 小窗模式下批注绑定到隐藏的共享视图的问题。
- 修复设备检测下拉框位置错误的问题。

## [7.1.8] - 2026-11-30

### 新增

- 会前页收进 RoomKit：新增导出 `PreConferenceView`（会议会前页，PC/移动端自动适配）与 `PreClassView`（教育会前页，按需加载；H5 仅学生入口），宿主无需再自行实现会前页。
- 教育场景支持隐藏邀请链接：`setUIConfig({ shareLink: '' })` 后，课堂信息、课程详情、移动端会前页与邀请文案中不再展示链接。
- 运行在 App WebView 内（页面 URL 带 `tuikit_host=uniapp-x`）时，摄像头/麦克风异常弹窗改为引导开启 App 系统权限，「去设置」直接打开 App 设置页，且不再提供刷新页面操作。

### 变更

- `SchedulePanel` 的 `schedule` 属性改为可选，不传时由 RoomKit 内置完成预约与修改预约。
- Electron 屏幕共享选择框默认选中第一个屏幕；无缩略图的共享源不再显示破图。

### 修复

- 修复 Windows 下屏幕共享源被占用或拒绝采集时误提示系统权限问题，改为提示更换共享目标。

## [7.1.7] - 2026-11-24

### 变更

- Electron 屏幕共享弹窗内部样式修改。

## [7.1.6] - 2026-11-23

### 修复

- 修复发布产物从 `@tencentcloud/tuiroom-engine-js/src/utils/environment` 引入 `isElectron` 的问题：该子路径只存在于引擎源码中，npm 发布包内没有 `src/` 目录，外部用户构建会解析失败。Electron 环境检测改为包内 `utils/environment` 自持。

## [7.1.5] - 2026-11-23

### 新增

- 支持 Electron 平台屏幕共享。包内新增宿主接入用的 `electron/main.cjs` 与 `electron/preload.cjs`；`RoomKit` 新增 `setScreenSourceProvider(provider | null)` API，`ScreenSource`、`ScreenSourceProvider`、`ScreenPermissionStatus` 类型从包入口导出。安装 preload 桥接后，内置 `ElectronScreenSourcePicker` 取代浏览器原生弹窗：屏幕/窗口实时预览、支持同时共享系统声音，macOS 屏幕录制权限被拒时引导用户前往系统设置开启。教育课堂自动注册 Electron provider，传入 `null` 恢复浏览器内置选择流程。
- PC 端设备故障弹窗覆盖系统权限被拒、设备未接入、屏幕录制被拒等场景，提示原因与处理方式。

## [7.1.4] - 2026-11-20

### 新增

- 预约课堂支持按 userId 添加成员。`UserPickerPC` 新增 `canAddByUserId`：输入合法且存在的 userId 时显示「按 userId 添加」操作行，回车或点击即可加入；格式不合法时提示 userId 格式，不存在时显示未找到。
- 已选列表支持显示不在联系人中的 userId。
- `contactData` 新增 `isValidUserId`、`useUserIdLookup`，其中 `useUserIdLookup` 从包入口导出。
- 新增 `TUICopyButton` 与 `TUIIconButton` 基础组件。`TUICopyButton` 复制后在复制/对勾图标间切换并给出绿色反馈，支持 `sm`/`lg` 两档尺寸与 `neutral`/`brand` 两种色调；`TUIIconButton` 为 22px 纯图标按钮，自带 hover/active/focus 状态。两者均从包入口导出。
- `TUIPopover` 新增 `bare`：去掉浮层自身底色、边框、圆角、阴影与内边距，由内容自绘卡片；默认关闭，不与 `showArrow` 同用。
- `copyTextToClipboard` 与新的 `useCopyFeedback` headless hook 迁入 base，`useCopyFeedback` 从包入口导出。
- 图标库新增 `logout`（`IconLogout`）。

## [7.1.3] - 2026-11-18

### 新增

- `RoomKitJoinOptions` 新增 `mediaPreference`（`preferMicrophoneOn` / `preferCameraOn`），进房后按偏好打开设备；房间开启全体静音或全体禁画时跳过对应设备（主持人与管理员除外），大房间全体静音时进房不再占用上行音视频位。
- 房间聊天上翻时显示新消息条数提醒，教育场景已开启。
- 教育场景聊天区新增老师移出学生、授予与收回白板权限的提示。

### 变更

- 教育场景课堂计时以预约开始时间为准，提前进入的课堂在预约时间到达前不显示计时。
- 教育场景老师关闭学生麦克风或摄像头、移出学生后不再弹出 Toast；学生进入课堂时老师端不再弹出 Toast。
- 奖杯庆祝消息改为仅发送给在线成员，重新进房或刷新页面不会重放。
- 教育移动端聊天输入框占位文案按课堂类型区分，全体禁言时提示老师已关闭学生聊天。
- 1v1 课堂不再展示全体静音与全体禁言。

### 修复

- 修复再次授予白板权限后，学生无法擦除之前笔迹的问题。
- 修复 Safari 下白板打开时无法开始屏幕共享的问题。
- 修复白板工具栏不跟随 RoomKit 语言的问题。
- 修复教育场景离开课堂消息偶现未发送到聊天区的问题。
- 修复教育 H5 键盘遮挡聊天输入框、iOS 输入时竖屏被识别为横屏，以及 iOS Chrome 横屏两侧安全区重复留白的问题。
- 修复教育场景白板授权状态图标与英文成员列表列宽的问题。

## [7.1.2] - 2026-11-13

### 新增

- 教育场景支持小班课（1v6），PC 与移动端可用，支持全体静音、全体禁言和进出课堂消息。
- `setUIConfig` 新增 `widgetVisible`，可隐藏内置工具栏按钮，会议与教育场景均生效。

### 变更

- 屏幕共享与白板默认推流码率调整为 5000 kbps；预约时长改为 15/30/45 分钟、1/2/3 小时。
- 会中人数改用后台 `participantCount`；默认会议或课堂名称中的用户名只保留前 10 个字符。
- 教育场景视频格子去掉授权边框；退出课堂后不再重置虚拟背景。

### 修复

- 修复教育场景加载白屏、学生端露出共享设置、屏幕共享时成员列表布局被切换，以及进出课堂消息发送的问题。
- 登录超出套餐日活上限（72000）时提示升级；房间操作失败按错误码提示。
- 修复教育移动端布局、白板撤销重做、按钮图标对齐和 Tab 焦点框等界面问题。

## [7.1.1] - 2026-11-05

### 变更

- 新增 老师/学生 角色入口
- 教育场景支持移动端横竖屏

## [7.1.0] - 2026-10-30

### 变更

- 升级 `tuikit-atomicx-vue3` 至 6.7.0。
- 新增教育 1v1 场景。

## [7.0.3] - 2026-10-30

### 变更

- 升级 `@tencentcloud/tuiroom-engine-js` 至 4.3.2，修复本地画面镜像问题。
- 音频设备菜单移除麦克风测试和扬声器测试。
- 主持人开启全体禁止屏幕共享时，普通成员已打开的白板会自动关闭。

### 修复

- 修复 H5 端快速连续点击切换摄像头按钮导致前后置摄像头或镜像状态错乱的问题，切换完成前按钮置灰不可点击。
- 修复主持人开启实时字幕（转写）时，其他成员未收到提示的问题。
- 修复中日韩等无空格文字的字幕超出单行字幕窗口、导致文字被挤出可视区域的问题。
- 修复 PC 端工具栏「更多」菜单中部分按钮图标显示错误，以及切换语言后文案未更新的问题。

## [7.0.2] - 2026-10-29

### 变更

- 升级 `tuikit-atomicx-vue3` 至 6.6.3。

### 修复

- 修复屏幕分享结束后，H5 端远端摄像头画面由 cover 变为 contain 模式播放的问题。
- 修复 H5 端进入全体静音房间后，麦克风按钮显示为开启、点击无响应且不提示已禁用的问题。
- 修复 Safari 下视频圆角失效，以及视频格子上说话光圈被裁切的问题。

## [7.0.1] - 2026-10-28

### 新增

- 新增白板批注功能


## [7.0.0] - 2026-10-23

### 新增

- 正式发布 `@tencentcloud/roomkit-web-vue3` v7.0.0 npm 包，基于 `atomicx` State 层全新重构的 Vue 3 会议 UI 组件库，提供 ESM 与 CJS 两种构建产物及完整 TypeScript 类型声明。
- 新增基于类的命令式核心 API：`RoomKit`，提供 `RoomLayoutTemplate`、`ExitReason` 及强类型的 `RoomKitJoinOptions` / `RoomKitEventMap`。
- 新增 `ConferenceView` 场景视图，PC 与移动端（H5）开箱即用。
- 支持完整会中能力：视频布局切换、摄像头/麦克风设备管理、屏幕分享、会中聊天、成员管理、会议预定、云端录制、实时字幕（转写）、互动白板、小窗模式、视频特效。
- 新增会前组装能力：`SchedulePanel`、`ScheduledListPC` / `ScheduledListMobile`、`MeetingDetailMobile`、`SettingsDialogPC`、`AudioDeviceMenu`、`VideoDeviceMenu`、`LanguageButton`、`ThemeButton`、`useDeviceFault`。
- 新增主题（`ThemeName`）、国际化（`i18n` / `t` / `useI18n`）、UI 配置（`RoomKitProvider` / `setUIConfig` / `useUIConfig`，支持图标覆盖）及全套 `TUI*` 基础组件。

### 变更

- 语义化版本跃迁：v7.0.0 取代已废弃的 v6.x 版本线（`@tencentcloud/roomkit-web-vue3` ≤ 6.2.x）。对外 API 与 v6.x 不兼容。
