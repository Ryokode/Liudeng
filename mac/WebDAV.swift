import Foundation

// One request for one named file. Delegate callbacks and cancellation share
// the main queue so the page receives exactly one result, even on app blur.
@MainActor
final class WebDAVTransfer: NSObject, @preconcurrency URLSessionDataDelegate {
    let id: String
    let request: URLRequest
    private var session: URLSession?
    private var bytes = Data()
    private var tag = ""
    private var accepted = false
    private var reply: (([String:Any]) -> Void)?

    init?(_ fields: [String:String]) {
        guard fields.count == 5, let id = fields["id"],
              id.range(of: #"^[0-9a-f]{32}\z"#, options:.regularExpression) != nil,
              let address = fields["url"], address.utf8.count <= 2048,
              let url = URL(string:address), url.scheme == "https", url.host?.isEmpty == false,
              url.user == nil, url.password == nil, url.query == nil, url.fragment == nil,
              url.lastPathComponent == "Liudeng-Sync.liudeng",
              !url.pathComponents.contains(".."), !url.pathComponents.contains("."),
              let auth = fields["auth"], auth.utf8.count <= 4096,
              let decoded = Data(base64Encoded:auth), decoded.contains(58),
              let match = fields["match"], let box = fields["box"] else {return nil}
        self.id = id
        var request = URLRequest(url:url, cachePolicy:.reloadIgnoringLocalCacheData, timeoutInterval:20)
        request.httpShouldHandleCookies = false
        request.setValue("Basic "+auth, forHTTPHeaderField:"Authorization")
        request.setValue("no-store", forHTTPHeaderField:"Cache-Control")
        request.setValue("identity", forHTTPHeaderField:"Accept-Encoding")
        let strong = match.utf8.count <= 256 &&
            match.range(of:#"^"[\x21\x23-\x7e]+"\z"#, options:.regularExpression) != nil
        if box.isEmpty {
            guard match.isEmpty || strong else {return nil}
            if strong {request.setValue(match,forHTTPHeaderField:"If-None-Match")}
        } else {
            guard match == "*" || strong, box.utf8.count <= ShelfEnvelope.maximum else {return nil}
            let data = Data(box.utf8)
            do { try ShelfEnvelope.validate(data) } catch { return nil }
            request.httpMethod = "PUT"
            request.setValue(match, forHTTPHeaderField:match == "*" ? "If-None-Match":"If-Match")
            request.setValue("application/octet-stream", forHTTPHeaderField:"Content-Type")
            request.httpBody = data
        }
        self.request = request
        super.init()
    }

    func start(configuration: URLSessionConfiguration = .ephemeral, reply: @escaping ([String:Any]) -> Void) {
        self.reply = reply
        configuration.urlCache = nil
        configuration.httpCookieStorage = nil
        configuration.httpShouldSetCookies = false
        configuration.urlCredentialStorage = nil
        configuration.timeoutIntervalForResource = 28
        let client = URLSession(configuration:configuration, delegate:self, delegateQueue:.main)
        session = client
        client.dataTask(with:request).resume()
    }
    func cancel() { finish(0) }
    private func finish(_ status:Int, box:String = "") {
        guard let done = reply else { return }
        reply = nil
        session?.invalidateAndCancel()
        session = nil
        done(["status":status,"tag":tag,"box":box])
    }
    func urlSession(_ session:URLSession, task:URLSessionTask, willPerformHTTPRedirection response:HTTPURLResponse,
                    newRequest request:URLRequest, completionHandler:@escaping @Sendable (URLRequest?) -> Void) {
        completionHandler(nil)
    }
    func urlSession(_ session:URLSession, task:URLSessionTask, didReceive challenge:URLAuthenticationChallenge,
                    completionHandler:@escaping @Sendable (URLSession.AuthChallengeDisposition,URLCredential?) -> Void) {
        if challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust {
            completionHandler(.performDefaultHandling,nil)
        } else {
            // Basic was sent explicitly. Do not consult other credential sources.
            completionHandler(.cancelAuthenticationChallenge,nil)
            finish(401)
        }
    }
    func urlSession(_ session:URLSession, dataTask:URLSessionDataTask, didReceive response:URLResponse,
                    completionHandler:@escaping @Sendable (URLSession.ResponseDisposition) -> Void) {
        guard let http = response as? HTTPURLResponse, http.url == request.url else {
            completionHandler(.cancel);finish(0);return
        }
        guard http.statusCode == 200, request.httpMethod == "GET" else {
            completionHandler(.cancel);finish(http.statusCode);return
        }
        guard http.expectedContentLength <= Int64(ShelfEnvelope.maximum) else {
            completionHandler(.cancel);finish(413);return
        }
        if let value = http.value(forHTTPHeaderField:"ETag"), value.utf8.count <= 256 { tag = value }
        accepted = true
        completionHandler(.allow)
    }
    func urlSession(_ session:URLSession, dataTask:URLSessionDataTask, didReceive data:Data) {
        guard data.count <= ShelfEnvelope.maximum - bytes.count else { finish(413);return }
        bytes.append(data)
    }
    func urlSession(_ session:URLSession, task:URLSessionTask, didCompleteWithError error:Error?) {
        guard error == nil, accepted else { finish(0);return }
        finish(200,box:String(data:bytes,encoding:.utf8) ?? "")
    }
}
