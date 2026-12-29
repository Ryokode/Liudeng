import Foundation

@main
struct ShelfCheck {
    static func expectReject(_ message:String,_ test:()throws->Void){
        do {try test();preconditionFailure(message)}catch{}
    }
    static func envelope(_ marker:UInt8)throws->String {
        let fixture = ["format":"liudeng-1",
           "salt":Data(repeating:marker,count:16).base64EncodedString(),
           "iv":Data(repeating:marker,count:12).base64EncodedString(),
           "data":Data(repeating:marker,count:22).base64EncodedString()]
        return String(decoding:try JSONSerialization.data(withJSONObject:fixture),as:UTF8.self)
    }
    static func main()throws {
        umask(0o077)
        let manager=FileManager.default
        let dir=manager.temporaryDirectory.appendingPathComponent("LDFileCheck-"+UUID().uuidString)
        defer{try? manager.removeItem(at:dir)}
        let f=ShelfFile(directory:dir)
        let a=try envelope(3),b=try envelope(4)
        expectReject("unread commit"){try f.commit(a)}
        let initial=try f.read()
        precondition(initial=="" && !manager.fileExists(atPath:f.file.path))
        let other=ShelfFile(directory:dir)
        _=try other.read()
        try f.commit(a)
        expectReject("second instance overwrite"){try other.commit(b)}
        let verified=try other.read()
        precondition(verified==a)
        expectReject("malformed input"){try f.commit("invalid")}
        expectReject("unrecognized fields"){try f.commit(#"{"unknown":1}"#)}
        expectReject("oversized"){try f.commit(String(repeating:"1",count:ShelfEnvelope.maximum+1))}
        try other.commit(b)
        expectReject("stale update"){try f.commit(a)}
        let check=try f.read()
        precondition(check==b)
        let mode=(try manager.attributesOfItem(atPath:f.file.path)[.posixPermissions] as? NSNumber)?.intValue ?? 777
        precondition(mode & 0o077 == 0)
        let profile=ShelfFile(directory:dir,autoProfile:true)
        let second=ShelfFile(directory:dir,autoProfile:true)
        let blank=try profile.read()
        precondition(blank.isEmpty && profile.file != f.file)
        let encoded=["format":"liudeng-auto-1","iv":Data(repeating:3,count:12).base64EncodedString(),
                     "data":Data(repeating:4,count:48).base64EncodedString()]
        let example=String(decoding:try JSONSerialization.data(withJSONObject:encoded),as:UTF8.self)
        expectReject("collection used as profile"){try profile.commit(a)}
        expectReject("profile used as collection"){try f.commit(example)}
        expectReject("oversized profile"){try profile.commit(String(repeating:" ",count:131072)+example)}
        expectReject("clearing collection"){try f.clearProfile()}
        try profile.commit(example)
        let loaded=try second.read()
        precondition(loaded==example)
        try profile.clearProfile()
        expectReject("stale profile update after disconnect"){try second.commit(example)}
        try profile.clearProfile()
        let untouched=try f.read()
        precondition(untouched==b && !manager.fileExists(atPath:profile.file.path))
        let broken=Data("not an archive".utf8)
        try broken.write(to:f.file,options:.atomic)
        expectReject("malformed read"){_ = try f.read()}
        expectReject("write after malformed read"){try f.commit(a)}
        let intact=try Data(contentsOf:f.file)
        precondition(intact==broken)
        print("OK no write before consent, second-instance protection, invalid input, bounds, stale update, private file, preserve damaged copy")
    }
}
