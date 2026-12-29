import Foundation

// Only validated sealed collections cross this boundary. No API takes arbitrary
// filesystem paths from the web page. The main app only uses its own container.
enum ShelfFailure: Error {
    case malformed, tooLarge, conflict, unavailable
}
struct ShelfEnvelope {
    static let maximum = 2_700_000
    static func validate(_ data: Data) throws {
        guard data.count <= maximum else { throw ShelfFailure.tooLarge }
        guard let obj = try? JSONSerialization.jsonObject(with: data) as? [String:String],
              obj.count == 4, obj["format"] == "liudeng-1",
              let rawSalt = obj["salt"], let salt = Data(base64Encoded: rawSalt), salt.count == 16,
              let rawIV = obj["iv"], let iv = Data(base64Encoded: rawIV), iv.count == 12,
              let payload = obj["data"], let bytes = Data(base64Encoded: payload),
              (18...1_800_016).contains(bytes.count) else { throw ShelfFailure.malformed }
    }
}
final class ShelfFile {
    let file: URL
    private let isProfile: Bool
    private var known = false
    private var revision: Data?
    init(directory: URL, autoProfile: Bool = false) {
        isProfile = autoProfile
        file = directory.appendingPathComponent(autoProfile ? "auto-sync.ldprofile" : "collection.liudeng")
    }
    private func validate(_ data: Data) throws {
        if !isProfile {return try ShelfEnvelope.validate(data)}
        guard data.count <= 131072,
              let obj = try? JSONSerialization.jsonObject(with:data) as? [String:String],
              obj.count == 3, obj["format"] == "liudeng-auto-1",
              let iv = obj["iv"], Data(base64Encoded:iv)?.count == 12,
              let text = obj["data"], let payload = Data(base64Encoded:text), payload.count >= 18
              else {throw ShelfFailure.malformed}
    }
    private func existing() throws -> Data? {
        let manager = FileManager.default
        guard manager.fileExists(atPath:file.path) else {return nil}
        let values = try file.resourceValues(forKeys: [.fileSizeKey,.isRegularFileKey,.isSymbolicLinkKey])
        guard values.isRegularFile == true, values.isSymbolicLink != true,
              let count = values.fileSize, count <= ShelfEnvelope.maximum else {throw ShelfFailure.unavailable}
        let data = try Data(contentsOf:file)
        try validate(data)
        return data
    }
    func read() throws -> String {
        known = false
        let value = try existing()
        revision = value
        known = true
        if let value {
            guard let text = String(data:value, encoding:.utf8) else {throw ShelfFailure.malformed}
            return text
        }
        return ""
    }
    func unchanged() throws -> Bool {
        guard known else {return false}
        return try existing() == revision
    }
    func commit(_ payload: String) throws {
        guard known else {throw ShelfFailure.conflict}
        let value = Data(payload.utf8)
        try validate(value)
        let parent = file.deletingLastPathComponent()
        try FileManager.default.createDirectory(at:parent,withIntermediateDirectories:true,
                                                 attributes:[.posixPermissions:0o700])
        var coordinationError:NSError?
        var result: Result<Void,Error> = .failure(ShelfFailure.unavailable)
        NSFileCoordinator().coordinate(writingItemAt:file,options:[],error:&coordinationError){ destination in
            result = Result {
                guard destination.standardizedFileURL == self.file.standardizedFileURL,
                      try self.existing() == self.revision else {throw ShelfFailure.conflict}
                try value.write(to:destination,options:.atomic)
                self.revision=value
            }
        }
        if let coordinationError {throw coordinationError}
        try result.get()
    }
    func clearProfile() throws {
        guard isProfile else {throw ShelfFailure.unavailable}
        let manager = FileManager.default
        if manager.fileExists(atPath:file.path) {
            var error: NSError?
            var result: Result<Void,Error> = .failure(ShelfFailure.unavailable)
            NSFileCoordinator().coordinate(writingItemAt:file,options:.forDeleting,error:&error){ destination in
                result = Result {
                    let values = try destination.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey])
                    guard destination.standardizedFileURL == self.file.standardizedFileURL,
                          values.isRegularFile == true, values.isSymbolicLink != true else {throw ShelfFailure.unavailable}
                    try manager.removeItem(at:destination)
                }
            }
            if let error {throw error}
            try result.get()
        }
        revision = nil
        known = true
    }
}
