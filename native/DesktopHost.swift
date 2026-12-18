import AppKit
import WebKit
import CoreGraphics

final class DesktopWindow: NSWindow {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { true }
}

// Only bundled local HTML may invoke the compatibility command bridge.
final class DesktopHost: NSObject, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
    private var window: DesktopWindow?
    private var web: WKWebView?
    private var screenID: NSNumber?
    private let queue = OperationQueue()
    private let page = Bundle.main.resourceURL!.appendingPathComponent("Web/index.html")
    private(set) var interacting = false
    private var suspended = false
    override init() { super.init(); queue.maxConcurrentOperationCount = 4; queue.qualityOfService = .utility }
    func showIfNeeded() {
        guard !suspended, window?.isVisible != true else { return }
        show()
    }
    func setSuspended(_ value: Bool) {
        guard suspended != value else { return }
        suspended = value
        if value {
            interacting = false
            window?.ignoresMouseEvents = true
            window?.resignKey()
            window?.orderOut(nil)
        } else {
            setInteraction(false)
            showIfNeeded()
        }
    }
    func show() {
        guard !suspended else { return }
        if let window = window { window.orderFrontRegardless(); return }
        guard let screen = NSScreen.main ?? NSScreen.screens.first else { return }
        screenID = number(screen)
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "jijiRun")
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = self
        view.underPageBackgroundColor = .clear
        view.setValue(false, forKey: "drawsBackground")
        let w = DesktopWindow(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false; w.isOpaque = false; w.backgroundColor = .clear; w.hasShadow = false
        w.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        w.hidesOnDeactivate = false
        w.contentView = view
        window = w; web = view
        setInteraction(false)
        w.orderFrontRegardless()
        view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }
    private func number(_ screen: NSScreen) -> NSNumber? { screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber }
    func screenChanged() {
        guard let w = window, let screen = NSScreen.screens.first(where: { number($0) == screenID }) ?? NSScreen.main ?? NSScreen.screens.first else { return }
        screenID = number(screen); w.setFrame(screen.frame, display: true)
    }
    func nextScreen() {
        guard !suspended else { return }
        let screens = NSScreen.screens; guard !screens.isEmpty else { return }
        let i = screens.firstIndex(where: { number($0) == screenID }) ?? 0
        let next = screens[(i+1)%screens.count]; screenID = number(next)
        window?.setFrame(next.frame, display: true)
    }
    func setInteraction(_ value: Bool) {
        guard !suspended else { return }
        interacting = value
        guard let w = window else { return }
        w.ignoresMouseEvents = !value
        let level = CGWindowLevelForKey(.desktopIconWindow)
        w.level = NSWindow.Level(rawValue: Int(level) + (value ? 1 : -1))
        if value { NSApp.activate(ignoringOtherApps: true); w.makeKeyAndOrderFront(nil) }
        else { w.resignKey(); w.orderFrontRegardless() }
    }
    func refresh() { if !suspended { web?.reload() } }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, url.isFileURL, url.standardizedFileURL == page.standardizedFileURL, navigationAction.targetFrame?.isMainFrame == true else { decisionHandler(.cancel); return }
        decisionHandler(.allow)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, let url = message.frameInfo.request.url, url.isFileURL, url.standardizedFileURL == page.standardizedFileURL, let command = message.body as? String, command.utf8.count <= 262144, !command.contains("\0") else { replyHandler(nil,"Untrusted command source"); return }
        queue.addOperation {
            let p = Process(); p.executableURL = URL(fileURLWithPath: "/bin/bash"); p.arguments = ["-c",command]
            let out = Pipe(); p.standardOutput = out; p.standardError = FileHandle.nullDevice
            var result: String?; var failure: String?
            do {
                try p.run()
                let timeout = DispatchWorkItem { if p.isRunning { p.terminate() } }
                DispatchQueue.global().asyncAfter(deadline: .now()+45, execute: timeout)
                let data = out.fileHandleForReading.readDataToEndOfFile(); p.waitUntilExit(); timeout.cancel()
                if p.terminationStatus == 0 { result = String(decoding: data, as: UTF8.self) }
                else { failure = "명령 실행 실패 (\(p.terminationStatus))" }
            } catch { failure = error.localizedDescription }
            DispatchQueue.main.async { replyHandler(result, failure) }
        }
    }
}
