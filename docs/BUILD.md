# Build and test

See [Client architecture](ARCHITECTURE.md) for module order and responsibilities.

From a clean clone, run `python3 -B dev.py --check` to inspect optional tools, then `python3 -B dev.py`. On Windows substitute `py -3`. Python 3.10+ is recommended. No third-party Python packages are required. Edit src/ and rebuild the page. The English catalog is src/en.json. Use fictional data.

| Target | Command | Prerequisites |
| --- | --- | --- |
| Client interface and local checks | `python3 -B dev.py` | Python |
| Browser regression suite | `python3 -B dev.py --test` | Node.js 22+ and Chromium. Set LIUDENG_CHROMIUM if needed |
| iOS unsigned preview | `python3 -B ios/build.py` | Xcode with iPhoneOS SDK, arm64 target, iOS 16+ |
| Android development | `python3 -B dev.py --android` | JDK, Android SDK Platform 35 and Build Tools 35.0.0. Set ANDROID_HOME |
| Android release | `python3 -B android/build.py` | Same SDK and original signing files for updates |
| Interactive Mac test | `zsh mac/build.zsh review` | Apple silicon Mac and Xcode Command Line Tools |
| Mac arm64 | `mac/build.zsh release && mac/dmg.zsh` | Apple silicon Mac and Xcode Command Line Tools |
| Windows launchers | `python3 -B win/build.py --exe` | Go 1.23+ |
| Source archive | `python3 -B scripts/source.py` | Python |

Build products go to out/. Android dev builds use app.liudeng.room.dev and a separate key. For updates to app.liudeng.room use the original release.p12 and release.pass under ~/.liudeng-signing or LIUDENG_KEYS. An absent signing directory triggers new key generation. Never publish those files. The public version is 1.3.0 with Android version code 9, Mac build 10 and iOS build 5.

Run `node tests/android.cjs` after building the Windows client resource and release APK, or `node tests/android.cjs --dev` for the development APK. This needs unzip. The browser suite includes appearance, scrolling and mood tests. Test Mac storage using `mac/build.zsh check`, `zsh tests/restart.zsh` and `zsh tests/exchange.zsh` after `python3 -B dev.py`.

`python3 -B dev.py --isolated --test` also builds the Android HTML for `node tests/home.cjs`. This test runs with emulated touch and a simulated host, without an SDK or signing files. For the equivalent iOS page check after `python3 -B dev.py`, run `python3 -B build.py --host ios` and `node tests/ios.cjs --page`. Omit `--page` to verify the packaged resource against the IPA as well.

To regenerate the 20 empty-state images, run `python3 -B dev.py`, `python3 -B build.py --host android` and `node tests/gallery.cjs`. The phone captures use a simulated host. Review tests/build/gallery/ before copying the PNG files to docs/images/.

Use `zsh mac/build.zsh review` for a normal interactive window with a separate sandbox. Open `out/留灯四季测试版.app`. Its settings, saved entries and drafts stay separate from the release app. The review ZIP is for local testing only. The `check` build runs automated fixtures and exits. The build script checks the signature again after extracting each Mac ZIP.

Android and Mac embed their own resources. The Windows ZIP contains Liudeng.exe and its verified local UI resource, kept at the original path for existing Edge profiles. Extract the entire folder. Start the app with Liudeng.exe. No standalone web package is produced.

### iOS preview

Prefer Xcode with the iPhoneOS SDK. The experimental `python3 -B ios/build.py --experimental-clt` path uses local compatibility headers and temporary linker interfaces. It produces an unsigned arm64 IPA without bundling SDK files. Signing and provisioning are required for installation. Build the Windows resource first with `python3 -B dev.py`, then run `node tests/ios.cjs` after packaging. A simulated bridge cannot verify device installation, WKWebView persistence, the Files picker or the native share sheet.

---

# 构建与测试

从项目根目录执行命令。留灯没有应用服务器、数据库服务、在线模型、npm 包或第三方 Go 模块。运行时无需开发工具。构建目录为 `out/`，临时测试输出在 `tests/build/`。请不要把这两个目录提交到仓库。

## iOS 未签名预览

使用完整 Xcode 和 iPhoneOS SDK 执行 `python3 -B ios/build.py`。仅有命令行工具时，实验选项 `--experimental-clt` 使用本机兼容头文件和临时链接接口交叉构建，不能代替设备 SDK 或实机验收。先执行 `python3 -B dev.py`，打包后执行 `node tests/ios.cjs`。安装前需要另行签名并配置设备。

## 从新克隆的仓库开始

在仓库根目录运行 `python3 -B dev.py --check` 查看工具路径，再运行 `python3 -B dev.py`。构建共享界面只需要 Python 3.10+。开发版 APK 可用 `python3 -B dev.py --android` 构建，工具链要求同下。输出 out/Liudeng-Android-dev.apk，独立包名 app.liudeng.room.dev，首次构建自动在用户目录的 .liudeng-dev-signing 生成开发密钥。系统会将其视为独立应用，不会读取正式版数据。不要将开发包当作更新包发布。

## Android 通用 APK

在 macOS 上准备 JDK（本轮用 25，编译目标 Java 11）、Python 3、Android SDK Platform 35、Build Tools 35.0.0 和 Platform Tools。使用 Android Studio SDK Manager 或已有的 sdkmanager 安装这些 SDK 包即可。设置 ANDROID_HOME 指向 SDK 根目录，默认路径为 ~/Library/Android/LiudengSDK。脚本直接运行 aapt2、javac、d8、zipalign 和 apksigner，无需 Gradle 或第三方库。

```sh
python3 -B android/build.py
node tests/android.cjs
```

输出 out/Liudeng-Android-v1.3.0.apk。包名 app.liudeng.room，versionCode 为 9，最低 API 29，目标 API 35。使用系统 WebView，无原生 ABI 依赖。页面测试需要 unzip、Node 和 Chromium；测试以模拟宿主加载 APK 内页面，真机仍需另测。

首次构建在 ~/.liudeng-signing 新建独立签名材料。可用 LIUDENG_KEYS 指向其他未创建的私有目录，或含原签名文件的已有目录。加密离线保管 release.p12 与 release.pass，勿上传或打入源码包。重新生成的证书不能覆盖原签名安装。升级时沿用证书并递增 versionCode。正式发布前核对证书指纹和清单。

## Windows 客户端

在根目录使用本地 Go 1.23+ 工具链生成 x64 和 ARM64 两个客户端。Windows 下可以用 `py -3` 代替 `python3`。构建过程会关闭第三方模块获取和 cgo。

```sh
python3 -B win/build.py --exe
cd win/launcher
go test ./...
```

请完整解压 ZIP 后运行 Liudeng.exe，系统需要安装 Microsoft Edge。启动器校验同一目录下的界面资源与 EXE 匹配，再打开独立应用窗口。为了延续现有用户资料，保留原界面文件名和路径。收藏在 Edge 用户资料中加密保存，移动或替换文件夹前请导出并验证备份。构建不会生成单独的网页下载包。

## macOS

目标为 Apple 芯片及 macOS 13 以上。编译需要 macOS、Apple 命令行工具、Swift、系统 WebKit 和 Python 3。对其他系统版本的兼容性仍需实际验证。

```sh
mac/build.zsh release
mac/dmg.zsh
```

第一个命令构建 Mac 应用和 ZIP，第二个命令从该 ZIP 生成只读 DMG。图标可以由 mac/Icon.swift 在临时目录从矢量绘制代码生成。脚本采用本机临时签名，不读取私有签名凭据，不会进行公证或发布。打包步骤可能需要在常规终端里执行。

## 验证共享界面

需要 Node 和已安装的 Chrome、Chromium 或 Edge。自动检测不到时，可设置 LIUDENG_CHROMIUM 指向本机浏览器的绝对路径。测试使用独立临时浏览器资料，不连接正在使用的浏览器，不使用个人收藏。以下命令均为手动执行。

```sh
python3 -B dev.py --test
node tests/replies.cjs
node tests/smoke.cjs
node tests/long.cjs --check
node tests/interaction.cjs
node tests/practice.cjs
node tests/features.cjs
python3 -B build.py --host android
node tests/home.cjs
python3 -B build.py --host ios
node tests/ios.cjs --page
node tests/options.cjs
node tests/backup.cjs
node tests/windows.cjs
node tests/rest.cjs --real
```

最后一项约需一分钟，测试环境静音。它测量页面内音频信号和增益，不录音。去掉 --real 可以快速检查手动停止。

## 在 Mac 上测试应用容器

手动试用请运行 `zsh mac/build.zsh review`，打开 `out/留灯四季测试版.app`。它有独立的应用标识和沙盒，设置、收藏和草稿与正式版分开。测试版 ZIP 仅供本地试用。构建脚本会解压 Mac ZIP 再次核验签名。

下面的 `check` 模式执行自动测试后退出。

测试包拥有独立的应用标识，不读取正式版收藏。测试的虚构记录写入私有临时目录。测试代码和互通用的样例口令不打入正式版。

```sh
mac/build.zsh check
xcrun swiftc -parse-as-library mac/ShelfFile.swift tests/FileCheck.swift -o tests/build/file-test
tests/build/file-test
tests/build/RoomCheck.app/Contents/MacOS/Liudeng 2> tests/build/window-check.png
zsh tests/restart.zsh
zsh tests/exchange.zsh
```

重启检查会启动两次同一测试应用，先写入虚构收藏，再验证重开后锁定、草稿默认不显示、输入独立口令并确认后可恢复。互通检查会用 Windows 客户端生成一份虚构备份，在 Mac 测试窗口合并，随后导回 Windows 客户端验证文字。

## 准备源码包

```sh
python3 -B scripts/source.py
```

脚本只选择列表内的文件，检查常见敏感文件特征、相对链接与本地内容，生成 `out/Liudeng-Source-v1.3.0.zip`。提交或对外发布前仍需要人工审阅。不要把个人配置、备份、临时日志或签名密钥放入项目。
