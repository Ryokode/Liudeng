import AppKit
import WebKit
import UniformTypeIdentifiers

@MainActor
final class RoomController: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
    var window: NSWindow!
    var web: WKWebView!
    private var page: URL!
    var shelf: ShelfFile!
    private var cloud: WebDAVTransfer?
    private let passphrases=PassphraseController()
    private lazy var noteFile = ShelfFile(directory:shelf.file.deletingLastPathComponent().appendingPathComponent("WriteCopy"))
    private lazy var draftFile = ShelfFile(directory:shelf.file.deletingLastPathComponent().appendingPathComponent("Draft"))
    private lazy var autoFile = ShelfFile(directory:shelf.file.deletingLastPathComponent(),autoProfile:true)
    // Only fixed identifiers and small numeric options cross the appearance bridge.
    private func validLook(_ value:String) -> Bool {
        let pattern = #"^(system|clock|device|sea|night|spring|amber|moss|snow|oled)\|(night|dawn|dusk|snow|summer|city|auto)\|([1-9]0|100)\|(full|gentle|off)\|(regular|large|larger)(\|[01]){4}\z"#
        return value.utf8.count < 80 && value.range(of:pattern,options:.regularExpression) != nil
    }
    private var english: Bool { UserDefaults.standard.bool(forKey:"RoomEnglish") }
    private func tr(_ zh:String,_ en:String)->String { english ? en : zh }
    private var roomTitle: String {
        #if LD_REVIEW
        return tr("留灯 · 四季测试版","Liudeng · Seasons Preview")
        #else
        return tr("留灯","Liudeng")
        #endif
    }
    private func validSeasons(_ value:String) -> Bool {
        value.utf8.count <= 9 && value.range(of:#"^(north|south|none|blossom|summer|autumn|frost)\|[01]\z"#,options:.regularExpression) != nil
    }
    private func validMix(_ value:String) -> Bool {
        value.utf8.count <= 67 && value.range(of:#"^((100|[0-9]{1,2}),){16}(100|[0-9]{1,2})\z"#,options:.regularExpression) != nil
    }
    private func validLayout(_ value:String) -> Bool {
        value.utf8.count <= 61 && value.range(of:#"^[0-2](,[0-9]{1,3},[0-9]{1,3},[01]){6}\z"#,options:.regularExpression) != nil
    }
    private func validBackupOptions(_ value:String) -> Bool {
        value.utf8.count <= 40 && value.range(of:#"^(1|5|15|30|60)\|(0|7|30)\|[0-9]{1,13}\|[0-9]{1,13}\z"#,options:.regularExpression) != nil
    }
    private var ready=false
    private var quitting=false
    private var permitQuit=false
    private var isSheet=false
    #if LD_CHECK
    var tested=false
    var ephemeral: URL!
    #endif

    func applicationDidFinishLaunching(_ notification: Notification) {
        umask(0o077)
        guard let localPage = Bundle.main.url(forResource:"Room",withExtension:"html") else{
            return fatalNotice(tr("找不到房间文件。请保留完整的留灯应用。","Room file missing. Keep the app bundle intact."))
        }
        page=localPage
        let manager=FileManager.default
        #if LD_CHECK
        ephemeral=manager.temporaryDirectory.appendingPathComponent("LDCheck-"+UUID().uuidString,isDirectory:true)
        if let token=ProcessInfo.processInfo.environment["LD_RESTART_ID"],let id=UUID(uuidString:token){
            ephemeral=manager.temporaryDirectory.appendingPathComponent("LDCheck-"+id.uuidString,isDirectory:true)
        }
        shelf=ShelfFile(directory:ephemeral)
        #else
        guard let root=manager.urls(for:.applicationSupportDirectory,in:.userDomainMask).first else{
            return fatalNotice(tr("无法访问应用自己的存储目录。","Cannot open the app storage directory."))
        }
        shelf=ShelfFile(directory:root.appendingPathComponent("Liudeng",isDirectory:true))
        #endif
        let config=WKWebViewConfiguration()
        // The bridge is unavailable until didFinish. Expose only whether the
        // switch is on, leaving the encrypted profile on disk until unlock.
        let hasAutoProfile=manager.fileExists(atPath:autoFile.file.path)
        config.userContentController.addUserScript(WKUserScript(source:"window.ldHasAutoProfile="+(hasAutoProfile ? "true":"false"),injectionTime:.atDocumentStart,forMainFrameOnly:true))
        config.userContentController.addUserScript(WKUserScript(source:"window.ldEnglish="+(english ? "true":"false"),injectionTime:.atDocumentStart,forMainFrameOnly:true))
        if let seasons=UserDefaults.standard.string(forKey:"RoomSeasons1"), validSeasons(seasons){
            config.userContentController.addUserScript(WKUserScript(source:"window.ldSeasons='\(seasons)'",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        if let mix=UserDefaults.standard.string(forKey:"Mix1"), validMix(mix){
            config.userContentController.addUserScript(WKUserScript(source:"window.ldMix='\(mix)'",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        if let layout=UserDefaults.standard.string(forKey:"RoomLayout1"), validLayout(layout){
            config.userContentController.addUserScript(WKUserScript(source:"window.ldLayout='\(layout)'",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        if let options=UserDefaults.standard.string(forKey:"BackupOptions1"), validBackupOptions(options){
            config.userContentController.addUserScript(WKUserScript(source:"window.ldBackupOptions='\(options)'",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        if let look=UserDefaults.standard.string(forKey:"RoomLook1"), validLook(look){
            config.userContentController.addUserScript(WKUserScript(source:"window.ldLook='\(look)'",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        config.websiteDataStore=WKWebsiteDataStore.nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically=false
        config.mediaTypesRequiringUserActionForPlayback = .all
        config.userContentController.addScriptMessageHandler(self,contentWorld:.page,name:"ldShelf")
        config.userContentController.addScriptMessageHandler(self,contentWorld:.page,name:"ldSync")
        config.userContentController.addScriptMessageHandler(self,contentWorld:.page,name:"ldPassphrase")
        let usable=NSScreen.main?.visibleFrame.size ?? NSSize(width:1300,height:920)
        let w=min(1320,max(820,usable.width-90)), h=min(850,max(550,usable.height-85))
        let rect=NSRect(x:0,y:0,width:w,height:h)
        window=NSWindow(contentRect:rect,styleMask:[.titled,.resizable,.closable,.miniaturizable],backing:.buffered,defer:false)
        window.title=roomTitle
        window.isRestorable=false
        window.isReleasedWhenClosed=false
        window.delegate=self
        window.contentMinSize=NSSize(width:760,height:530)
        window.backgroundColor=NSColor(srgbRed:0.10,green:0.17,blue:0.31,alpha:1)
        window.tabbingMode = .disallowed
        window.center()
        web=WKWebView(frame:rect,configuration:config)
        web.navigationDelegate=self
        web.uiDelegate=self
        web.allowsBackForwardNavigationGestures=false
        web.allowsMagnification=true
        web.autoresizingMask=[.width,.height]
        window.contentView=web
        installMenu()
        #if LD_CHECK
        window.setContentSize(NSSize(width:1140,height:760))
        window.setFrameOrigin(NSPoint(x:-6000,y:-6000))
        window.orderBack(nil)
        DispatchQueue.main.asyncAfter(deadline:.now()+35){ [weak self] in
            self?.finishTest("FAIL Timeout", code:3)
        }
        #else
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        #endif
        installLocalRules()
    }
    private func installLocalRules(){
        let deny = #"[{"trigger":{"url-filter":"^http://"},"action":{"type":"block"}},{"trigger":{"url-filter":"^wss?://"},"action":{"type":"block"}}]"#
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier:"https-only-v2",encodedContentRuleList:deny){ [weak self] rules,error in
            guard let self else{return}
            guard let rules,error==nil else {self.fatalNotice(tr("无法启用离线访问限制。","Cannot apply network restrictions."));return}
            self.web.configuration.userContentController.add(rules)
            self.loadRoom()
        }
    }
    private func loadRoom(){
        ready=false
        web.loadFileURL(page,allowingReadAccessTo:page)
    }
    private func isOurPage(_ url: URL?) -> Bool {
        guard let url, url.isFileURL else {return false}
        return url.standardizedFileURL.path==page.standardizedFileURL.path
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // Never follow page links, dropped documents, popups or remote navigation.
        let firstLoad = !ready && navigationAction.navigationType == .other
        let permitted = firstLoad && navigationAction.targetFrame?.isMainFrame == true && isOurPage(navigationAction.request.url)
        decisionHandler(permitted ? .allow:.cancel)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard isOurPage(webView.url) else {return}
        ready=true
        #if LD_CHECK
        if !tested {tested=true;runTest()}
        #else
        webView.evaluateJavaScript("Boolean(window.ldWindow && window.crypto && window.crypto.subtle)"){ [weak self] value,error in
            if value as? Bool != true || error != nil {
                guard let self else {return}
                self.fatalNotice(tr("留灯未能准备好本机页面或加密功能。为避免误存，已停止打开。","The local page or encryption is unavailable. Nothing was written."))
            }
        }
        #endif
    }
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){
        if (error as NSError).code != NSURLErrorCancelled {fatalNotice(tr("无法打开内置页面。","Cannot open the bundled page."))}
    }
    func webView(_ webView:WKWebView,didFail navigation:WKNavigation!,withError error:Error){
        if (error as NSError).code != NSURLErrorCancelled {fatalNotice(tr("无法载入留灯。","Cannot load Liudeng."))}
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){
        cloud?.cancel()
        passphrases.cancel()
        fatalNotice(tr("窗口进程已停止。已收藏的内容仍保存在本机，未收藏的文字可能已丢失。请重新打开留灯。","The window stopped. Saved entries remain on this device. Please reopen Liudeng."))
    }
    func userContentController(_ userContentController:WKUserContentController,
        didReceive message:WKScriptMessage,replyHandler:@escaping (Any?,String?)->Void){
        guard ready, message.webView === web, message.frameInfo.isMainFrame,
              isOurPage(web.url), isOurPage(message.frameInfo.request.url),
              let obj=message.body as? [String:String] else {
            replyHandler(nil,"source refused");return
        }
        if message.name=="ldPassphrase" {
            passphrases.receive(obj,english:english,reply:replyHandler)
            return
        }
        if message.name=="ldSync" {
            if obj.count==1,let id=obj["id"] {
                if id==cloud?.id {cloud?.cancel()}
                replyHandler("cancelled",nil);return
            }
            guard cloud==nil, let transfer=WebDAVTransfer(obj) else {replyHandler(nil,"request refused");return}
            let config=URLSessionConfiguration.ephemeral
            #if LD_CHECK
            config.protocolClasses=[FixtureDAVProtocol.self]
            #else
            guard NSApp.isActive,!window.isMiniaturized else {replyHandler(nil,"inactive");return}
            #endif
            cloud=transfer
            transfer.start(configuration:config){ [weak self] result in
                self?.cloud=nil
                replyHandler(result,nil)
            }
            return
        }
        guard message.name=="ldShelf",let action=obj["action"],let box=obj["box"],
              obj.count==2, box.utf8.count<=ShelfEnvelope.maximum else {
            replyHandler(nil,"source refused");return
        }
        do {
            switch action {
            case "layout":
                guard validLayout(box) else {throw ShelfFailure.malformed}
                UserDefaults.standard.set(box,forKey:"RoomLayout1")
                replyHandler("saved",nil)
            case "seasons":
                guard validSeasons(box) else {throw ShelfFailure.malformed}
                UserDefaults.standard.set(box,forKey:"RoomSeasons1")
                replyHandler("saved",nil)
            case "mix":
                guard validMix(box) else {throw ShelfFailure.malformed}
                UserDefaults.standard.set(box,forKey:"Mix1")
                replyHandler("saved",nil)
            case "backupOptions":
                guard validBackupOptions(box) else {throw ShelfFailure.malformed}
                UserDefaults.standard.set(box,forKey:"BackupOptions1")
                replyHandler("saved",nil)
            case "look":
                guard validLook(box) else {throw ShelfFailure.malformed}
                UserDefaults.standard.set(box,forKey:"RoomLook1")
                replyHandler("saved",nil)
            case "language":
                guard box=="en" || box=="zh" else {throw ShelfFailure.malformed}
                UserDefaults.standard.set(box=="en",forKey:"RoomEnglish")
                installMenu()
                window.title=roomTitle
                replyHandler("saved",nil)
            case "noteRead":
                replyHandler(try noteFile.read(),nil)
            case "noteWrite":
                try noteFile.commit(box)
                replyHandler("saved",nil)
            case "draftRead":
                replyHandler(try draftFile.read(),nil)
            case "draftWrite":
                try draftFile.commit(box)
                replyHandler("saved",nil)
            case "autoRead":
                guard box.isEmpty else {throw ShelfFailure.malformed}
                replyHandler(try autoFile.read(),nil)
            case "autoCurrent":
                guard box.isEmpty else {throw ShelfFailure.malformed}
                replyHandler(try shelf.unchanged() && autoFile.unchanged() ? "current":"changed",nil)
            case "autoWrite":
                guard try shelf.unchanged() else {replyHandler("changed",nil);return}
                do {
                    try autoFile.commit(box)
                    replyHandler("saved",nil)
                } catch ShelfFailure.conflict {
                    replyHandler("changed",nil)
                }
            case "autoClear":
                guard box.isEmpty else {throw ShelfFailure.malformed}
                try autoFile.clearProfile()
                replyHandler("saved",nil)
            case "read":
                guard box.isEmpty else {throw ShelfFailure.malformed}
                replyHandler(try shelf.read(),nil)
            case "current":
                guard box.isEmpty else {throw ShelfFailure.malformed}
                replyHandler(try shelf.unchanged() ? "current":"changed",nil)
            case "commit":
                do {
                    try shelf.commit(box)
                    replyHandler("saved",nil)
                } catch ShelfFailure.conflict {
                    replyHandler("changed",nil)
                }
            case "export":
                let bytes=Data(box.utf8)
                try ShelfEnvelope.validate(bytes)
                saveBackup(bytes,reply:replyHandler)
            default: replyHandler(nil,"action unavailable")
            }
        } catch {replyHandler(nil,"local operation failed")}
    }
    private func saveBackup(_ bytes:Data,reply:@escaping (Any?,String?)->Void){
        #if LD_CHECK
        do{
            try bytes.write(to:ephemeral.appendingPathComponent("backup.liudeng"),options:.atomic)
            reply("saved",nil)
        }catch{reply(nil,"fixture failure")}
        #else
        guard !isSheet,window.attachedSheet==nil else {reply("cancel",nil);return}
        isSheet=true
        let panel=NSSavePanel()
        panel.title=tr("导出加密收藏","Export encrypted collection")
        panel.prompt=tr("保存备份","Save backup")
        let stamp=DateFormatter()
        stamp.dateFormat="yyyy-MM-dd"
        panel.nameFieldStringValue=tr("留灯-","Liudeng-")+stamp.string(from:Date())+".liudeng"
        panel.isExtensionHidden=false
        if let type=UTType(filenameExtension:"liudeng"){panel.allowedContentTypes=[type]}
        panel.beginSheetModal(for:window){ [weak self] result in
            self?.isSheet=false
            guard result == .OK, let url=panel.url else {reply("cancel",nil);return}
            guard url.isFileURL,url.standardizedFileURL != self?.noteFile.file.standardizedFileURL,url.standardizedFileURL != self?.draftFile.file.standardizedFileURL,url.standardizedFileURL != self?.autoFile.file.standardizedFileURL,url.standardizedFileURL != self?.shelf.file.standardizedFileURL else{
                reply(nil,"invalid destination");return
            }
            do{try bytes.write(to:url,options:.atomic);reply("saved",nil)}
            catch{reply(nil,"write failed")}
        }
        #endif
    }
    func webView(_ webView:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,
                 completionHandler:@escaping ([URL]?)->Void){
        #if LD_CHECK
        completionHandler(nil)
        #else
        guard ready,!isSheet,frame.isMainFrame,isOurPage(frame.request.url),window.attachedSheet==nil else {completionHandler(nil);return}
        isSheet=true
        let panel=NSOpenPanel()
        panel.title=tr("选择留灯加密备份","Choose an encrypted backup")
        panel.prompt=tr("选择备份","Choose backup")
        panel.canChooseDirectories=false
        panel.canChooseFiles=true
        panel.allowsMultipleSelection=false
        if let type=UTType(filenameExtension:"liudeng"){panel.allowedContentTypes=[type]}
        panel.beginSheetModal(for:window){ [weak self] result in
            self?.isSheet=false
            guard result == .OK,let chosen=panel.url,chosen.isFileURL,chosen.pathExtension.lowercased()=="liudeng",
                  let info=try? chosen.resourceValues(forKeys:[.isRegularFileKey,.fileSizeKey]),
                  info.isRegularFile==true, let n=info.fileSize,n<=ShelfEnvelope.maximum else {
                completionHandler(nil);return
            }
            completionHandler([chosen])
        }
        #endif
    }
    func applicationDidResignActive(_ notification:Notification){
        #if !LD_CHECK
        cloud?.cancel()
        passphrases.cancel()
        if ready && !isSheet {web.evaluateJavaScript("window.ldWindow?.blur();void 0")}
        #endif
    }
    func applicationDidBecomeActive(_ notification:Notification){
        if ready {web.evaluateJavaScript("window.ldWindow?.wake();void 0")}
    }
    func windowWillMiniaturize(_ notification:Notification){
        cloud?.cancel()
        passphrases.cancel()
        if ready {web.evaluateJavaScript("window.ldWindow?.blur();void 0")}
    }
    func windowDidDeminiaturize(_ notification:Notification){
        if ready {web.evaluateJavaScript("window.ldWindow?.wake();void 0")}
    }
    @objc func shield(){passphrases.cancel();web.evaluateJavaScript("window.ldWindow?.curtain();void 0")}
    func windowShouldClose(_ sender:NSWindow)->Bool {
        if permitQuit{return true}
        NSApp.terminate(nil);return false
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply{
        if permitQuit || !ready{return .terminateNow}
        if isSheet || quitting || window.attachedSheet != nil{return .terminateCancel}
        quitting=true
        web.evaluateJavaScript("window.ldWindow.quitState()"){ [weak self] answer,error in
            guard let self else {sender.reply(toApplicationShouldTerminate:false);return}
            if let status=answer as? String,status=="empty",error==nil{self.replyToClose(true);return}
            let busy=(answer as? String)=="busy"
            let box=NSAlert()
            box.messageText=busy ? tr("正在保存","Saving"):tr("退出前，要再看一眼吗？","Before you leave")
            box.informativeText=busy ? tr("这次保存结束后再退出。","Wait for the current save to finish."):tr("退出后，当前对话和未加密暂存的改动会消失。已确认的收藏会保留。","Unsaved changes and the current conversation will be lost. Saved entries stay.")
            box.addButton(withTitle:tr("回到留灯","Back to Liudeng"))
            if !busy{box.addButton(withTitle:tr("清空并退出","Clear and quit"))}
            box.beginSheetModal(for:self.window){ [weak self] choice in
                self?.replyToClose(!busy && choice == .alertSecondButtonReturn)
            }
        }
        return .terminateLater
    }
    private func replyToClose(_ yes:Bool){
        permitQuit=yes;quitting=false
        NSApp.reply(toApplicationShouldTerminate:yes)
    }
    private func fatalNotice(_ line:String){
        #if LD_CHECK
        finishTest("FAIL "+line,code:2)
        #else
        let alert=NSAlert();alert.messageText=tr("留灯","Liudeng");alert.informativeText=line
        alert.addButton(withTitle:tr("退出","Quit"));alert.runModal()
        permitQuit=true;NSApp.terminate(nil)
        #endif
    }
    private func installMenu(){
        let bar=NSMenu()
        func addMenu(_ title:String)->NSMenu{
            let item=NSMenuItem(),menu=NSMenu(title:title)
            bar.addItem(item);item.submenu=menu;return menu
        }
        let app=addMenu(roomTitle)
        app.addItem(withTitle:tr("关于留灯","About Liudeng"),action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        app.addItem(.separator())
        let cover=app.addItem(withTitle:tr("遮住文字","Cover text"),action:#selector(shield),keyEquivalent:".")
        cover.target=self
        app.addItem(withTitle:tr("隐藏留灯","Hide Liudeng"),action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(.separator())
        app.addItem(withTitle:tr("退出留灯","Quit Liudeng"),action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit=addMenu(tr("编辑","Edit"))
        for (title,sel,shortcut) in [(tr("撤销","Undo"),"undo:","z"),(tr("重做","Redo"),"redo:","Z"),(tr("剪切","Cut"),"cut:","x"),(tr("复制","Copy"),"copy:","c"),(tr("粘贴","Paste"),"paste:","v"),(tr("全选","Select All"),"selectAll:","a")] {
            edit.addItem(withTitle:title,action:NSSelectorFromString(sel),keyEquivalent:shortcut)
        }
        let win=addMenu(tr("窗口","Window"))
        win.addItem(withTitle:tr("最小化","Minimize"),action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        win.addItem(withTitle:tr("关闭并退出","Close and quit"),action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        NSApp.mainMenu=bar
    }
}
