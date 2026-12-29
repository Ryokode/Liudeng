# Release checklist

1. Review the source tree, rights, license status, security contact and the exact public scope. Keep secrets, signing files, backups and test profiles outside the repository.
2. Build from a fresh checkout. Run the [test suite](TESTING.md), including language persistence, mock API isolation, backup compatibility and upgrade checks.
3. Verify signing identity, package names, version codes and file hashes. Keep a verified rollback copy. Publish only the APK, unsigned iOS preview IPA, Mac ZIP and DMG, two Windows ZIPs, source archive and SHA256SUMS.txt. Publish binaries only as release assets.
4. Check anonymous downloads and compare SHA-256 digests. Document outstanding device tests and signing limitations. Do not advise users to bypass OS protections.
5. Check Keychain save, cancellation, retrieval and removal with synthetic passphrases on a disposable Mac account. Recheck after an update. Keep manual entry available and document any missing real-device checks.

Before upgrading or rolling back, keep an encrypted backup. Use synthetic letters to check that a previous client preserves the opening date and text. A previous client can display the text before the opening date after unlock.

Version 1.3.0 includes opt-in [WebDAV sync](SYNC.md). Before claiming support for a particular provider, check authentication, conditional writes, redirects, ETag availability and cancellation against an authorized test account with synthetic entries. Verify local-only deletion behavior and keep old backups readable.

---

# 发布前核对

当前制品适合本地验证。此清单用于决定何时可以公开，构建成功与完成发行验收是两个不同阶段。

## 准备 GitHub 仓库

- [ ] 维护者确认名称、图标、代码、文案、展示图和依赖许可。项目还没有决定开源许可证。需要允许他人复用时，请先参阅 [GitHub 的仓库许可说明](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) 并由权利人选定许可。
- [ ] 创建仓库前核对公开范围和仓库所有者。先审阅独立源码目录，勿推送整个工作盘或旧仓库历史。
- [ ] 检查 README、隐私说明、版本记录、问题模板。配置可用的私密安全反馈渠道。仅用虚构示例测试和截图。
- [ ] 提交前检查 git status 和 git diff --cached。确认没有备份、账号信息、口令、私钥、签名证书、用户目录路径、真实通信或测试缓存。
- [ ] 从干净目录重新构建，核对发布版本与提交。安装包和 SHA-256 校验清单放到对应的 Release，避免把二进制制品加入源码历史。
- [ ] 记录回退方式。保留前一版本和升级前的加密备份，用至少两台测试设备完成恢复验证。

升级和回退前先保留加密备份。用虚构时光信核对旧版读写前后的日期与正文。旧版解锁后可能提前显示正文。

## 发布前补测

- [ ] 在专用 Mac 测试账号中用虚构口令验证钥匙串保存、取消、调用、单项移除和更新后的访问。手动输入应始终可用，记录尚未完成的实机检查。

- [ ] 在各端用受控的虚构接口复核跨域预检、取消、超时、密钥处理与网络范围，验证默认离线行为。不要把真实密钥提交到仓库。
- [ ] 核验独立草稿的解锁、暂停、清除与异常退出，以及旧版收藏和备份的迁移。

| 环境 | 已有 | 待确认 |
| --- | --- | --- |
| Mac | arm64 应用、临时签名、ZIP 与 DMG | Apple Developer ID 签名、公证、放行检查、最低系统和其他设备的安装升级、卸载重装 |
| Windows | 便携 HTML、x64 和 ARM64 启动器 | 实机启动、Edge 应用窗口与资源校验、签名、受限用户运行、文件路径、更新和清理数据 |
| Android | 签名通用 APK，Android 15 ARM64 模拟器验证 | Android 10 与主流机型、不同 WebView、指纹与系统锁变更、输入法、系统文件提供商、深色对比度、后台回收、升级与恢复 |
| iOS | 未签名实验包、模拟宿主页面验证 | 正式 SDK 构建、签名安装、系统存储、文件选择与分享、键盘、后台遮挡和真实设备试用 |

### Windows 人工验证

1. 在干净的标准用户账户上，选用对应的 CPU 版本。把 ZIP 全部解压到包含中文和空格的本地路径。
2. 双击启动器，核对打开的是包内页面。单独验证缺少或混用其他版本资源时拒绝启动。系统拦截时不要关闭安全防护，记录表现。
3. 断开网络，尝试只写、短句、音量、字号、遮挡、未寄信、收藏和锁定。关闭再打开，确认未保存输入没有恢复。
4. 导出一份只含虚构示例的 .liudeng 备份。确认错误口令不改变现有内容，正确口令会先显示新增数量。
5. 在同一路径升级和在新位置重装各测试一次。确认原收藏可读取，或可用备份恢复。最后验证移除便携文件夹不影响其他程序。

### Mac 人工验证

在一台未参与构建的测试机上核对安装来源提示、挂载、拷贝、第一次启动、关闭确认、文件选择面板、长文本换行与键盘焦点、切换应用遮挡、收藏恢复和旧版升级。确认没有常驻登录项。公开分发前另行安排[苹果公证流程](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution)。

### 数据与隐私

使用合成数据测试中断写入、读写权限改变、损坏备份、超量内容与标签迁移。对外征集试用反馈前明确收集目的和退出方法。不默认收集明文对话。开发版云同步默认关闭。宣称兼容具体服务前，需用获准的测试账号与虚构数据检查应用密码、端侧加密、ETag、并发写入、取消、冲突和删除不传播的行为。
