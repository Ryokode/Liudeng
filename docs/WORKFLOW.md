# Development workflow

English · [简体中文](#开发流程)

The initial stable baseline is [v1.1.0](https://github.com/Ryokode/Liudeng/releases/tag/v1.1.0) at `33493c0f96ed1ae43317c3ed3648461256d0af3e`. Keep published tags and their artifacts immutable.

| Branch | Start from | Use and end of life |
| --- | --- | --- |
| `main` | Verified release | Stable code only. Accept reviewed, explicitly approved merges. |
| `develop` | `main` | Integrate approved changes and repeat validation before proposing a release. |
| `feature/<name>` | Current `develop` | One maintainer-named feature per branch. Propose a merge into develop. |
| `fix/<issue>` | Current `develop` | One routine fix with a regression test. Target develop. |
| `hotfix/<version>` | Verified `main` | Emergency fix. After tests and approval, merge into main and separately bring the fix back to develop. |
| `test/<experiment>` | Current `develop` | Disposable experiment. Move reviewed ideas to a named feature or fix. Never release experiments. |

Create short-lived branches only when requested. Retire them after approval and integration or explicit abandonment. Keep main and develop. Use lowercase, hyphenated names. Write commits as `type(scope): short imperative summary`, for example `docs(workflow): define review checks`. Use feat, fix, test, refactor, docs or chore.

## One change at a time

1. Wait for the exact branch name. Inspect `git status -sb` and preserve unrelated work. Fetch origin, fast-forward develop with `git merge --ff-only origin/develop` on develop, then use `git switch -c feature/<name> develop`. Reuse an existing designated branch without recreating it. Verify `git branch --show-current` before edits.
2. Work only on that branch. Keep concurrent work in separate worktrees. Stage explicit paths and review the diff. Keep the [source allowlist](../scripts/source.py) current.
3. Run the checks below. Report scope, commit, results, remaining risks and rollback steps, then **stop**. A push or a passing test grants no merge or publication authority.
4. Obtain human confirmation for the exact change before merging into develop. Repeat the checks on the integrated commit, report again and obtain separate confirmation for main. Recheck after any changes. Merges and releases are separate decisions.

## Isolation and checks

- Use `python3 -B dev.py --isolated` for a quick build, reply, architecture and language check. It needs Python, Node.js 22+ and Chromium. Set LIUDENG_CHROMIUM to a trusted absolute executable path if necessary. It copies only allowlisted files from the current tree, runs with a temporary home and output directory, then removes them. Unlisted changes are excluded.
- Use synthetic entries and mocked requests. The test browser creates a disposable profile, blocks external web requests and denies downloads unless a test selects a private folder. Keep logs, uploads and artifacts in temporary directories, ignored out/ or tests/build/ inside a dedicated worktree. Never use a live Edge profile or a release folder for testing.
- There is no server database. Keep collections, drafts and backups separate from real data. For format changes, test reading older fictional backups, preserve a recoverable copy and verify migration and rollback before enabling writes.
- For platform work use the [build guide](BUILD.md). Android uses `python3 -B dev.py --android` with a dev ID and separate key. Mac uses `zsh mac/build.zsh check` with a test container. Windows checks run through the temporary browser. Use a disposable OS account for any launcher test. Release build commands, real API calls, production keys, personal data and uploads are outside the development workflow.
- Never commit keys, private records, test exports, local configuration, logs or generated packages. Never develop or push directly on main, force-push, hard-reset shared history, move a published tag or deploy from a development branch.

Before each merge check all applicable items.

- [ ] Confirm source and target branches, reviewed commit and a clean `git diff --check`. Review staged files for secrets, test data and unlisted dependencies.
- [ ] Pass `python3 -B dev.py --isolated --test` and the affected platform builds and [regressions](TESTING.md). Verify offline behavior, both languages, mock API boundaries and backup compatibility where affected.
- [ ] Report failures and missing device checks. Resolve blockers and obtain explicit approval after presenting results and a rollback plan.

## Release and recovery

After separate authorization, follow [the release checklist](RELEASE.md) from a clean, approved main commit. Use a new semantic version tag, verified packages and checksums. Publish English then Chinese release notes. Verify anonymous downloads. Keep earlier versions available.

For recovery, verify the previous tag and checksums, preserve newer data and confirm compatibility before using an earlier binary. Prepare a revert on a new fix or hotfix branch. Test, report and request approval as above. Ship any correction under a new tag. Never rewrite main to roll back.

---

# 开发流程

稳定基线为 `v1.1.0`（`33493c0`）。保留已发布标签和制品。

- `main` 只接收验证通过且获得人工确认的稳定合并。`develop` 源自 main，用于日常集成和再次验证。
- 每项新功能从最新 develop 切出维护者明确指定的 `feature/<名称>`。常规修复使用 `fix/<问题>`，高风险试验使用可废弃的 `test/<实验>`，同样源自 develop。试验分支不得发布。
- 生产紧急修复从稳定 main 切出 `hotfix/<版本号>`。经过验证和确认后合入 main，再单独确认并同步到 develop。
- 短期分支按需创建，在确认合入或明确放弃后清理。名称使用英文小写和连字符。提交采用 `类型(范围): 英文动词短句`，例如 `docs(workflow): define review checks`。

## 开发与验收

1. 先检查状态，保留无关工作，核对分支名。新功能只在指定分支开发。并行工作使用独立工作目录。逐项暂存和审阅，及时更新源码清单。
2. 运行 `python3 -B dev.py --isolated`，检查清单内源码的构建、短句、架构和语言。临时目录与浏览器资料用后清理。只用虚构数据和模拟接口。日志、上传样本、构建产物放在临时目录或独立工作目录下已忽略的 out/、tests/build/。
3. 项目无服务端数据库。安卓用开发包和独立密钥，Mac 用 check 测试容器，Windows 用临时浏览器，启动器实测使用独立系统账号。禁止读取生产密钥、调用真实接口或复用个人资料。存储变更须保留旧数据副本，用旧版虚构备份验证兼容、迁移和回滚。
4. 每次合并前核对分支、提交、差异及敏感文件，运行 `python3 -B dev.py --isolated --test`、涉及平台的构建和回归。按影响范围检查离线、中英文、模拟接口和备份兼容性。汇报变更、结果、未测项及回滚方案，**停止并等人工确认**。
5. 获准后才可合入 develop。对集成后的提交再次验证、汇报，单独确认后才可合入 main。禁止直接改动或推送 main、强推、硬重置共享历史、移动已发布标签、提交密钥、测试数据、私有配置或生成物。

## 发布与回滚

发布需另行授权。从已核准的干净 main 提交按[发布清单](RELEASE.md)创建新语义化标签，核验安装包和校验值，发布英文在前、中文在后的更新说明，复查匿名下载。回滚先保护现有数据，验证旧标签、校验值及兼容性。代码回退通过新修复分支提交反向变更，走同样的测试和确认流程，以新版本交付。
