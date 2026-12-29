# Client architecture

Liudeng adapts three ideas from Kazumi's [core registration](https://github.com/Predidit/Kazumi/blob/7f32341/lib/core_module.dart), [page modules](https://github.com/Predidit/Kazumi/blob/7f32341/lib/pages/index_module.dart) and [collection repository](https://github.com/Predidit/Kazumi/blob/7f32341/lib/repositories/collect_crud_repository.dart). The build compiles a self-contained interface for Android WebView, iOS or Mac WKWebView or the Windows Edge app window. Each host uses encrypted collection storage. There is no Flutter runtime or JavaScript package installation.

## Where to make changes

| Concern | Entry point | Responsibility |
| --- | --- | --- |
| Startup | src/core.js, src/main.js | Inject storage and transport, then bind collection updates and initial mode |
| Navigation | src/navigation.js | Resolve page IDs and run page entry actions |
| Interaction | src/pages/ | Chat, letters, mood calendar, saved items, room and settings own their controls |
| Shared UI | src/components/dialog.js | Modal controls and fields |
| Data | src/models/mood.js, src/models/collection.js, src/repositories/collection.js | Validate, copy, merge and publish successful writes |
| Services | src/services/ | Allowlisted appearance values, backup encryption and chat sessions |
| Hosts | src/platform/ | Detect the shell and adapt storage and lifecycle events |
| Mac Keychain | src/platform/passphrases.js, mac/Passphrases.swift | Scope per-purpose requests to the bundled page, authenticate each action and return a file-specific key |
| Cloud sync | src/models/sync.js, src/services/sync.js, src/platform/webdav.js | Plan changes, enforce file preconditions and route requests through a native or CORS transport |
| Auto-sync | src/pages/saved/autosync.js, src/services/autoqueue.js, src/services/autoprofile.js | Consent, foreground scheduling, cancellation and a separate encrypted local profile |

The build and source archive both read src/modules.json. Files share one function scope in manifest order. Register new files before their first use and keep startup in main.js. These boundaries are conventions, not a security sandbox.

## UI and local dates

The five routes share one navigation state. Narrow screens scroll the room above a fixed dock. Larger displays scroll the paper pane. The touch indicator has no hit target, and in high contrast the native scrollbar stays available. Base rules live in src/base.css and the responsive, settings, mood and scene styles in src/styles/. The Python drawing files under src/ build the layered SVG locally.

Appearance and window schedules run independently. src/pages/room/cycle.js refreshes the hour on resume. The Mac host validates the compact preference string before saving it. Other clients keep it under a host-specific local storage key. Never add free text, tokens or provider configuration to these preferences.

A mood uses an ordinary collection entry with a date in its first line. Its timestamp preserves creation order. The stored civil date determines calendar placement even after a timezone change. The collection and backup validators, size cap and commit notifications are shared. The calendar never queries a model.

## Seasons, desk and mailbox

- The six base views and the seasonal overlay are independent. Keep a single clock for calendar changes. Neither the season nor the room layout is part of a synced entry. The Mac bridge validates the option names and integer positions before storing either preference.
- Time letters use the existing encrypted collection envelope. A time letter starts with a civil date and optional recipient on two separate lines. Lists, filters, trash and sync previews use the envelope label. Only an explicit read of an active, due letter renders the rest. A legacy client with the passphrase can display the raw entry.
- Weekly and monthly charts count check-ins. A calendar note and a time letter remain separate entry types.

## Paths to preserve

- The cat's idle stretch and second tap on its back share one SVG timeline in src/pages/room/yawn.js. Its frame callback only runs during the gesture. The room scheduler owns idle poses and cancellation.
- Keychain access requires an explicit choice. The Mac bridge validates the main frame, purpose and salt. Item identity includes the bundle ID and purpose. The native host uses LocalAuthentication and the file-based Keychain. CommonCrypto derives the same key as the Web Crypto path. The check build replaces both authentication and storage with in-memory fixtures.
- Sync reuses the collection envelope with a separate key. The preview selects additions and resolves paired edits. The client checks the collection revision and remote snapshot before a conditional PUT, then verifies the file before committing local changes. The Mac and Android bridges accept a single filename and encrypted writes only. See [the service contract](SYNC.md).
- An authenticated `liudeng-auto-1` profile is the device opt-in. The collection key encrypts the profile and wraps the sync key in distinct AES-GCM contexts. Store no raw key or passphrase. Creation times from both sides only veto additions. They never select a replacement. Read the file unconditionally after unlock or a local edit. A foreground check may reuse the last strong ETag only while the local revision is unchanged. Stop transfers and drop live keys at lock.

- A saved item passes through collection.save and the selected store. Only a successful write triggers subscribers. Use collection.merge to preview an import before committing. Keep the existing storage key and encrypted format.
- The online page previews the provider and obtains consent. The chat service owns the active controller and up to six completed turns. Disconnect cancels the request and clears the session. A late response cannot populate a replacement session. Never log request options or persist credentials.

Run `python3 -B dev.py` for a rebuild and Node checks when available. Run `python3 -B dev.py --test` for browser coverage. For Android use `python3 -B dev.py --android` followed by `node tests/android.cjs --dev` to exercise the development APK page with a simulated host.

## 中文说明

四季与六扇窗独立组合，沿用同一个本地时钟。季节与书桌布置保存在本机，不进入同步。Mac 桥接层先校验选项和坐标。

时光信使用现有加密收藏格式，正文前两行依次为拆信日期与可空的称呼。列表、搜索、回收站与同步预览只显示信封信息。仅主动打开到期且未删除的信才显示正文。解锁旧版收藏夹仍可读到原始条目。心情图表只统计心情打卡，排除补记和时光信。

Mac 钥匙串由用户主动选择。原生桥接校验主页面、用途和盐值，按应用标识与用途区分项目。系统验证后访问本机钥匙串，使用 CommonCrypto 派生与网页端兼容的密钥。检查版使用内存模拟验证和存储。

窗边猫的主动伸展和第二次轻点猫背共用 yawn.js 中的 SVG 动画，房间调度器负责触发和中断。

同步复用收藏文件格式，单独派生密钥。预览列出新增项和待核对的编辑。写入前复查本机与云端版本，按条件写入，再回读密文，最后提交本机改动。Mac 和安卓分别使用原生桥接，固定文件名且只接受加密数据写入。详见[接口约定](SYNC.md#webdav-云同步)。

本机单独保存 `liudeng-auto-1` 加密配置。收藏密钥分别加密同步密钥和配置，使用不同的附加认证数据。两端的创建时间只用于排除旧记录，不能用来决定替换。解锁或本机有更新后完整读取文件。仅本机版本未变时，前台检查才可复用上次核实的强 ETag。锁定后中止传输并释放会话密钥。

四个客户端分别使用 Android WebView、iOS 和 Mac WKWebView 和 Windows Edge 应用窗口，内部界面资源按平台生成，收藏统一加密保存。页面交互按功能放在 src/pages，导航集中在 navigation.js，平台差异放在 platform。新增文件先登记到 src/modules.json，构建与源码打包共用这份清单。各文件共享作用域，目录划分不提供安全隔离。

外观与窗景分别按本机时间更新，偏好仅接受预设值。心情记录沿用收藏结构，首行的本地日期决定日历归属，独立的时间戳用于排序。切换时区不会重排记录所属日期。

收藏通过仓库读写，写入成功后再通知页面。联网聊天由独立服务管理请求和最近六轮对话，断开时取消请求并清空会话。测试使用虚构数据和模拟接口。
