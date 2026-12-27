# Liudeng development guide

Work from this repository root. Read README.md, CHANGELOG.md and docs/BUILD.md first. Maintain the shared page in src/ and platform code in android/, mac/ and win/. Run python3 -B dev.py to build. Keep generated files under out/ or tests/build/ out of version control.

Use fictional fixtures. Keep Chinese as the first-run language, English first in repository documentation, and preserve existing collections and backup compatibility. Run node tests/replies.cjs and node tests/language.cjs after relevant changes. Before publishing, check docs/RELEASE.md and docs/TESTING.md. Never launch background model tasks, spend paid credits or upload private data. Publish only when authorized.

---

# 留灯 · Liudeng

这是独立的离线情绪支持应用。以本目录为开发根目录，先读 README.md、CHANGELOG.md 和 docs/BUILD.md。当前基线为 1.1.0 本地测试版。

- 在 src、android、mac、win 中维护源码。out 下是生成物，从 GitHub 克隆后直接在仓库根目录工作，运行 python3 -B dev.py 构建。无需另找导出目录。
- 用虚构数据测试，保留本地收藏与备份兼容性。短句匹配可用 node tests/replies.cjs 验证。
- 发布前查阅 docs/RELEASE.md 和 docs/测试记录.md。Windows 启动器待实机验收，Mac 版待发行签名与公证。
- 不自动运行后台模型任务，不动用付费 Credits，不擅自上传项目或私人数据。
