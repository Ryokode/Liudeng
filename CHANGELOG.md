# Changelog

## 1.1.0 · Client refactor

- Android version code 3 and Mac build 4 retain the public version 1.1.0.

- Organize the shared client by feature and separate navigation, chat sessions, collection storage and platform adapters.
- Add offline tests for cancelled requests, session isolation and collection updates.

## 1.1.0 · Updated build

- Switch between Simplified Chinese and English in Settings. New installations start in Chinese.
- Choose online chat for continuous replies, or preview a single message with Ask API. Both are optional. The client rejects redirects, insecure addresses and responses containing the exact credential.
- Android uses version code 2. The Mac bundle build is 3. The public version remains 1.1.0.
- Includes local reply styles, an encrypted draft, undo for saved entries, portable backups, conversation practice, three landscapes and timed breaks.

## 1.0

The original offline page included the window illustration, unsent letters, manual saves and encrypted backups.

---

# 版本变化

## 1.1.0 · 客户端重构

- 按功能拆分页面，独立管理聊天会话、收藏读写与平台适配，新增离线回归测试。
- Android 内部版本号为 3，Mac 构建号为 4，公开版本仍为 1.1.0。

## 1.1.0 · 同版本更新

- 新增独立联网聊天模式，支持会话内连续回答、停止等待和切回本地。

## 1.1.0 · 本地测试版

- 新增 Android 10+ 通用 APK。支持系统应用锁、后台遮挡、沉浸窗景、系统深色模式、软键盘适配和系统文件选择器。
- 设置可选六种本地短句风格，增加练习进展、等回复、下班和遇见小猫的简短接话。
- 可单独开启未寄信加密暂存，支持解锁预览和手动恢复。移除最近一条收藏后有 30 秒撤销时间。
- 新增默认关闭的「问 API」。仅在逐条预览并确认后请求自选 HTTPS 服务，不内置密钥。页面连接策略相应允许 HTTPS。
- 首页提供「只写」与「短句」切换。回应不合适时可以直接调整。
- 未寄信增加草稿状态和六种开口练习，支持从收藏继续写。
- 收藏夹增加标签、类型和本地日期筛选，保留原有备份格式。
- 新增晨光海边、雪夜小屋、可随时结束的小歇和声音渐停。
- 增加字号、对比度和减少动态效果选项，修正长对话滚动和输入法组合键处理。
- 提供 Apple 芯片 Mac 应用和 Windows x64、ARM64 便携启动器。Windows 启动器仍待实机验证。

## 1.0 · 初始本地版本

- 单文件网页、窗边插画、手动收藏、未寄信与加密备份。
- Mac 应用使用内置 WebKit，支持本机加密收藏与临时遮挡。
