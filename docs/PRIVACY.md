# Privacy and data

The app starts in Chinese and offline. Local preferences remember language, palette, scene, lamp, motion, navigation and reading options. They are stored separately from writing and excluded from collection backups. The clock and seasonal details use the local date and time without location access. A conversation normally lasts until the window closes or reloads. A screen cover hides text without locking the collection. Operating systems, extensions, keyboards and clipboards may retain their own data.

## External requests

- [WebDAV sync](SYNC.md) is off by default. **Connect & read** sends the login and app password to the selected HTTPS service and requests a single file. The service sees the account, IP address, path, transfer sizes and timing. The sync passphrase and local key stay on the device. The provider may retain prior versions and access logs.
- Manual sync requires confirmation for each transfer. You can keep the WebDAV login and sync key in memory until disconnect, lock or exit.
- **Auto-sync** requires a separate opt-in on each device. After the first review, new saved entries (including time letters), imports, moods and calendar notes can upload without another prompt while Saved is unlocked and the app is in front. The app also checks for new cloud entries. Locking, covering the screen and backgrounding pause automatic checks. Requests already sent may complete.
- An opted-in device uses the collection key to encrypt a separate local profile containing the server address, account, app password, sealed sync key, salt and up to 4,000 entry creation times. Mac stores it in `auto-sync.ldprofile` next to the collection. Other clients use the collection storage key with `.auto.1` appended. Anyone who unlocks the local collection can use this connection. It is excluded from sync files and backups. Turn off auto-sync or disconnect to remove this profile, even while locked. To revoke a credential, use the provider's account settings. Local removal leaves server copies intact. Keep a separate backup.

- Online chat sends a submitted message and up to six completed online exchanges. Ask API sends one message after a separate preview. Neither automatically reads saved entries, earlier offline messages or letters. The chosen service receives your IP address, model name and bearer credential. It may bill you and retain requests.
- Use a trusted HTTPS endpoint with a short-lived, scoped credential, preferably through your own gateway. Keep long-lived provider keys on your server. Client-side software cannot hide a key from a compromised device, browser extensions or the selected provider.
- Chat uses the Authorization header, omits cookies, refuses redirects and suppresses replies containing the exact key. This cannot detect every encoded or partial disclosure. Chat keys are excluded from app storage and backups. Disconnecting releases the chat configuration. A cancelled request may already have reached the provider.
- No shared provider key is shipped. Do not put a secret in the URL, model name or ordinary message text. See [API key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety).

## Optional Mac Keychain storage

The Mac app offers a separate, initially unchecked option for Saved, the Write copy, the letter draft, backups and cloud sync. System authentication is required to save, use or remove an entry. Each purpose has one passphrase matched to the file's salt. The native host derives the key and returns it to the bundled page without filling the password field. No lookup happens on startup or during automatic sync.

Keychain entries are separate from exports and the automatic connection. These entries exclude the WebDAV app password and model credentials. Removing an entry keeps the files and connection. To remove the connection, turn off auto-sync. Before uninstalling, remove any unwanted entries in **Settings → Privacy & backups → Manage Keychain passphrases**.

## Local data

Mac uses an app container. Android and iOS use private web view storage. On iOS, export opens the system share sheet with a temporary encrypted file. Liudeng removes the temporary copy when sharing completes or is cancelled. Windows uses the Edge profile associated with its app window. Collections on all four platforms are encrypted with a passphrase. All platforms support encrypted exports. Write and Letters each have a separate optional encrypted copy outside collection exports. Write saves only on request. Its copy persists after submission until cleared. Back up before uninstalling, moving files or clearing data. Passphrases cannot be recovered.

A check-in is saved only after you press Save. Its date, selected feeling, optional label, note and tags are part of your collection. Check-ins share its 2000-item limit and are included in encrypted backups. No mood is inferred from a conversation. Neither API mode includes calendar entries automatically.

The liudeng-1 envelope uses PBKDF2-SHA-256 with 600,000 iterations, a random 16-byte salt and AES-GCM with a fresh 12-byte IV. An export includes entry text, kind, creation time and optional tags, salutation length, pin and archive flags. Trash and both draft slots stay out of exports. Restore previews new entries before merging. Removal can be undone for the latest item for 30 seconds, until locking or quitting. Other copies, filesystem snapshots and cloud folders are outside the app’s control.

Some retired standalone HTML builds stored entries in plain text. Those historical browser profiles may still hold earlier copies. A calendar note is a separate encrypted entry with the chosen date on the first line. Tag filters are cleared on lock. Verify backup reads and checks the selected file locally. The summary shows no entry text and leaves the collection and reminder dates unchanged.

Android uses system authentication for optional app lock and the system file picker for backups. No fingerprint data enters the app. Local replies cannot monitor your safety or summon help.

---

# 隐私与数据

## 默认行为

留灯在本机展示文字和矢量插画，雨声在本机合成。无需注册留灯账号，没有埋点或广告。不会后台读取聊天记录、扫描联系人或调用麦克风。默认不自动发送内容。所有练习都使用虚构的例子。

默认情况下，本次对话、未收藏的信、声音和回应偏好只放在当前窗口。语言、主题、窗景、灯光、动效、侧栏和阅读选项单独保存在本机，不进入收藏备份。自动窗景只用设备日期和时间，不请求定位。

启用加密收藏时会建立空的加密容器。手动保存或编辑心情也会更新收藏。日期、心情、可选描述、备注和标签与其他收藏共用 2000 条容量，一起进入加密备份。部分已停用的早期独立 HTML 版曾以明文保存收藏，使用同一浏览器配置的人仍可能读到历史副本。留灯不会自动推断心情，两种 API 模式均不会自动附加日历记录。

信纸可开启加密自动暂存。普通输入框仅手动暂存，提交后副本仍保留。两份草稿独立加密，均不随收藏导出。Mac 在容器的 WriteCopy 目录保存输入框副本，其他端使用 liudeng.write.1. 加平台名。操作系统和浏览器仍可能管理自己的缓存、窗口快照和故障日志。

## 可选的外部请求

[WebDAV 云同步](SYNC.md#webdav-云同步)，默认关闭。点「连接并读取」时，会把账号和应用密码发给用户选择的 HTTPS 网盘，读取指定文件。服务端能看到账号、IP 地址、文件路径、传输时间和大小。同步口令和本机密钥留在设备上。服务商可能保留历史版本和访问日志。

手动同步每次都要核对确认。可选择在内存中暂留登录凭据和同步密钥，断开、锁定或退出后清除。

「自动同步」需要每台设备单独开启。确认首次同步后，留灯在前台且收藏夹已解锁时会自动接收新增记录，也会上传新增的收藏（含时光信）、导入记录、心情和日历补记，此后不再逐次询问。锁定、遮挡或离开应用会暂停检查。已发出的请求可能完成。

开启后，网盘地址、账号、应用密码、封装后的同步密钥、盐值和记录创建时间会用本机收藏密钥单独加密保存。Mac 放在收藏文件旁的 `auto-sync.ldprofile`，其他端的存储键在收藏键后追加 `.auto.1`。能解锁本机收藏夹的人也能使用该连接。配置不随收藏备份或同步。关闭开关或断开连接会清除本机配置，收藏锁定时也可关闭。需要撤销应用密码时请到网盘操作。本机移除不会删除云端副本，请另存备份并检查服务端的保留规则。

「联网模型」默认关闭。启用后每次提交会直接发送当前输入、模型名、授权密钥和本次联网最近 6 轮成功的问答。不会自动附加启用前的对话、信纸或收藏。密钥只在当前会话内使用，切回本地、清空对话、更换配置或退出会清除旧配置。停止等待无法撤回请求。服务商可能保留内容并收费。

「问 API」初始关闭。开启本身不会发出请求。每次确认后，所选外部服务会收到模型名、一条用户消息、授权密钥和常规网络信息（包括 IP）。留灯不主动保存密钥，也不跟随重定向。地址和模型仅在当前窗口临时保留，关闭入口会清除。回复作为纯文本显示，可手动收藏。取消等待不能撤销已经发出的请求。服务商的计费、保存与删除规则由其决定。请使用可信来源的应用、可信服务和单独限额的临时密钥，留意浏览器扩展及密码管理器。勿向他人提供含密钥的截图或日志。

## 存储位置

| 制品 | 收藏方式 | 注意事项 |
| --- | --- | --- |
| iOS 预览版 | WKWebView 私有存储中的 liudeng.ios.shelf.1 与 liudeng.draft.1.ios | 卸载或更换签名身份前请先导出收藏。 |
| Android 应用 | 应用私有 WebView 存储中的 liudeng.android.shelf.1 和 liudeng.draft.1.android | 清除应用数据或卸载会移除本机内容。先导出收藏，另行处理草稿。 |
| Mac 应用 | 应用沙盒的 Application Support/Liudeng/collection.liudeng | 收藏读写与导出使用加密文件。自动同步连接和钥匙串另行管理。正式版与测试版容器独立。 |
| Windows 客户端 | 浏览器本机存储中的 liudeng.win.shelf.1，保存加密集合 | 固定使用同一个 Edge 用户资料和文件位置。移动目录、切换用户资料、无痕浏览或清理浏览数据会影响读取。 |

加密草稿采用独立口令和同一加密格式。Mac 使用收藏目录下的 Draft/collection.liudeng，Android 和 Windows 分别使用 liudeng.draft.1.android 和 liudeng.draft.1.windows。清除加密副本会写入空的加密集合，原口令仍有效。草稿不进入收藏备份。锁上收藏不影响信纸和已经开启的暂存。

不同入口的本机存储互相独立。Windows 客户端校验界面资源后，通过 Edge 应用窗口打开。浏览器自身的联网、同步、插件和扩展权限由该浏览器管理。

## 口令和备份

Mac 的收藏夹、输入框草稿、信件草稿、备份文件和云同步都可以单独选择存入本机钥匙串，默认不勾选。保存、使用和移除时需要系统验证。每类保留一个口令，按加密文件的盐值匹配。原生程序将派生密钥返回内置页面，口令不会填回输入框。启动和自动同步不会查询钥匙串。

留灯的钥匙串项目与备份、自动同步连接各自独立，其中不含网盘应用密码或联网模型密钥。移除口令会保留文件和已设连接，要移除连接请关闭自动同步。卸载前可在「设置 → 隐私与备份 → 管理钥匙串口令」移除不再使用的项目。

iOS 通过系统分享面板导出加密文件，分享完成或取消后清理临时副本。四个客户端使用设备内的 Web Crypto 接口。格式 liudeng-1 使用 PBKDF2-SHA-256、600000 次迭代、16 字节随机盐和 AES-GCM。每次写入生成新的 12 字节随机初始向量。导出会另外生成随机盐和备份密钥。本机口令与备份口令互相独立，留灯没有托管恢复密钥。未经过独立安全审计。

导出包含收藏正文（含已保存的心情）、类别、收藏时间，以及可选的标签、信件称呼长度、置顶和归档标记。回收站不随备份导出。恢复时先检查结构、数量和大小，确认后才合并。错误口令、错误格式或超过容量会中止导入。旧版软件可能忽略较新版本加入的可选字段。请保留原备份到确认迁移完成。

日历补记是一条独立的加密收藏，正文首行是所选日期。锁定时清除标签筛选。「验证备份」只在本机检查所选文件，结果不显示正文，不改收藏和备份提醒时间。

移除收藏会改写当前集合。最近移除的一条在内存中保留最多 30 秒供撤销，退出、锁上收藏或再次移除会提前结束。已导出文件、操作系统备份、同步目录中的旧副本、系统剪贴板和其他设备上的副本需要分别管理。程序不承诺从硬盘物理抹除历史数据。

## 权限与选择

- Android 版用系统 WebView 加载 APK 内置页面。系统文件选择器只处理你选择的文件，选择云盘可能导致该服务同步加密文件。应用声明网络权限供可选的云同步和 HTTPS API 使用，另有系统生物识别权限。生物识别或设备锁由系统验证，留灯不读取指纹。可选应用锁保护进入界面，不能代替收藏和草稿口令。应用请求系统禁止截屏、关闭应用自动备份，后台会隐藏窗口。系统键盘、剪贴板和第三方文件服务仍由各自的设置控制。
- Mac 版使用沙盒、用户选择的文件读写权限和网络客户端权限。在测试用 Mac 上，WebKit 进程缺少网络客户端权限时无法启动。窗口只允许载入内置主页面，另有内容规则拦截 HTTP 明文连接和 WebSocket。页面内容安全策略允许 HTTPS 请求，目标由用户在发送前核对。
- 「接着聊」和「复制」只在用户操作时写入系统剪贴板。系统剪贴板可能跨设备同步。若把文字粘贴给外部服务，后续处理由该服务决定。
- 遮挡功能只在界面上隐藏文字，任何人都能恢复。收藏解锁时，其内容和解密能力会在当前窗口内可用。设备交给他人前请锁上收藏、清空不想留下的临时内容并使用系统锁屏。

本工具不提供医学诊断、心理治疗、紧急监护或自动救援。隐私问题请参照[安全反馈](../SECURITY.md)。
