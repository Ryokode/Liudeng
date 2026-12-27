# 留灯 · Liudeng

这是独立的离线情绪支持应用。以本目录为开发根目录，先读 README.md、CHANGELOG.md 和 docs/BUILD.md。当前基线为 1.1.0 本地测试版。

- 在 src、android、mac、win 中维护源码。out 下是生成物，从 GitHub 克隆后直接在仓库根目录工作，运行 python3 -B dev.py 构建。无需另找导出目录。
- 用虚构数据测试，保留本地收藏与备份兼容性。短句匹配可用 node tests/replies.cjs 验证。
- 发布前查阅 docs/RELEASE.md 和 docs/测试记录.md。Windows 启动器待实机验收，Mac 版待发行签名与公证。
- 不自动运行后台模型任务，不动用付费 Credits，不擅自上传项目或私人数据。
