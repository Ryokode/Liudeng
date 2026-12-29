import AppKit
import CommonCrypto
import LocalAuthentication
import Security

// The page supplies neither a service name nor an account name. There is
// one local Keychain entry per purpose, isolated by the signed bundle ID.
enum PhraseSlot: String, Sendable {
    case saved, write, letter, backup, sync
    func title(_ english: Bool) -> String {
        switch self {
        case .saved: return english ? "Saved" : "收藏夹"
        case .write: return english ? "Write copy" : "输入框草稿"
        case .letter: return english ? "Letter draft" : "信件草稿"
        case .backup: return english ? "Backup" : "备份文件"
        case .sync: return english ? "Cloud sync" : "云同步"
        }
    }
}

struct PhraseRequest: Sendable {
    enum Action: String, Sendable {case unlock, remember, forget}
    let id: UUID
    let slot: PhraseSlot
    let action: Action
    let salt: Data
    let secret: Data

    init?(_ fields:[String:String]) {
        guard fields.count==5,let token=fields["id"],let id=UUID(uuidString:token),
              let name=fields["slot"],let slot=PhraseSlot(rawValue:name),
              let operation=fields["action"],let action=Action(rawValue:operation),
              let encoded=fields["salt"],encoded.utf8.count<=24,
              let salt=Data(base64Encoded:encoded),salt.count==(action == .forget ? 0:16),
              let text=fields["value"],text.utf16.count<=256,
              (action == .remember ? !text.isEmpty : text.isEmpty) else {return nil}
        self.id=id; self.slot=slot; self.action=action
        self.salt=salt; self.secret=Data(text.utf8)
    }

    func reason(english:Bool) -> String {
        let name=slot.title(english)
        switch action {
        case .unlock: return english ? "Unlock \(name) using its Liudeng passphrase." : "使用留灯的「\(name)」钥匙串口令解锁。"
        case .remember: return english ? "Save or replace the Liudeng passphrase for \(name) on this Mac." : "在此 Mac 钥匙串中保存或替换留灯的「\(name)」口令。"
        case .forget: return english ? "Remove the Liudeng passphrase for \(name) from this Mac." : "从此 Mac 的钥匙串中移除留灯的「\(name)」口令。"
        }
    }
}

// Keep blocking Security.framework operations and PBKDF2 off the UI thread.
// On unlock, only a key for this exact envelope crosses back to the page.
private actor PhraseStore {
    #if LD_CHECK
    private var fixtures=[PhraseSlot:(Data,Data)]()
    #endif
    private func unlock(_ password:Data,_ salt:Data) -> [String:String] {
        var derived=[UInt8](repeating:0,count:32)
        defer {_ = derived.withUnsafeMutableBytes { $0.initializeMemory(as:UInt8.self,repeating:0) } }
        let status=password.withUnsafeBytes { raw in
            salt.withUnsafeBytes { nonce in
                CCKeyDerivationPBKDF(CCPBKDFAlgorithm(kCCPBKDF2),raw.bindMemory(to:Int8.self).baseAddress,password.count,
                    nonce.bindMemory(to:UInt8.self).baseAddress,salt.count,
                    CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256),600000,&derived,32)
            }
        }
        guard status==kCCSuccess else {return ["status":"failed"]}
        return ["status":"key","key":Data(derived).base64EncodedString()]
    }
    func perform(_ request:PhraseRequest) -> [String:String] {
        let slot=request.slot
        guard !Task.isCancelled else {return ["status":"cancelled"]}
        #if LD_CHECK
        // The test host has no code path to a system Keychain.
        switch request.action {
        case .remember:
            fixtures[slot]=(request.salt,request.secret)
            return ["status":"saved"]
        case .forget:
            fixtures[slot]=nil
            return ["status":"removed"]
        case .unlock:
            guard let (salt,value)=fixtures[slot],salt==request.salt else {return ["status":"missing"]}
            return unlock(value,salt)
        }
        #else
        guard let bundle=Bundle.main.bundleIdentifier,
              ["local.liudeng.window","local.liudeng.review.seasons"].contains(bundle) else {return ["status":"failed"]}
        // The ad-hoc Mac build uses the default macOS file-based Keychain.
        // There is no shared access group, cloud sync flag or arbitrary query.
        let query:[String:Any]=[
            kSecClass as String:kSecClassGenericPassword,
            kSecAttrService as String:bundle+".passphrase.v1",
            kSecAttrAccount as String:slot.rawValue
        ]
        let result:OSStatus
        switch request.action {
        case .remember:
            let label=bundle=="local.liudeng.window" ? "留灯 · Liudeng" : "留灯四季测试版 · Liudeng Seasons Preview"
            let values:[String:Any]=[kSecValueData as String:request.secret,
                kSecAttrGeneric as String:request.salt,kSecAttrLabel as String:label+" · "+slot.title(false)]
            let add=SecItemAdd(query.merging(values){_,new in new} as CFDictionary,nil)
            result = add==errSecDuplicateItem ? SecItemUpdate(query as CFDictionary,values as CFDictionary) : add
            if result==errSecSuccess {return ["status":"saved"]}
        case .forget:
            result=SecItemDelete(query as CFDictionary)
            if result==errSecSuccess || result==errSecItemNotFound {return ["status":"removed"]}
        case .unlock:
            var search=query
            search[kSecMatchLimit as String]=kSecMatchLimitOne
            search[kSecReturnData as String]=true
            search[kSecReturnAttributes as String]=true
            var raw:CFTypeRef?
            result=SecItemCopyMatching(search as CFDictionary,&raw)
            if result==errSecItemNotFound {return ["status":"missing"]}
            if result==errSecSuccess {
                guard let item=raw as? [String:Any],let salt=item[kSecAttrGeneric as String] as? Data,
                      salt==request.salt,let password=item[kSecValueData as String] as? Data,
                      !password.isEmpty,password.count<=1024 else {return ["status":"missing"]}
                return unlock(password,salt)
            }
        }
        return ["status":result==errSecUserCanceled ? "cancelled":"failed"]
        #endif
    }
}

@MainActor
final class PassphraseController {
    private let store=PhraseStore()
    private var active:UUID?
    private var context:LAContext?
    private var task:Task<Void,Never>?
    var busy:Bool {active != nil}

    func cancel() {
        context?.invalidate()
        task?.cancel()
    }
    func receive(_ fields:[String:String],english:Bool,reply:@escaping (Any?,String?)->Void) {
        if fields.count==1,let id=fields["id"],let token=UUID(uuidString:id),token==active {
            cancel();reply(["status":"cancelled"],nil);return
        }
        guard !busy,let request=PhraseRequest(fields) else {reply(nil,"unavailable");return}
        #if !LD_CHECK
        guard NSApp.isActive else {reply(nil,"inactive");return}
        #endif
        active=request.id
        task=Task { @MainActor in
            defer {active=nil;context=nil;task=nil}
            #if !LD_CHECK
            // A fresh system prompt is required for each operation. No silent
            // lookup, including when Saved reopens an automatic connection.
            let auth=LAContext()
            context=auth
            guard auth.canEvaluatePolicy(.deviceOwnerAuthentication,error:nil) else {
                reply(["status":"unavailable"],nil);return
            }
            do {
                guard try await auth.evaluatePolicy(.deviceOwnerAuthentication,localizedReason:request.reason(english:english)),
                      NSApp.isActive else {reply(["status":"cancelled"],nil);return}
            } catch {reply(["status":"cancelled"],nil);return}
            #endif
            guard !Task.isCancelled else {reply(["status":"cancelled"],nil);return}
            let answer=await store.perform(request)
            reply(Task.isCancelled ? ["status":"cancelled"] : answer,nil)
        }
    }
}
