# WebDAV sync

[简体中文](#webdav-云同步)

This feature is in the local development build. The v1.2.1 download predates it. The built-in client connects to a WebDAV folder chosen by the user. Liudeng runs no account service or relay.

## Connect two devices

1. Back up each collection separately. On the first device, open **Settings → Data & backups → Cloud sync**. Unlock Saved or create a local collection.
2. Choose **Nutstore** and use an app password from your account security settings. For another service or an existing subfolder, choose **Other WebDAV** and enter its final HTTPS folder URL. The account needs read and write access. [Nutstore app passwords](https://help.jianguoyun.com/?p=2064)
3. Choose **Connect & read**. This reads one file. Check the destination. If no file exists, create a sync passphrase of at least ten characters. Use a long passphrase different from the app password and each local collection password. Keep it somewhere safe. It cannot be recovered.
4. Select **Preview sync**. Review both directions and expand **Select entries** to exclude individual additions. Review each differing version. Only the final confirmation writes changes.
5. Repeat on the second device using the same folder and sync passphrase. Local collection passwords may differ. Run sync again on the first device to bring back new entries. Sync runs only when requested.

**Keep connected until Saved locks** keeps the folder, login credential and a non-exportable encryption key in memory for this unlock session. A new connection still requires a tap. Disconnect, lock Saved or close the app to forget the connection. Revoking an app password is a separate action in the provider account.

## How changes are handled

- Saved writing, saved letters, mood entries and calendar notes include their tags, pin and archive flags. Current drafts, unsaved chat, trash, model credentials, settings and backup reminders stay out of the file.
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
| Create | PUT with `If-None-Match: *` and `application/octet-stream` after confirmation. |
| Update | Re-read the file and verify both versions. PUT with `If-Match` and the previous strong ETag. Missing or weak ETags allow receiving only. A precondition failure stops the sync. |
| Verify | Read back and compare the encrypted bytes before applying incoming changes locally. A changed or unverifiable result requires another review. |

The server must implement conditional writes correctly. These protections depend on server behavior. [HTTP preconditions](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1)

## WebDAV 云同步

这是本地开发版提供的功能。已发布的 v1.2.1 尚未包含。留灯直接连接用户选择的网盘，不提供中转服务器，也不要求注册留灯账号。

### 在两台设备之间同步

1. 先把两台设备各自的收藏备份一份。第一台设备打开「设置 → 数据与备份 → 云同步」，解锁或启用本机收藏夹。
2. 选「坚果云」，使用在账户安全选项中生成的应用密码。要用其他服务或指定已有子目录，选「其他 WebDAV」，填入有读写权限的 HTTPS 文件夹地址。[坚果云应用密码说明](https://help.jianguoyun.com/?p=2064)
3. 点「连接并读取」，核对文件路径。首次使用时设置至少 10 个字符的同步口令，建议与网盘应用密码和本机收藏口令分开。请妥善保管，遗失后无法找回。
4. 点「预览同步」。展开「逐条选择」能单独勾选要接收或上传的新增记录。核对不同版本，确认后才写入。
5. 第二台设备选同一文件夹，输入同一同步口令。两边本机收藏口令可以不同。第二台设备有新增时，在第一台再同步一次。留灯不会自动轮询。

勾选「本次解锁期间记住连接」后，文件夹地址、登录凭据和不可导出的加密密钥暂存在本次会话内存。点「断开连接」、锁定收藏或退出应用都会清除连接。如需撤销应用密码，请在网盘账户里操作。

### 核对记录

- 同步收藏、已收藏的信、心情和日历补记，包括标签、置顶和归档。未收藏的对话、两类草稿、回收站、模型密钥、偏好与备份提醒都留在本机。
- 相同记录先去重。标签、置顶或归档不同，以及可能是同一次心情或补记的不同版本，默认「先跳过」。可以明确选择用一边替换另一边。正文不同还可以两边都保留两份，心情统计会分别计数。
- 删除只在本机生效。本机回收站有对应记录时会跳过接收。彻底移除或到期后，云端旧记录可能再次出现在新增列表，取消勾选即可。需要删除云端副本时，先断开各设备，再到网盘管理该文件和历史版本。
- 两端都需符合 2,000 条和序列化后 1,800,000 字节的容量限制，超出时可以少选几条。请另存有日期的独立备份。下载同步文件后，也能用「验证备份」和同步口令核对。
- 如有版本变化，请重新连接再核对。取消或超时后，已发出的写入仍可能生效。若云端已写入、本机保存失败，重新解锁收藏再同步一次。

### 服务端要求

Mac 和安卓使用原生 HTTPS 接口。Windows 和 iOS 还要求服务端允许当前来源跨域访问，支持 GET、PUT 及所需请求头，并允许读取 ETag。

留灯只在指定文件夹中访问 `Liudeng-Sync.liudeng`，用 HTTPS Basic 认证，不列目录、不建目录、不跟随跳转、不发送删除请求。GET 成功后读取 `liudeng-1` 加密文件，只有 404 才按不存在处理。首次创建使用 `If-None-Match: *`，更新使用 `If-Match` 和上次读取的强 ETag。版本变化会停止写入。没有强 ETag 时仅允许接收。写入后回读密文核对，再保存本机新增或选定的变更。

并发保护依赖服务端正确处理条件写入。[HTTP 条件请求规范](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1)
