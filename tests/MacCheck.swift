import AppKit
import WebKit
#if LD_CHECK
extension RoomController {
    func finishTest(_ summary:String,code:Int32){
        // Test builds only create their own UUID-named temporary container.
        if !(code==0 && ProcessInfo.processInfo.environment["LD_RESTART_MODE"]=="write"),
           let tmp=ephemeral,
           tmp.deletingLastPathComponent().standardizedFileURL.path==FileManager.default.temporaryDirectory.standardizedFileURL.path,
           tmp.lastPathComponent.hasPrefix("LDCheck-") {try? FileManager.default.removeItem(at:tmp)}
        print(summary)
        fflush(stdout)
        exit(code)
    }
    func runTest(){
        Task { @MainActor in
            do{
                if let stage=ProcessInfo.processInfo.environment["LD_RESTART_MODE"]{
                    let peer=ephemeral.appendingPathComponent("fictional-server.liudeng")
                    if stage=="read" {try FixtureDAVProtocol.restore(Data(contentsOf:peer))}
                    let originalCloud=FixtureDAVProtocol.snapshot()
                    let passed=try await web.callAsyncJavaScript(#"""
                    const $=q=>document.querySelector(q),tap=q=>$(q).click(),ok=()=>tap('#modalActions .primary');
                    const wait=async fn=>{for(let n=0;n<180;n++){if(fn())return;await new Promise(r=>setTimeout(r,24))}throw Error('Timed out: '+fn.toString())};
                    const phrase='冷启动示例 ☕ 今天有一点小事值得记下来。';
                    const enter=()=>document.querySelectorAll('[type=password]').forEach(f=>f.value='虚构的重启验证口令-TEST-01');
                    if(stage==='write'){
                      $('#message').value=phrase;$('#message').oninput();tap('#say');
                      tap('.entry.user button');await wait(()=>document.querySelectorAll('[type=password]').length===2);
                      enter();ok();await wait(()=>$('#dialogTitle').textContent.includes('加入加密收藏'));ok();
                      await wait(()=>$('.entry.user button').disabled);
                      tap('[data-page=write]');
                      $('#letter').value='FutureLetterFixture';$('#letter').oninput();
                      tap('#sealLetter');tap('.sealPresets button:last-child');tap('#confirmSeal');
                      await wait(()=>!$('#modal').open&&!$('#letter').value);
                      $('#letter').value='临时草稿不随收藏恢复';$('#letter').oninput();
                      tap('[data-page=write]');tap('#draft');await wait(()=>!!$('[type=password]'));
                      enter();ok();await wait(()=>$('#draft').textContent==='已加密暂存');
                      $('#letter').value='即时退出前的虚构改动';$('#letter').oninput();
                      if(ldWindow.quitState()!=='busy')throw Error('Pending draft did not delay quit');
                      await wait(()=>$('#draft').textContent==='已加密暂存');
                      $('#letter').value='失焦前的虚构改动';$('#letter').oninput();
                      ldWindow.blur();ldWindow.wake();tap('#returnRoom');
                      if(ldWindow.quitState()!=='busy')throw Error('Missing draft flush');
                      await wait(()=>$('#draft').textContent==='已加密暂存');
                      tap('#settings');tap('[data-theme=moss]');tap('[data-landscape=dusk]');
                      await wait(()=>document.documentElement.dataset.palette==='moss');
                      tap('[data-pick-season=blossom]');
                      if(!$('.seasonOptions input').checked)tap('.seasonOptions input');
                      if($('#sound').getAttribute('aria-pressed')!=='false')throw Error('Auto-started sound');
                      await webkit.messageHandlers.ldShelf.postMessage({action:'look',box:'moss|dusk|90|full|regular|0|0|0|0'});
                      tap('#settingsBody .arrangeDesk');tap('#resetLayout');
                      tap('[data-finish="2"]');tap('[data-arrange=whale]');tap('#showPiece');
                      tap('[data-move=Left]');tap('#saveLayout');
                      await wait(()=>$('#toast').textContent.includes('已保存书桌'));
                      tap('#autoSync');ok();await wait(()=>$('#davURL'));
                      tap('#content [data-value=other]');
                      $('#davURL').value='https://dav.example.invalid/room/';
                      $('#davAccount').value='fixture';$('#davPassword').value='app-password-only';ok();
                      await wait(()=>$('#davAgain'));
                      $('#davKey').value=$('#davAgain').value='fixture-sync-phrase';ok();
                      await wait(()=>$('#syncConfirm'));ok();
                      await wait(()=>$('.syncOutcome')&&$('#autoSync').checked);ok();
                      return 'write';
                    }
                    if(window.ldLayout!=='2,174,550,1,590,518,1,276,678,1,196,764,1,499,774,1,344,799,1'||
                       $('#scene [data-piece=whale]').getAttribute('transform')!=='translate(-6 0)')throw Error('Missing desk');
                    if(stage!=='read'||$('#message').value||$('#letter').value||$('#entries').textContent)throw Error('Unexpected restored draft');
                    if(window.ldSeasons!=='blossom|1'||$('#scene').dataset.ambience!=='brook')throw Error('Season not restored');
                    if(document.documentElement.dataset.palette!=='moss'||$('#scene').dataset.view!=='dusk')throw Error('Missing appearance');
                    tap('#settings');
                    tap('#settingsBody .arrangeDesk');tap('#resetLayout');tap('#saveLayout');
                    if(!$('#autoSync').checked||$('#cloudForget')||$('#autoStatus').textContent.includes('example.invalid'))throw Error('Cold start profile');
                    tap('[data-page=keeps]');
                    if($('.kept')||document.body.textContent.includes(phrase))throw Error('Not locked');
                    tap('#list .primary');await wait(()=>!!document.querySelector('[type=password]'));
                    if(document.querySelectorAll('[type=password]').length!==1)throw Error('No prior collection');
                    enter();ok();await wait(()=>Array.from(document.querySelectorAll('.kept .body')).some(b=>b.textContent===phrase));
                    if(document.querySelectorAll('.kept').length!==2)throw Error('Unexpected collection size');
                    tap('[data-page=write]');tap('#timeMailbox');
                    if(!$('.mailRow .readTime')?.disabled||document.body.textContent.includes('FutureLetterFixture'))throw Error('Lost or exposed a time letter');
                    tap('#x');
                    tap('#settings');ldWindow.wake();
                    await wait(()=>$('#autoStatus').textContent.includes('上次检查'));
                    tap('[data-page=write]');tap('#draft');await wait(()=>!!$('[type=password]'));
                    enter();ok();await wait(()=>$('#dialogTitle').textContent.includes('恢复'));ok();
                    await wait(()=>$('#draft').textContent==='已加密暂存');
                    if($('#letter').value!=='失焦前的虚构改动')throw Error('Wrong draft');
                    $('#letter').value='仅保留在信纸';$('#letter').oninput();
                    tap('#draft');ok();
                    if(ldWindow.quitState()!=='busy')throw Error('Expected a pending save');
                    ok();
                    await wait(()=>$('#toast').textContent.includes('已清除加密副本'));
                    if($('#letter').value!=='仅保留在信纸')throw Error('Clear changed the page');
                    $('#letter').value='';$('#letter').oninput();
                    tap('#draft');await wait(()=>!!$('[type=password]'));
                    enter();ok();await wait(()=>$('#draft').textContent==='已加密暂存');
                    if($('#modal').open||$('#letter').value)throw Error('Stale draft after clear');
                    tap('[data-page=calendar]');tap('#newMood');tap('#content [data-feeling="2"]');
                    $('#moodNote').value='MacMoodFixture';tap('#saveMood');await wait(()=>!!$('.moodNote'));
                    tap('#moodLock');
                    if(document.body.textContent.includes('MacMoodFixture'))throw Error('Mood not locked');
                    tap('#openCalendar');await wait(()=>!!$('[type=password]'));enter();ok();
                    await wait(()=>$('.moodNote')?.textContent==='MacMoodFixture');
                    tap('#settings');await wait(()=>$('#autoStatus').textContent.includes('上次检查'));
                    tap('#autoSync');await wait(()=>!$('#autoSync').checked);
                    await webkit.messageHandlers.ldShelf.postMessage({action:'seasons',box:'north|0'});
                    await webkit.messageHandlers.ldShelf.postMessage({action:'look',box:'system|night|90|full|regular|0|0|0|0'});
                    return 'read';
                    """#,arguments:["stage":stage],in:nil,contentWorld:.page)
                    guard let actual=passed as? String,actual==stage else{throw ShelfFailure.unavailable}
                    guard let updated=FixtureDAVProtocol.snapshot(),updated != originalCloud else{throw ShelfFailure.unavailable}
                    if stage=="write" {try updated.write(to:peer,options:.atomic)}
                    finishTest("OK restart "+stage+" including encrypted auto-sync",code:0)
                    return
                }
                let input=ProcessInfo.processInfo.environment["LD_CHECK_EXCHANGE"] ?? ""
                let results=try await web.callAsyncJavaScript(#"""
                const $=x=>document.querySelector(x);
                const tap=x=>{if(!$(x)||$(x).disabled)throw Error('missing/disabled '+x+' in '+$('#dialogTitle').textContent);$(x).click()};
                const wait=ms=>new Promise(r=>setTimeout(r,ms));
                async function until(test,name){
                    for(let i=0;i<120;i++){if(test())return;await wait(25)}
                    throw Error('timeout '+name+' ('+$('#dialogTitle').textContent+' '+$('#toast').textContent+')');
                }
                const check=(ok,desc)=>{if(!ok)throw Error(desc)};
                const ok=()=>tap('#modalActions .primary');
                const type=(q,text)=>{$(q).value=text;$(q).dispatchEvent(new Event('input'))};
                check(location.protocol==='file:'&&document.documentElement.dataset.host==='mac','wrong host');
                check(crypto.subtle&&window.ldWindow&&window.webkit.messageHandlers.ldShelf,'setup');
                check(ldWindow.quitState()==='empty','clean quit state');
                check(performance.getEntriesByType('resource').length===0,'not standalone');
                const phrase='自测用字句 · 雨停了🌙';
                const password='虚构口令-'+crypto.randomUUID();
                type('#message',phrase);
                check(ldWindow.quitState()==='draft','unsent draft');
                tap('#say');check($('#entries').textContent.includes(phrase),'input');
                ldWindow.blur();
                check($('#curtain').open&&getComputedStyle($('#home')).visibility==='hidden','shield');
                ldWindow.wake();tap('#returnRoom');
                check(!$('#curtain').open&&$('.entry.user .bubble').textContent===phrase,'resume');
                tap('.entry.user button');
                await until(()=>document.querySelectorAll('#content input[type=password]').length===2,'create');
                const enter=p=>document.querySelectorAll('#content input[type=password]').forEach(el=>el.value=p);
                check(!$('#rememberKeychain').checked&&!$('#useKeychain'),'opt-in before saving');
                tap('#rememberKeychain');
                enter(password);ok();
                await until(()=>$('#dialogTitle').textContent==='加入加密收藏？','account');
                ok();await until(()=>$('.entry.user button').disabled,'save');
                tap('[data-page=keeps]');
                check($('.kept .body').textContent===phrase,'correct data');
                tap('#lockShelf');
                check(!$('.kept')&&!$('#list').textContent.includes(phrase),'locked shelf');
                tap('#list .primary');await until(()=>$('#content input[type=password]'),'unlock');
                enter(password+'x');ok();
                await until(()=>$('#content [role=alert]')?.textContent.includes('不匹配'),'bad password rejected');
                check(!$('.kept'),'plaintext must stay hidden');
                tap('#useKeychain');await until(()=>$('.kept .body')?.textContent===phrase,'native PBKDF2 to browser unlock');
                tap('#backup');enter(password);ok();
                await until(()=>!$('#modal').open&&$('#toast').textContent.includes('备份已保存'),'encrypted export');
                const encrypted=await webkit.messageHandlers.ldShelf.postMessage({action:'read',box:''});
                tap('.kept button:last-child');ok();
                await until(()=>!$('.kept'),'remove item');
                tap('#import');const transfer=new DataTransfer();
                transfer.items.add(new File([encrypted],'sample.liudeng',{type:'application/octet-stream'}));
                $('#content input[type=file]').files=transfer.files;
                enter(password);ok();
                await until(()=>$('#dialogTitle').textContent.includes('合并'),'read import');
                check(!$('.kept'),'approval is required');ok();
                await until(()=>$('.kept .body')?.textContent===phrase,'confirmed import');
                if (otherArchive) {
                   const fixturePass='本地互通样例-☕-only-test';
                   tap('#import');
                   const webdrop=new DataTransfer();
                   webdrop.items.add(new File([otherArchive],'from-web.liudeng',{type:'application/octet-stream'}));
                   $('#content input[type=file]').files=webdrop.files;
                   enter(fixturePass);ok();
                   await until(()=>$('#dialogTitle').textContent.includes('合并'),'read browser');
                   check(document.querySelectorAll('.kept').length===1,'no unconfirmed merge');
                   ok();await until(()=>document.querySelectorAll('.kept').length===2,'merge browser');
                   check($('#list').textContent.includes('互通测试 · 这是一份虚构便签。☕\n下一行保留换行和标点。'),'browser Unicode');
                   tap('#backup');enter(fixturePass);ok();
                   await until(()=>!$('#modal').open&&$('#toast').textContent.includes('备份已保存'),'re-export');
                }
                tap('#settings');
                check(!$('#autoSync').checked&&!$('#autoSync').disabled,'automatic sync must default off');
                tap('#cloudSync');tap('#content [data-value=other]');
                type('#davURL','https://dav.example.invalid/room/');type('#davAccount','fixture');
                type('#davPassword','app-password-only');tap('#davRemember');ok();
                await until(()=>$('#davAgain'),'new WebDAV file');
                tap('#rememberKeychain');enter('cloud-phrase-fixture');ok();
                await until(()=>$('#syncConfirm'),'cloud preview');
                check($('#syncSend')?.checked&&!$('#syncReceive'),'only send additions');
                ok();await until(()=>$('.syncOutcome'),'upload');
                check($('.syncOutcome').textContent.includes('已回读核实'),'cloud write confirmation');ok();
                tap('#cloudSync');await until(()=>$('.syncSummary'),'repeat sync');
                check(!$('#syncConfirm')&&$('.syncSummary').textContent.includes('暂无'),'should not write twice');
                ok();tap('#autoSync');
                check($('#autoConsent')?.textContent.includes('加密保存')&&!$('#autoSync').checked,'missing local storage notice');
                ok();await until(()=>$('#davKey'),'auto sync key');
                check(!$('#davKey').value,'no silent Keychain fill');
                tap('#useKeychain');
                await until(()=>$('#syncConfirm'),'enable without changes');
                ok();await until(()=>$('.syncOutcome'),'enable sync');ok();
                check($('#autoSync').checked,'automatic sync not enabled');
                const localProfile=await webkit.messageHandlers.ldShelf.postMessage({action:'autoRead',box:''});
                check(JSON.parse(localProfile).format==='liudeng-auto-1'&&!/example|fixture|password/.test(localProfile),'unencrypted connection');
                tap('[data-page=keeps]');tap('#lockShelf');tap('#settings');
                check($('#autoSync').checked&&!$('#cloudForget')&&!$('#autoStatus').textContent.includes('example.invalid'),'lock exposed cloud identity');
                tap('[data-page=keeps]');tap('#list .primary');await until(()=>$('#content input[type=password]'),'unlock for sync');
                enter(password);ok();await until(()=>!$('#modal').open,'unlock after auto');tap('#settings');
                check($('#cloudForget')&&$('#autoStatus').textContent.includes('dav.example.invalid'),'restore encrypted profile');
                ldWindow.wake();
                await until(()=>$('#autoStatus').textContent.includes('上次检查'),'automatic foreground check');
                tap('#cloudForget');await until(()=>!$('#autoSync').checked,'auto disconnect');
                check((await webkit.messageHandlers.ldShelf.postMessage({action:'autoRead',box:''}))==='','profile still on disk');
                check(!$('#cloudForget')&&localStorage.length===0,'browser store must be unused');
                tap('#manageKeychain');tap('[data-phrase=saved]');ok();await until(()=>!$('#modal').open,'forget saved passphrase');
                tap('[data-page=keeps]');tap('#lockShelf');tap('#list .primary');
                await until(()=>$('#useKeychain'),'keychain after removal');tap('#useKeychain');
                await until(()=>$('#phraseStatus').textContent.includes('没有匹配'),'keychain entry removed');
                check(!$('.kept')&&!$('#content input[type=password]').value,'removal must leave Saved locked');
                enter(password);ok();await until(()=>!!$('.kept'),'manual fallback after removal');
                tap('[data-page=now]');tap('#end');ok();
                check(ldWindow.quitState()==='empty','cleared state');
                tap('#noWords');tap('#content button:nth-child(3)');tap('.quickGrid button');
                check($('#handoff').disabled,'picked entries kept separate');
                tap('#end');ok();
                tap('[data-page=write]');tap('[data-letter=reach]');tap('#practice');tap('.quickGrid button');
                tap('[data-path=silent]');check($('.practiceReply').textContent.includes('没必要'),'rehearsal');
                tap('#intoLetter');check(ldWindow.quitState()==='draft','practice created draft');
                tap('#shred');ok();tap('[data-page=now]');
                check(ldWindow.quitState()==='empty','cleared second draft');
                tap('#rain');check(getComputedStyle($('.rain')).opacity==='0','rain is off');tap('#rain');
                let blocked=0;
                for(const o of [{action:'look',box:phrase},{action:'note',box:''},{action:'commit',box:phrase},{action:'read',box:'file'},
                                {action:'autoWrite',box:encrypted},{action:'commit',box:localProfile},{action:'autoClear',box:phrase}]){
                    try{await webkit.messageHandlers.ldShelf.postMessage(o)}catch{blocked++}
                }
                check(blocked===7,'bridge accepted invalid input');
                let badLayout=false;
                try{await webkit.messageHandlers.ldShelf.postMessage({action:'layout',box:phrase})}catch{badLayout=true}
                check(badLayout,'unexpected desk data');
                let invalidSeason=false;
                try{await webkit.messageHandlers.ldShelf.postMessage({action:'seasons',box:'summer|1junk'})}catch{invalidSeason=true}
                check(invalidSeason,'unexpected season setting');
                let invalidPhrases=0;
                const invalid={action:'unlock',slot:'saved',id:crypto.randomUUID(),salt:btoa('1234567890123456'),value:''};
                for(const input of [{slot:'api'},{service:'other'},{value:'injected'},{salt:'invalid'},{id:'bad'},{action:'list'}]){
                   try{await webkit.messageHandlers.ldPassphrase.postMessage({...invalid,...input})}catch{invalidPhrases++}
                }
                check(invalidPhrases===6,'unexpected passphrase scope or operation');
                return 'OK file load, Unicode, local snippets, drafts, curtain, lock, wrong password, unlock, export, import, consent, practice, weather, bridge, offline WebDAV round trip, encrypted auto-sync, mock Keychain, native key derivation, disconnect';
                """#,arguments:["otherArchive":input],in:nil,contentWorld:.page)
                let live=try Data(contentsOf:shelf.file)
                let backup=try Data(contentsOf:ephemeral.appendingPathComponent("backup.liudeng"))
                try ShelfEnvelope.validate(live)
                try ShelfEnvelope.validate(backup)
                guard let cloud=FixtureDAVProtocol.snapshot(),cloud != live,cloud != backup else{
                   finishTest("FAIL sync envelope separation",code:1);return
                }
                if !input.isEmpty{
                    print("LD_EXCHANGE_DATA "+backup.base64EncodedString())
                    print("LD_SYNC_FIXTURE "+cloud.base64EncodedString())
                }
                guard live != backup,!String(decoding:live,as:UTF8.self).contains("自测用字句") else{
                   finishTest("FAIL archive separation",code:1);return
                }
                try await Task.sleep(nanoseconds:200_000_000)
                _=try await web.evaluateJavaScript("document.getElementById('toast').hidden=true")
                let config = WKSnapshotConfiguration()
                config.snapshotWidth=NSNumber(value:540)
                let shot = try await web.takeSnapshot(configuration:config)
                if let tif=shot.tiffRepresentation,let bmp=NSBitmapImageRep(data:tif),let png=bmp.representation(using:.png,properties:[:]){
                    FileHandle.standardError.write(png)
                }
                finishTest(results as? String ?? "FAIL no result",code:results == nil ? 1:0)
            }catch{
                let e=error as NSError
                let js=e.userInfo["WKJavaScriptExceptionMessage"] as? String ?? String(describing:e).prefix(600).description
                finishTest("FAIL "+js,code:2)
            }
        }
    }
}
#endif
