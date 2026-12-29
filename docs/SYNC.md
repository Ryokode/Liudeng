# WebDAV sync

[简体中文](#webdav-云同步)

Since 1.2.2, Liudeng can connect directly to a WebDAV folder you choose. Liudeng runs no account service or relay. The Nutstore preset supplies a folder address. The tests used simulated providers and fictional data.

## Connect two devices

1. Back up each collection separately. On the first device, open **Settings → Data & backups → Cloud sync**. Unlock Saved or create a local collection.
2. Choose **Nutstore** and use an app password from your account security settings. For another service or an existing subfolder, choose **Other WebDAV** and enter its final HTTPS folder URL. The account needs read and write access. [Nutstore app passwords](https://help.jianguoyun.com/?p=2064)
3. Choose **Connect & read**. This reads one file. Check the destination. If no file exists, create a sync passphrase of at least ten characters. Use a long passphrase different from the app password and each local collection password. Keep it somewhere safe. It cannot be recovered.
4. Select **Preview sync**. Review both directions and expand **Select entries** to exclude individual additions. Review each differing version. Only the final confirmation writes changes.
5. Repeat on the second device using the same folder and sync passphrase. Local collection passwords may differ. By default, run sync again on the first device to bring back new entries.

**Keep connected until Saved locks** keeps the folder, login credential and a non-exportable encryption key in memory for this unlock session. A new connection still requires a tap. Disconnect, lock Saved or close the app to forget the connection. Revoking an app password is a separate action in the provider account.

On Mac, **Save this passphrase to Keychain** remembers one sync passphrase for a matching file after successful verification or creation. Using it requires system authentication. Saving a new one replaces the old one. The WebDAV app password is separate. Removing a Keychain entry leaves auto-sync enabled if you set it up.

## Optional auto-sync

**Auto-sync is off by default on each device.** Open **Settings → Data & backups → Auto-sync**. Read the local storage notice and choose **Continue setup**. Unlock Saved, connect to the folder and enter the sync passphrase. If you are connected already, re-enter the sync passphrase. Review the first transfer, then choose **Sync & enable** or **Enable auto-sync**. With no entries on either side, **Create empty file & enable** starts a new encrypted file for later saves. Cancelling the preview leaves the switch off. Set up each device independently.

- While Saved is unlocked and the app is in front, a check runs after unlock, about four seconds after the last save and every two minutes. A check can also run on return or reconnection. When the local copy has not changed, a conditional GET can avoid downloading the same file again.
- Only new entries sync automatically. New imports can also upload. Earlier exclusions, ambiguous creation times and conflicting versions wait for review under **Cloud sync**. The client never resolves a conflict, propagates a deletion or recreates a missing file automatically. Previously seen entries present on only one side are left for review.
- Locking, leaving the app or covering the window pauses transfers. Unlocking Saved restores the connection. A temporary network failure retries after 30 seconds, two minutes and five minutes. Check the status under the switch if a server refuses access, the key or file changes unexpectedly, storage is full, or a write cannot be verified. Auto-sync needs a strong ETag. Without one you can still receive entries manually.
- The local collection key protects a separate encrypted profile with the server address, account, app password, sealed sync key, salt and a list of creation times. Anyone able to unlock Saved on this device can use this connection. The profile and passphrases are excluded from the sync file and collection exports.
- Up to 4,000 distinct creation times help flag old entries for review. The current two copies take priority, followed by the most recent timestamps. A restored entry that aged out of this list can appear new. Turn off auto-sync before restoring an old backup if you want to review every entry.
- To stop, turn off **Auto-sync** or choose **Disconnect**. This removes the saved connection on that device and keeps both collections. A request already sent may complete. If removal fails, retry before quitting. Revoke the app password at the provider to invalidate it on other devices as well.

## How changes are handled

- Saved writing, saved letters (including time letters), mood entries and calendar notes include their tags, pin and archive flags. Current drafts, unsaved chat, trash, model credentials, settings and backup reminders stay out of the file.
- Shared entries are matched before possible edits. Differences in tags, pins or archive state and possible edits to a mood or day note start on **Skip for now**. You may select one version for both devices. Distinct texts can also be kept as two entries. Both mood entries then count toward the calendar.
- Deletions stay local. A matching entry still in local Trash is skipped. After permanent removal or expiry, deselect an unwanted cloud entry during review to keep it from returning. To retire a cloud copy, disconnect devices and manage the file and any retained versions with the provider.
- Each side must fit 2,000 items and 1,800,000 serialized UTF-8 bytes. Select fewer entries if either limit would be exceeded. A sync file is a current snapshot. Keep dated backups separately. You can open a downloaded sync file with **Verify backup** using its sync passphrase.
- If a version changes, reconnect and review again. An interrupted write might already have reached the provider. The two devices and the server do not share a transaction. If cloud verification succeeds but local storage fails, reopen the collection and sync again.

## Service requirements

Mac and Android use native HTTPS requests. Windows and iOS use the web view and also need CORS permission for their origin, GET and PUT, the Authorization, Cache-Control, Content-Type and conditional request headers, and access to the ETag response header. Use a trusted server and restricted credentials. Do not disable platform protections.

| Operation | Client behavior |
| --- | --- |
| Address | Append the fixed filename `Liudeng-Sync.liudeng` to an existing HTTPS directory. No listing, folder creation, redirects or DELETE requests. |
| Authentication | HTTP Basic with a UTF-8 account and app password over HTTPS. The sync passphrase stays on-device. |
| Read | GET returns 200 with the encrypted `liudeng-1` envelope. Only 404 is treated as absent. An existing file must decrypt and validate before an update. |
| Check | With an unchanged local revision, a GET with `If-None-Match` can return 304. Full reads are still required before writes and to verify them. |
| Create | PUT with `If-None-Match: *` and `application/octet-stream` after confirmation. |
| Update | Re-read the file and verify both versions. PUT with `If-Match` and the previous strong ETag. Missing or weak ETags allow receiving only. A precondition failure stops the sync. |
| Verify | Read back and compare the encrypted bytes before applying incoming changes locally. A changed or unverifiable result requires another review. |

The server must implement conditional writes correctly. These protections depend on server behavior. [HTTP preconditions](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1)

## WebDAV 云同步

从 1.2.2 起，留灯直接连接用户选择的网盘，不提供中转服务器，也不要求注册留灯账号。坚果云预设提供文件夹地址，测试使用模拟网盘和虚构数据。

### 在两台设备之间同步

1. 先把两台设备各自的收藏备份一份。第一台设备打开「设置 → 数据与备份 → 云同步」，解锁或启用本机收藏夹。
2. 选「坚果云」，使用在账户安全选项中生成的应用密码。要用其他服务或指定已有子目录，选「其他 WebDAV」，填入有读写权限的 HTTPS 文件夹地址。[坚果云应用密码说明](https://help.jianguoyun.com/?p=2064)
3. 点「连接并读取」，核对文件路径。首次使用时设置至少 10 个字符的同步口令，建议与网盘应用密码和本机收藏口令分开。请妥善保管，遗失后无法找回。
4. 点「预览同步」。展开「逐条选择」能单独勾选要接收或上传的新增记录。核对不同版本，确认后才写入。
5. 第二台设备选同一文件夹，输入同一同步口令。两边本机收藏口令可以不同。默认手动同步，第二台设备有新增时，在第一台再同步一次。

Mac 可勾选「将输入的口令存入本机钥匙串」。验证或创建成功后可保存一个与同步文件匹配的口令，调用时需要系统验证。再次保存会替换旧口令。网盘应用密码是单独的凭据。移除钥匙串口令后，已开启的自动同步仍会运行。

勾选「本次解锁期间记住连接」后，文件夹地址、登录凭据和不可导出的加密密钥暂存在本次会话内存。点「断开连接」、锁定收藏或退出应用都会清除连接。如需撤销应用密码，请在网盘账户里操作。

### 可选的自动同步

**每台设备默认关闭。** 在「设置 → 数据与备份」点「自动同步」，阅读本机加密保存说明后点「继续设置」。解锁收藏夹，连接网盘，输入同步口令。已有临时连接时只需再输入同步口令。核对首次传输的内容，点「同步并开启」或「开启自动同步」。如果两边还没有记录，可点「创建空文件并开启」，以后再保存第一条。取消预览会保持关闭。需要自动同步的设备分别设置。

- 留灯在前台且收藏夹已解锁时，解锁后会检查一次，连续保存约 4 秒后合并同步，平时每 2 分钟检查一次。回到前台或重新联网也可能触发检查。本机没有改动时会先核对文件版本，网盘支持时能省去重复下载。
- 只自动收发新增记录，新导入的内容也可能上传。未勾选的旧记录、创建时间有歧义的记录和不同版本会留在「云同步」里核对。不会自动覆盖、传播删除或重建消失的同步文件。之前见过、现在仅一端保留的记录也需手动核对。
- 锁定收藏、遮挡或离开应用时暂停，重新解锁收藏夹后恢复。临时网络错误会间隔 30 秒、2 分钟、5 分钟重试。登录失败、密钥或文件异常、容量不足或无法核实写入时，可看开关下方的提示。自动同步需要强 ETag，缺少时仍可手动接收。
- 留灯用本机收藏密钥单独加密保存网盘地址、账号、应用密码、封装后的同步密钥、盐值和用于比对的创建时间。能解锁这台设备收藏夹的人也能使用该连接。连接信息和口令不进入云端文件或收藏备份。
- 本机最多保留 4,000 个不同的创建时间，用来识别需要核对的旧记录。优先保留两端当前记录，其余位置保留较新的时间。很早以前移除的记录在恢复后可能被当作新增。如果希望逐条核对，恢复旧备份前请先关闭自动同步。
- 关闭开关或点「断开连接」会清除这台设备保存的连接，保留两端数据。已发出的请求可能完成。若提示清除失败，请在退出前重试。需要让其他设备的同一应用密码失效时，请到网盘撤销。

### 核对记录

- 同步收藏、已收藏的信（含时光信）、心情和日历补记，包括标签、置顶和归档。未收藏的对话、两类草稿、回收站、模型密钥、偏好与备份提醒都留在本机。
- 相同记录先去重。标签、置顶或归档不同，以及可能是同一次心情或补记的不同版本，默认「先跳过」。可以明确选择用一边替换另一边。正文不同还可以两边都保留两份，心情统计会分别计数。
- 删除只在本机生效。本机回收站有对应记录时会跳过接收。彻底移除或到期后，云端旧记录可能再次出现在新增列表，取消勾选即可。需要删除云端副本时，先断开各设备，再到网盘管理该文件和历史版本。
- 两端都需符合 2,000 条和序列化后 1,800,000 字节的容量限制，超出时可以少选几条。请另存有日期的独立备份。下载同步文件后，也能用「验证备份」和同步口令核对。
- 如有版本变化，请重新连接再核对。取消或超时后，已发出的写入仍可能生效。若云端已写入、本机保存失败，重新解锁收藏再同步一次。

### 服务端要求

Mac 和安卓使用原生 HTTPS 接口。Windows 和 iOS 还要求服务端允许当前来源跨域访问，支持 GET、PUT 及所需请求头，并允许读取 ETag。

留灯只在指定文件夹中访问 `Liudeng-Sync.liudeng`，用 HTTPS Basic 认证，不列目录、不建目录、不跟随跳转、不发送删除请求。GET 成功后读取 `liudeng-1` 加密文件，只有 404 才按不存在处理。首次创建使用 `If-None-Match: *`，更新使用 `If-Match` 和上次读取的强 ETag。版本变化会停止写入。没有强 ETag 时仅允许手动接收。自动检查时若本机没有变化，会用 `If-None-Match` 核对文件版本，收到 304 时跳过重复下载。写入后回读密文核对，再保存本机新增或选定的变更。

并发保护依赖服务端正确处理条件写入。[HTTP 条件请求规范](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1)
