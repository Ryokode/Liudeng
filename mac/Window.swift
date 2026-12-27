import AppKit
import WebKit
import UniformTypeIdentifiers

@MainActor
final class RoomController: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
    var window: NSWindow!
    var web: WKWebView!
    private var page: URL!
    var shelf: ShelfFile!
    private lazy var draftFile = ShelfFile(directory:shelf.file.deletingLastPathComponent().appendingPathComponent("Draft"))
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
            return fatalNotice("找不到房间文件。请保留完整的留灯应用。")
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
            return fatalNotice("无法访问应用自己的存储目录。")
        }
        shelf=ShelfFile(directory:root.appendingPathComponent("Liudeng",isDirectory:true))
        #endif
        let config=WKWebViewConfiguration()
        config.websiteDataStore=WKWebsiteDataStore.nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically=false
        config.mediaTypesRequiringUserActionForPlayback = .all
        config.userContentController.addScriptMessageHandler(self,contentWorld:.page,name:"ldShelf")
        let usable=NSScreen.main?.visibleFrame.size ?? NSSize(width:1300,height:920)
        let w=min(1152,max(820,usable.width-90)), h=min(790,max(550,usable.height-85))
        let rect=NSRect(x:0,y:0,width:w,height:h)
        window=NSWindow(contentRect:rect,styleMask:[.titled,.resizable,.closable,.miniaturizable],backing:.buffered,defer:false)
        window.title="留灯"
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
            guard let rules,error==nil else {self.fatalNotice("无法启用离线访问限制。");return}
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
                self?.fatalNotice("留灯未能准备好本机页面或加密功能。为避免误存，已停止打开。")
            }
        }
        #endif
    }
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){
        if (error as NSError).code != NSURLErrorCancelled {fatalNotice("无法打开内置页面。")}
    }
    func webView(_ webView:WKWebView,didFail navigation:WKNavigation!,withError error:Error){
        if (error as NSError).code != NSURLErrorCancelled {fatalNotice("无法载入留灯。")}
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){
        fatalNotice("窗口进程已停止。已收藏的内容仍保存在本机，未收藏的文字可能已丢失。请重新打开留灯。")
    }
    func userContentController(_ userContentController:WKUserContentController,
        didReceive message:WKScriptMessage,replyHandler:@escaping (Any?,String?)->Void){
        guard ready, message.webView === web, message.frameInfo.isMainFrame, message.name=="ldShelf",
              isOurPage(web.url), isOurPage(message.frameInfo.request.url),
              let obj=message.body as? [String:String],let action=obj["action"],let box=obj["box"],
              obj.count==2, box.utf8.count<=ShelfEnvelope.maximum else {
            replyHandler(nil,"source refused");return
        }
        do {
            switch action {
            case "draftRead":
                replyHandler(try draftFile.read(),nil)
            case "draftWrite":
                try draftFile.commit(box)
                replyHandler("saved",nil)
            case "read":
                guard box.isEmpty else {throw ShelfFailure.malformed}
                replyHandler(try shelf.read(),nil)
            case "commit":
                try shelf.commit(box)
                replyHandler("saved",nil)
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
        panel.title="导出加密收藏"
        panel.prompt="保存备份"
        let stamp=DateFormatter()
        stamp.dateFormat="yyyy-MM-dd"
        panel.nameFieldStringValue="留灯-"+stamp.string(from:Date())+".liudeng"
        panel.isExtensionHidden=false
        if let type=UTType(filenameExtension:"liudeng"){panel.allowedContentTypes=[type]}
        panel.beginSheetModal(for:window){ [weak self] result in
            self?.isSheet=false
            guard result == .OK, let url=panel.url else {reply("cancel",nil);return}
            guard url.isFileURL,url.standardizedFileURL != self?.draftFile.file.standardizedFileURL,url.standardizedFileURL != self?.shelf.file.standardizedFileURL else{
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
        panel.title="选择留灯加密备份"
        panel.prompt="选择备份"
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
        if ready && !isSheet {web.evaluateJavaScript("window.ldWindow?.blur();void 0")}
        #endif
    }
    func applicationDidBecomeActive(_ notification:Notification){
        if ready {web.evaluateJavaScript("window.ldWindow?.wake();void 0")}
    }
    func windowWillMiniaturize(_ notification:Notification){
        if ready {web.evaluateJavaScript("window.ldWindow?.blur();void 0")}
    }
    func windowDidDeminiaturize(_ notification:Notification){
        if ready {web.evaluateJavaScript("window.ldWindow?.wake();void 0")}
    }
    @objc func shield(){web.evaluateJavaScript("window.ldWindow?.curtain();void 0")}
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
            box.messageText=busy ? "正在保存收藏":"退出前，要再看一眼吗？"
            box.informativeText=busy ? "这次保存结束后再退出。":"退出后，当前对话和未加密暂存的改动会消失。已确认的收藏会保留。"
            box.addButton(withTitle:"回到留灯")
            if !busy{box.addButton(withTitle:"清空并退出")}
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
        let alert=NSAlert();alert.messageText="留灯";alert.informativeText=line
        alert.addButton(withTitle:"退出");alert.runModal()
        permitQuit=true;NSApp.terminate(nil)
        #endif
    }
    private func installMenu(){
        let bar=NSMenu()
        func addMenu(_ title:String)->NSMenu{
            let item=NSMenuItem(),menu=NSMenu(title:title)
            bar.addItem(item);item.submenu=menu;return menu
        }
        let app=addMenu("留灯")
        app.addItem(withTitle:"关于留灯",action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        app.addItem(.separator())
        let cover=app.addItem(withTitle:"遮住文字",action:#selector(shield),keyEquivalent:".")
        cover.target=self
        app.addItem(withTitle:"隐藏留灯",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(.separator())
        app.addItem(withTitle:"退出留灯",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit=addMenu("编辑")
        for (title,sel,shortcut) in [("撤销","undo:","z"),("重做","redo:","Z"),("剪切","cut:","x"),("复制","copy:","c"),("粘贴","paste:","v"),("全选","selectAll:","a")] {
            edit.addItem(withTitle:title,action:NSSelectorFromString(sel),keyEquivalent:shortcut)
        }
        let win=addMenu("窗口")
        win.addItem(withTitle:"最小化",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        win.addItem(withTitle:"关闭并退出",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        NSApp.mainMenu=bar
    }
}
