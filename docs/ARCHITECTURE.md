# Client architecture

Liudeng adapts three ideas from Kazumi's [core registration](https://github.com/Predidit/Kazumi/blob/7f32341/lib/core_module.dart), [page modules](https://github.com/Predidit/Kazumi/blob/7f32341/lib/pages/index_module.dart) and [collection repository](https://github.com/Predidit/Kazumi/blob/7f32341/lib/repositories/collect_crud_repository.dart). The client still runs as one offline HTML document. There is no Flutter runtime or JavaScript package installation.

## Where to make changes

| Concern | Entry point | Responsibility |
| --- | --- | --- |
| Startup | src/core.js, src/main.js | Inject storage and transport, then bind collection updates and initial mode |
| Navigation | src/navigation.js | Resolve page IDs and run page entry actions |
| Interaction | src/pages/ | Chat, letters, saved items, room and settings own their controls |
| Shared UI | src/components/dialog.js | Modal controls and fields |
| Data | src/models/collection.js, src/repositories/collection.js | Validate, copy, merge and publish successful writes |
| Services | src/services/ | Backup encryption and chat sessions |
| Hosts | src/platform/ | Detect the shell and adapt storage and lifecycle events |

The build and source archive both read src/modules.json. Files share one function scope in manifest order. Register new files before their first use and keep startup in main.js. These boundaries are conventions, not a security sandbox.

## Two paths to preserve

- A saved item passes through collection.save and the selected store. Only a successful write triggers subscribers. Use collection.merge to preview an import before committing. Keep the existing storage key and encrypted format.
- The online page previews the provider and obtains consent. The chat service owns the active controller and up to six completed turns. Disconnect cancels the request and clears the session. A late response cannot populate a replacement session. Never log request options or persist credentials.

Run `python3 -B dev.py` for a rebuild and Node checks when available. Run `python3 -B dev.py --test` for browser coverage. For Android use `python3 -B dev.py --android` followed by `node tests/android.cjs --dev` to exercise the development APK page with a simulated host.

## 中文说明

客户端仍由单个离线 HTML 文件运行。页面交互按功能放在 src/pages，导航集中在 navigation.js，平台差异放在 platform。新增文件先登记到 src/modules.json，构建与源码打包共用这份清单。各文件共享作用域，目录划分不提供安全隔离。

收藏通过仓库读写，写入成功后再通知页面。联网聊天由独立服务管理请求和最近六轮对话，断开时取消请求并清空会话。测试使用虚构数据和模拟接口。
