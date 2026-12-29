#if LD_CHECK
import Foundation

// Intercept every request in the check-only session. No DNS, provider account
// or user container is needed to exercise the actual WebKit and URLSession path.
final class FixtureDAVProtocol: URLProtocol, @unchecked Sendable {
    private static let lock = NSLock()
    private static var fixture: Data?
    static func restore(_ snapshot:Data) throws {
        try ShelfEnvelope.validate(snapshot)
        lock.lock()
        defer {lock.unlock()}
        fixture=snapshot
    }
    static func snapshot() -> Data? {
        lock.lock()
        defer {lock.unlock()}
        return fixture
    }
    override class func canInit(with request:URLRequest) -> Bool { true }
    override class func canonicalRequest(for request:URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        Self.lock.lock()
        defer { Self.lock.unlock() }
        guard let url = request.url,
              url.absoluteString == "https://dav.example.invalid/room/Liudeng-Sync.liudeng",
              request.value(forHTTPHeaderField:"Authorization") == "Basic "+Data("fixture:app-password-only".utf8).base64EncodedString(),
              request.value(forHTTPHeaderField:"Cookie") == nil,
              request.value(forHTTPHeaderField:"Cache-Control") == "no-store" else {
            client?.urlProtocol(self,didFailWithError:URLError(.badURL));return
        }
        let status:Int, body:Data?
        let current = "\"fixture-version\""
        if request.httpMethod == "GET",Self.fixture != nil,request.value(forHTTPHeaderField:"If-None-Match")==current {
            body=nil;status=304
        } else if request.httpMethod == "GET" {
            body = Self.fixture
            status = body == nil ? 404 : 200
        } else if request.httpMethod == "PUT" {
            body = nil
            var data = request.httpBody ?? Data()
            if let stream = request.httpBodyStream {
                stream.open()
                defer {stream.close()}
                var buffer = [UInt8](repeating:0,count:16384)
                while true {
                    let n = stream.read(&buffer,maxLength:buffer.count)
                    if n <= 0 {break}
                    data.append(buffer,count:n)
                }
            }
            let first = Self.fixture == nil
            if (first && request.value(forHTTPHeaderField:"If-None-Match") != "*") ||
               (!first && request.value(forHTTPHeaderField:"If-Match") != current) {
                status = 412
            } else if (try? ShelfEnvelope.validate(data)) == nil {
                status = 400
            } else {
                Self.fixture = data
                status = first ? 201 : 204
            }
        } else {body=nil;status=405}
        let response = HTTPURLResponse(url:url,statusCode:status,httpVersion:"HTTP/1.1",headerFields:["ETag":current])!
        client?.urlProtocol(self,didReceive:response,cacheStoragePolicy:.notAllowed)
        if let body {client?.urlProtocol(self,didLoad:body)}
        client?.urlProtocolDidFinishLoading(self)
    }
}
#endif
