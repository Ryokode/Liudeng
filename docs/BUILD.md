# Build and test

See [Client architecture](ARCHITECTURE.md) for module order and responsibilities.

From a clean clone, run `python3 -B dev.py --check` to inspect optional tools, then `python3 -B dev.py`. On Windows substitute `py -3`. Python 3.10+ is recommended. No third-party Python packages are required. Edit src/ and rebuild the page. The English catalog is src/en.json. Use fictional data.

| Target | Command | Prerequisites |
| --- | --- | --- |
| Web and portable Windows page | `python3 -B dev.py` | Python |
| Browser regression suite | `python3 -B dev.py --test` | Node.js 22+ and Chromium. Set LIUDENG_CHROMIUM if needed |
| Android development | `python3 -B dev.py --android` | JDK, Android SDK Platform 35 and Build Tools 35.0.0. Set ANDROID_HOME |
| Android release | `python3 -B android/build.py` | Same SDK and original signing files for updates |
| Mac arm64 | `mac/build.zsh release && mac/dmg.zsh` | Apple silicon Mac and Xcode Command Line Tools |
| Windows launchers | `python3 -B win/build.py --exe` | Go 1.23+ |
| Source archive | `python3 -B scripts/source.py` | Python |

Build products go to out/. Android dev builds use app.liudeng.room.dev and a separate key. For updates to app.liudeng.room use the original release.p12 and release.pass under ~/.liudeng-signing or LIUDENG_KEYS. An absent signing directory triggers new key generation. Never publish those files. The public version is 1.1.0 with Android version code 3.

Run `node tests/android.cjs` after building the release APK. It needs unzip. On Mac, run `mac/build.zsh check`, then `zsh tests/restart.zsh` and `zsh tests/exchange.zsh` after building the Windows page. Detailed commands follow in Chinese.

---

# 构建与测试

从项目根目录执行命令。留灯没有应用服务器、数据库服务、在线模型、npm 包或第三方 Go 模块。运行时无需开发工具。构建目录为 `out/`，临时测试输出在 `tests/build/`。请不要把这两个目录提交到仓库。

## 从新克隆的仓库开始

在仓库根目录运行 `python3 -B dev.py --check` 查看工具路径，再运行 `python3 -B dev.py`。只开发网页时只需要 Python 3.10+。开发版 APK 可用 `python3 -B dev.py --android` 构建，工具链要求同下。输出 out/Liudeng-Android-dev.apk，独立包名 app.liudeng.room.dev，首次构建自动在用户目录的 .liudeng-dev-signing 生成开发密钥。系统会将其视为独立应用，不会读取正式版数据。不要将开发包当作更新包发布。

## Android 通用 APK

在 macOS 上准备 JDK（本轮用 25，编译目标 Java 11）、Python 3、Android SDK Platform 35、Build Tools 35.0.0 和 Platform Tools。使用 Android Studio SDK Manager 或已有的 sdkmanager 安装这些 SDK 包即可。设置 ANDROID_HOME 指向 SDK 根目录，默认路径为 ~/Library/Android/LiudengSDK。脚本直接运行 aapt2、javac、d8、zipalign 和 apksigner，无需 Gradle 或第三方库。

```sh
python3 -B android/build.py
node tests/android.cjs
```

输出 out/Liudeng-Android-v1.1.0.apk。包名 app.liudeng.room，versionCode 为 3，最低 API 29，目标 API 35。使用系统 WebView，无原生 ABI 依赖。页面测试需要 unzip、Node 和 Chromium；测试以模拟宿主加载 APK 内页面，真机仍需另测。

首次构建在 ~/.liudeng-signing 新建独立签名材料。可用 LIUDENG_KEYS 指向其他未创建的私有目录，或含原签名文件的已有目录。加密离线保管 release.p12 与 release.pass，勿上传或打入源码包。重新生成的证书不能覆盖原签名安装。升级时沿用证书并递增 versionCode。正式发布前核对证书指纹和清单。

## Web 和 Windows

独立 HTML 通过 Python 3 标准库生成。构建脚本把页面、样式、插画和脚本合在一起，并为内嵌脚本计算内容安全策略所需的摘要。

```sh
python3 -B build.py
python3 -B win/build.py
```

第一个命令生成普通网页版，第二个命令另外生成 Windows 便携页和无需 EXE 的 ZIP。Windows 下可以用 `py -3` 代替 `python3`。

如需 x64 和 ARM64 启动器，使用本地 Go 工具链。验证环境为 [Go 1.27.5 的官方发行包](https://go.dev/dl/)。构建会关闭第三方模块获取和 cgo。

```sh
python3 -B win/build.py --exe
cd win/launcher
go test ./...
```

生成的启动器仅打开同一目录的 Liudeng.html。ZIP 同时包含自述文件和 Go 许可文本，适合解压运行。没有写注册表的安装器或卸载服务。不要只复制 EXE。移动、替换或删除文件夹前，请先导出并验证备份。收藏由浏览器管理，删除便携目录不会主动清除浏览器数据。

## macOS

目标为 Apple 芯片及 macOS 13 以上。编译需要 macOS、Apple 命令行工具、Swift、系统 WebKit 和 Python 3。对其他系统版本的兼容性仍需实际验证。

```sh
mac/build.zsh release
mac/dmg.zsh
```

第一个命令构建 Mac 应用和 ZIP，第二个命令从该 ZIP 生成只读 DMG。图标可以由 mac/Icon.swift 在临时目录从矢量绘制代码生成。脚本采用本机临时签名，不读取私有签名凭据，不会进行公证或发布。打包步骤可能需要在常规终端里执行。

## 验证网页

需要 Node 和已安装的 Chrome、Chromium 或 Edge。自动检测不到时，可设置 LIUDENG_CHROMIUM 指向本机浏览器的绝对路径。测试使用独立临时浏览器资料，不连接正在使用的浏览器，不使用个人收藏。以下命令均为手动执行。

```sh
python3 -B win/build.py
node tests/replies.cjs
node tests/smoke.cjs
node tests/long.cjs --check
node tests/interaction.cjs
node tests/practice.cjs
node tests/features.cjs
node tests/options.cjs
node tests/backup.cjs
node tests/windows.cjs
node tests/rest.cjs --real
```

最后一项约需一分钟，测试环境静音。它测量页面内音频信号和增益，不录音。去掉 --real 可以快速检查手动停止。

## 在 Mac 上测试应用容器

测试包拥有独立的应用标识，不读取正式版收藏。测试的虚构记录写入私有临时目录。测试代码和互通用的样例口令不打入正式版。

```sh
mac/build.zsh check
xcrun swiftc -parse-as-library mac/ShelfFile.swift tests/FileCheck.swift -o tests/build/file-test
tests/build/file-test
tests/build/RoomCheck.app/Contents/MacOS/Liudeng 2> tests/build/window-check.png
zsh tests/restart.zsh
zsh tests/exchange.zsh
```

重启检查会启动两次同一测试应用，先写入虚构收藏，再验证重开后锁定、草稿默认不显示、输入独立口令并确认后可恢复。互通检查会用 Windows 便携页生成一份虚构备份，在 Mac 测试窗口合并，随后回到两种网页验证文字。

## 准备源码包

```sh
python3 -B scripts/source.py
```

脚本只选择列表内的文件，检查常见敏感文件特征、相对链接与本地内容，生成 `out/Liudeng-Source-v1.1.0.zip`。提交或对外发布前仍需要人工审阅。不要把个人配置、备份、临时日志或签名密钥放入项目。
