import AppKit
import Foundation
import ServiceManagement
import CoreGraphics
import CryptoKit

struct MenuCommand: Codable {
    let id: String
    let action: String
    let at: Double
}
struct Bridge: Codable {
    let heartbeat: Double
    let hideLauncher: Bool
    let command: MenuCommand?
}

final class JijiMenu: NSObject, NSApplicationDelegate, NSMenuDelegate {
    private var item: NSStatusItem!
    private var timer: Timer?
    private var command: MenuCommand?
    private var hideLauncher = true
    private var visibilityItem: NSMenuItem!
    private var loginItem: NSMenuItem!
    private var warningItem: NSMenuItem!
    private var presetStatusItem: NSMenuItem!
    private var lastError: String?
    private var updateTimer: Timer?
    private var updateStatus: NSMenuItem!
    private var updateInstall: NSMenuItem!
    private var updateAuto: NSMenuItem!
    private var updateRepoItem: NSMenuItem!
    private var updateResult: [String: Any]?
    private var checkingUpdate = false
    private var displayStatus: NSMenuItem!
    private var displayAutoItem: NSMenuItem!
    private var displaySaveItem: NSMenuItem!
    private var displayCandidate: String?
    private var candidateSince = Date.distantPast
    private var displayAuto: Bool { UserDefaults.standard.bool(forKey: "autoDisplayProfiles") }
    private var displayArchiveURL: URL { root.appendingPathComponent("Jiji-data/display-profiles.json") }

    private var currentVersion: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0.8.0" }
    private var updateRepo: String { UserDefaults.standard.string(forKey: "updateRepo") ?? "" }
    private var autoCheck: Bool { UserDefaults.standard.object(forKey: "autoCheckUpdates") as? Bool ?? true }
    private var helper: URL { Bundle.main.bundleURL.appendingPathComponent("Contents/Resources/updater.py") }

    private let root = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Übersicht", isDirectory: true)
    private var bridgeURL: URL { root.appendingPathComponent("Jiji-data/menu-bridge.json") }
    private var now: Double { Date().timeIntervalSince1970 * 1000 }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        hideLauncher = UserDefaults.standard.object(forKey: "hideLauncher") as? Bool ?? true
        item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        item.button?.image = catIcon()
        item.button?.imagePosition = .imageLeft
        item.button?.setAccessibilityLabel("Jiji Desktop")
        item.button?.toolTip = "Jiji Desktop · 위젯 관리"
        let menu = NSMenu()
        menu.delegate = self
        menu.autoenablesItems = false
        let heading = NSMenuItem(title: "Jiji Desktop · v" + currentVersion, action: nil, keyEquivalent: "")
        heading.isEnabled = false
        menu.addItem(heading)
        warningItem = NSMenuItem(title: "로컬 연결 오류", action: nil, keyEquivalent: "")
        warningItem.isEnabled = false
        warningItem.isHidden = true
        menu.addItem(warningItem)
        menu.addItem(.separator())
        add(menu, "위젯 설정 열기", #selector(settings), symbol: "slider.horizontal.3")
        add(menu, "배치 편집 시작", #selector(edit), symbol: "arrow.up.and.down.and.arrow.left.and.right")
        add(menu, "배치 편집 완료", #selector(done), symbol: "checkmark")
        menu.addItem(.separator())
        let presets = NSMenuItem(title: "작업 모드 전환", action: nil, keyEquivalent: "")
        let presetMenu = NSMenu(); presetMenu.autoenablesItems = false
        let modes = [("work", "업무"), ("focus", "집중"), ("rest", "휴식"), ("home", "집")]
        for (key, label) in modes {
            let row = add(presetMenu, label + " 모드 적용", #selector(applyPreset(_:)))
            row.representedObject = key
        }
        presetMenu.addItem(.separator())
        let saveItem = NSMenuItem(title: "현재 배치를 저장", action: nil, keyEquivalent: "")
        let saveMenu = NSMenu(); saveMenu.autoenablesItems = false
        for (key, label) in modes {
            let row = add(saveMenu, label + " 모드에 저장…", #selector(savePreset(_:)))
            row.representedObject = key
        }
        saveItem.submenu = saveMenu; presetMenu.addItem(saveItem)
        add(presetMenu, "전환 직전 배치 복원", #selector(undoPreset), symbol: "arrow.uturn.backward")
        presetMenu.addItem(.separator())
        add(presetMenu, "프리셋 파일 위치 열기", #selector(openPresetFolder), symbol: "folder")
        presets.submenu = presetMenu; menu.addItem(presets)
        presetStatusItem = NSMenuItem(title: "프리셋 상태", action: nil, keyEquivalent: "")
        presetStatusItem.isEnabled = false; presetStatusItem.isHidden = true; menu.addItem(presetStatusItem)
        menu.addItem(.separator())
        let displays = NSMenuItem(title: "모니터 자동 전환", action: nil, keyEquivalent: "")
        let displayMenu = NSMenu(); displayMenu.autoenablesItems = false
        displayStatus = NSMenuItem(title: "화면 확인 중…", action: nil, keyEquivalent: "")
        displayStatus.isEnabled = false; displayMenu.addItem(displayStatus)
        displayAutoItem = add(displayMenu, "연결 환경에 따라 자동 전환", #selector(toggleDisplayAuto))
        displaySaveItem = add(displayMenu, "현재 모니터 배치 저장", #selector(saveDisplay), symbol: "square.and.arrow.down")
        add(displayMenu, "모니터 프로필 폴더 열기", #selector(openPresetFolder), symbol: "folder")
        displays.submenu = displayMenu; menu.addItem(displays)
        menu.addItem(.separator())
        visibilityItem = add(menu, "바탕화면 설정 버튼 표시", #selector(toggleLauncher))
        loginItem = add(menu, "로그인 시 메뉴바 자동 실행", #selector(toggleLogin))
        add(menu, "위젯 폴더 열기", #selector(openFolder), symbol: "folder")
        add(menu, "Übersicht 실행", #selector(openEngine), symbol: "macwindow")
        menu.addItem(.separator())
        let updates = NSMenuItem(title: "소프트웨어 업데이트", action: nil, keyEquivalent: "")
        let updateMenu = NSMenu(); updateMenu.autoenablesItems = false
        updateStatus = NSMenuItem(title: "저장소를 등록해 주세요", action: nil, keyEquivalent: "")
        updateStatus.isEnabled = false; updateMenu.addItem(updateStatus)
        add(updateMenu, "업데이트 확인", #selector(manualCheck), symbol: "arrow.clockwise")
        updateInstall = add(updateMenu, "새 버전 설치…", #selector(installUpdate), symbol: "arrow.down.circle")
        updateInstall.isEnabled = false
        updateMenu.addItem(.separator())
        updateRepoItem = add(updateMenu, "GitHub 저장소 설정…", #selector(configureRepo))
        updateAuto = add(updateMenu, "자동 업데이트 확인 (6시간)", #selector(toggleAutoCheck))
        add(updateMenu, "릴리스 페이지 열기", #selector(openReleases))
        add(updateMenu, "설치 백업 폴더 열기", #selector(openBackups))
        updates.submenu = updateMenu; menu.addItem(updates)
        menu.addItem(.separator())
        add(menu, "Jiji Menu 종료", #selector(quit), key: "q")
        item.menu = menu
        publish()
        let t = Timer(timeInterval: 4, repeats: true) { [weak self] _ in self?.publish(); self?.observeDisplays() }
        RunLoop.main.add(t, forMode: .common)
        timer = t
        let u = Timer(timeInterval: 21600, repeats: true) { [weak self] _ in
            guard let self = self, self.autoCheck, !self.updateRepo.isEmpty else { return }
            self.checkUpdate()
        }
        RunLoop.main.add(u, forMode: .common); updateTimer = u
        refreshUpdateUI()
        observeDisplays()
        if autoCheck && !updateRepo.isEmpty { checkUpdate() }
    }

    @discardableResult private func add(_ menu: NSMenu, _ title: String, _ action: Selector, symbol: String? = nil, key: String = "") -> NSMenuItem {
        let entry = NSMenuItem(title: title, action: action, keyEquivalent: key)
        entry.target = self
        if let symbol = symbol { entry.image = NSImage(systemSymbolName: symbol, accessibilityDescription: nil) }
        menu.addItem(entry)
        return entry
    }
    private func catIcon() -> NSImage {
        let image = NSImage(size: NSSize(width: 19, height: 19), flipped: false) { _ in
            let p = NSBezierPath()
            p.move(to: NSPoint(x: 2, y: 9)); p.line(to: NSPoint(x: 2.8, y: 17.4)); p.line(to: NSPoint(x: 7.3, y: 13.4))
            p.curve(to: NSPoint(x: 11.7, y: 13.4), controlPoint1: NSPoint(x: 8.6, y: 14), controlPoint2: NSPoint(x: 10.4, y: 14))
            p.line(to: NSPoint(x: 16.2, y: 17.4)); p.line(to: NSPoint(x: 17, y: 9))
            p.curve(to: NSPoint(x: 9.5, y: 2), controlPoint1: NSPoint(x: 18.4, y: 4.2), controlPoint2: NSPoint(x: 14, y: 2))
            p.curve(to: NSPoint(x: 2, y: 9), controlPoint1: NSPoint(x: 5, y: 2), controlPoint2: NSPoint(x: 0.6, y: 4.2)); p.close()
            p.appendOval(in: NSRect(x: 4.7, y: 7, width: 3.8, height: 4.6))
            p.appendOval(in: NSRect(x: 10.5, y: 7, width: 3.8, height: 4.6))
            p.windingRule = .evenOdd
            NSColor.black.setFill(); p.fill()
            NSBezierPath(ovalIn: NSRect(x: 6, y: 7.7, width: 1.1, height: 3)).fill()
            NSBezierPath(ovalIn: NSRect(x: 11.8, y: 7.7, width: 1.1, height: 3)).fill()
            return true
        }
        image.isTemplate = true
        return image
    }
    private func publish() {
        do {
            try FileManager.default.createDirectory(at: bridgeURL.deletingLastPathComponent(), withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
            let payload = Bridge(heartbeat: now, hideLauncher: hideLauncher, command: command)
            try JSONEncoder().encode(payload).write(to: bridgeURL, options: .atomic)
            lastError = nil
        } catch { lastError = error.localizedDescription }
    }
    private func send(_ action: String) {
        command = MenuCommand(id: UUID().uuidString, action: action, at: now)
        publish()
        if let error = lastError { alert("위젯에 연결하지 못했습니다.", error); return }
        let running = NSWorkspace.shared.runningApplications.contains { $0.localizedName == "Übersicht" || $0.bundleURL?.lastPathComponent == "Übersicht.app" }
        if !running { launchEngine() }
    }
    @objc private func settings() { send("settings") }
    @objc private func edit() { send("edit") }
    @objc private func done() { send("done") }
    @objc private func applyPreset(_ sender: NSMenuItem) {
        guard let key = sender.representedObject as? String else { return }
        send("preset-apply-" + key)
    }
    @objc private func savePreset(_ sender: NSMenuItem) {
        guard let key = sender.representedObject as? String else { return }
        NSApp.activate(ignoringOtherApps: true)
        let a = NSAlert(); a.messageText = sender.title
        a.informativeText = "현재 저장된 외관과 배치를 이 모드에 덮어씁니다. 일정, 할 일, 바로가기는 포함하지 않습니다."
        a.addButton(withTitle: "저장"); a.addButton(withTitle: "취소")
        if a.runModal() == .alertFirstButtonReturn { send("preset-save-" + key) }
    }
    @objc private func undoPreset() { send("preset-undo") }
    @objc private func openPresetFolder() {
        let url = root.appendingPathComponent("Jiji-data", isDirectory: true)
        NSWorkspace.shared.open(url)
    }
    @objc private func toggleLauncher() {
        hideLauncher.toggle()
        UserDefaults.standard.set(hideLauncher, forKey: "hideLauncher")
        publish()
    }
    func menuWillOpen(_ menu: NSMenu) {
        refreshDisplayUI()
        visibilityItem.state = hideLauncher ? .off : .on
        warningItem.isHidden = lastError == nil
        let statusURL = root.appendingPathComponent("Jiji-data/preset-status.json")
        if let data = try? Data(contentsOf: statusURL), let raw = try? JSONSerialization.jsonObject(with: data), let status = raw as? [String: Any], let message = status["message"] as? String {
            presetStatusItem.title = ((status["ok"] as? Bool ?? false) ? "✓ " : "⚠ ") + String(message.prefix(80))
            presetStatusItem.isHidden = false
        } else { presetStatusItem.isHidden = true }
        if #available(macOS 13.0, *) {
            let status = SMAppService.mainApp.status
            loginItem.state = status == .enabled ? .on : .off
            loginItem.title = status == .requiresApproval ? "로그인 실행 승인하기…" : "로그인 시 메뉴바 자동 실행"
        } else { loginItem.isEnabled = false }
    }
    @objc private func toggleLogin() {
        if #available(macOS 13.0, *) {
            do {
                let service = SMAppService.mainApp
                if service.status == .enabled { try service.unregister() }
                else if service.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
                else {
                    try service.register()
                    if service.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
                }
            } catch { alert("로그인 실행 설정 실패", "시스템 설정 → 일반 → 로그인 항목에서 Jiji Menu를 직접 추가할 수 있습니다.\n\(error.localizedDescription)") }
        }
    }
    private struct DisplayEnvironment {
        let key: String
        let mode: String
        let count: Int
    }
    private func environment() -> DisplayEnvironment? {
        let screens = NSScreen.screens
        guard !screens.isEmpty else { return nil }
        var parts: [String] = []
        var external = false
        for screen in screens {
            guard let number = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber else { return nil }
            let id = CGDirectDisplayID(number.uint32Value)
            let builtIn = CGDisplayIsBuiltin(id) != 0
            if !builtIn { external = true }
            // Prefer stable UUID; some virtual displays may only offer a session ID.
            let uuid = CGDisplayCreateUUIDFromDisplayID(id)?.takeRetainedValue()
            let identity = uuid.map { CFUUIDCreateString(nil, $0) as String } ?? "id-\(id)"
            let f = screen.frame
            let dimensions = [f.origin.x,f.origin.y,f.width,f.height,screen.backingScaleFactor].map { String(Int(($0 * 100).rounded())) }.joined(separator: ",")
            parts.append(identity + ":" + dimensions + ":" + (id == CGMainDisplayID() ? "main" : "secondary"))
        }
        let bytes = Data(parts.sorted().joined(separator: "|").utf8)
        let key = SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined()
        return DisplayEnvironment(key:key,mode:external ? "work" : "home",count:screens.count)
    }
    private func savedDisplayKey() -> String? {
        guard let data = try? Data(contentsOf: displayArchiveURL), let obj = try? JSONSerialization.jsonObject(with: data) as? [String:Any] else { return nil }
        return obj["active"] as? String
    }
    private func refreshDisplayUI() {
        displayAutoItem.state = displayAuto ? .on : .off
        guard let e = environment() else { displayStatus.title = "화면 확인 대기"; displaySaveItem.isEnabled = false; return }
        displaySaveItem.isEnabled = true
        let label = e.mode == "work" ? "외부 모니터" : "맥북 단독"
        displayStatus.title = label + " · \(e.count)개 화면" + (savedDisplayKey() == e.key ? " · 저장됨" : " · 미전환")
    }
    func applicationDidChangeScreenParameters(_ notification: Notification) { observeDisplays() }
    private func observeDisplays() {
        guard displayStatus != nil else { return }
        refreshDisplayUI()
        guard displayAuto, let e = environment() else { displayCandidate = nil; return }
        if displayCandidate != e.key {
            displayCandidate = e.key; candidateSince = Date()
            if let c = command, c.action.hasPrefix("display-switch-"), !c.action.hasSuffix(e.key) { command = nil; publish() }
            return
        }
        guard Date().timeIntervalSince(candidateSince) >= 4, savedDisplayKey() != e.key else { return }
        // Do not replace an outstanding manual command. An expired/deferred command can retry.
        if let c = command, now - c.at < 22000 { return }
        let running = NSWorkspace.shared.runningApplications.contains { $0.localizedName == "Übersicht" || $0.bundleURL?.lastPathComponent == "Übersicht.app" }
        guard running else { return }
        send("display-switch-" + e.mode + "-" + e.key)
    }
    @objc private func toggleDisplayAuto() {
        if displayAuto {
            UserDefaults.standard.set(false, forKey: "autoDisplayProfiles")
            if command?.action.hasPrefix("display-switch-") == true { command = nil; publish() }
        } else {
            guard let e = environment() else { alert("화면을 확인할 수 없습니다.", "모니터 연결이 안정된 뒤 다시 시도하세요."); return }
            NSApp.activate(ignoringOtherApps: true)
            let a = NSAlert(); a.messageText = "모니터 자동 전환 켜기"
            a.informativeText = "현재 저장된 배치를 이 연결 환경의 기준으로 저장합니다. 위젯 설정과 배치 편집을 먼저 완료하세요. 새 외부 모니터 환경은 업무 모드, 새 맥북 단독 환경은 집 모드로 시작합니다."
            a.addButton(withTitle: "켜기"); a.addButton(withTitle: "취소")
            guard a.runModal() == .alertFirstButtonReturn else { return }
            guard environment()?.key == e.key else { alert("화면 구성이 바뀌었습니다.", "다시 시도하세요."); return }
            UserDefaults.standard.set(true, forKey: "autoDisplayProfiles")
            displayCandidate = e.key; candidateSince = Date()
            send("display-save-" + e.mode + "-" + e.key)
        }
        refreshDisplayUI()
    }
    @objc private func saveDisplay() {
        guard let e = environment() else { return }
        send("display-save-" + e.mode + "-" + e.key)
    }
    private func refreshUpdateUI() {
        updateAuto.state = autoCheck ? .on : .off
        updateRepoItem.title = updateRepo.isEmpty ? "GitHub 저장소 설정…" : "저장소: " + updateRepo + "…"
        let available = updateResult?["status"] as? String == "available"
        updateInstall.isEnabled = available && !checkingUpdate
        let version = updateResult?["version"] as? String ?? ""
        updateInstall.title = available ? "v" + version + " 설치…" : "새 버전 설치…"
        updateStatus.title = checkingUpdate ? "업데이트 확인 중…" : String((updateResult?["message"] as? String ?? (updateRepo.isEmpty ? "저장소를 등록해 주세요" : "v" + currentVersion + " · 확인 대기")).prefix(100))
        item.button?.title = available ? "↑" : ""
        item.button?.toolTip = available ? "Jiji Desktop · 새 버전 v" + version : "Jiji Desktop · 위젯 관리"
    }
    @objc private func configureRepo() {
        NSApp.activate(ignoringOtherApps: true)
        let a = NSAlert(); a.messageText = "GitHub 업데이트 저장소"
        a.informativeText = "본인이 관리하거나 신뢰하는 공개 저장소만 등록하세요. owner/repository 형식이며, 비워 두면 업데이트를 비활성화합니다. 해당 저장소의 설치 코드는 사용자 권한으로 실행됩니다."
        let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 25))
        field.placeholderString = "owner/jiji-desktop"; field.stringValue = updateRepo
        a.accessoryView = field; a.addButton(withTitle: "저장"); a.addButton(withTitle: "취소")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let value = field.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        if !value.isEmpty && (value.range(of: "^[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}$", options: .regularExpression) == nil || value.hasSuffix("/.") || value.hasSuffix("/..")) { alert("저장소 형식 오류", "owner/repository 형식으로 입력하세요."); return }
        UserDefaults.standard.set(value, forKey: "updateRepo")
        updateResult = nil; refreshUpdateUI()
        if !value.isEmpty && !checkingUpdate { checkUpdate() }
    }
    @objc private func toggleAutoCheck() {
        UserDefaults.standard.set(!autoCheck, forKey: "autoCheckUpdates"); refreshUpdateUI()
        if autoCheck && !updateRepo.isEmpty { checkUpdate() }
    }
    @objc private func manualCheck() {
        if updateRepo.isEmpty { configureRepo() } else { checkUpdate() }
    }
    private func checkUpdate() {
        guard !checkingUpdate, !updateRepo.isEmpty else { return }
        checkingUpdate = true; updateResult = nil; refreshUpdateUI()
        let repo = updateRepo, version = currentVersion, script = helper.path
        DispatchQueue.global(qos: .utility).async { [weak self] in
            var result: [String: Any] = ["status":"error", "message":"업데이트 확인 실패"]
            do {
                let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/python3")
                p.arguments = [script, "check", repo, version]
                let out = Pipe(); p.standardOutput = out; p.standardError = FileHandle.nullDevice
                try p.run(); let data = out.fileHandleForReading.readDataToEndOfFile(); p.waitUntilExit()
                if p.terminationStatus == 0, let obj = try JSONSerialization.jsonObject(with: data) as? [String: Any] { result = obj }
                else { result["message"] = "업데이트 도구 실행 실패 · Xcode CLI 확인" }
            } catch { result["message"] = error.localizedDescription }
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.checkingUpdate = false
                if self.updateRepo == repo { self.updateResult = result; self.refreshUpdateUI() }
                else { self.updateResult = nil; self.refreshUpdateUI(); if !self.updateRepo.isEmpty { self.checkUpdate() } }
            }
        }
    }
    private func shellQuote(_ s: String) -> String { "'" + s.replacingOccurrences(of: "'", with: "'\"'\"'") + "'" }
    @objc private func installUpdate() {
        guard let job = updateResult, job["status"] as? String == "available", job["repo"] as? String == updateRepo, let version = job["version"] as? String else { return }
        NSApp.activate(ignoringOtherApps: true)
        let a = NSAlert(); a.messageText = "v" + version + " 업데이트 설치"
        a.informativeText = "출처: https://github.com/" + updateRepo + "\n파일 무결성과 호환성을 확인하고 기존 위젯 및 데이터를 백업합니다. 신뢰하는 저장소인지 확인하세요. 설치는 터미널에서 진행됩니다."
        a.addButton(withTitle: "설치"); a.addButton(withTitle: "취소")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        do {
            let folder = root.appendingPathComponent("Jiji-updates/job-" + UUID().uuidString)
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
            let script = folder.appendingPathComponent("updater.py"), json = folder.appendingPathComponent("job.json"), command = folder.appendingPathComponent("Install Update.command")
            try FileManager.default.copyItem(at: helper, to: script)
            try JSONSerialization.data(withJSONObject: job).write(to: json, options: .atomic)
            let body = "#!/bin/bash\n/usr/bin/python3 " + shellQuote(script.path) + " install " + shellQuote(json.path) + "\nrc=$?\nprintf '\\n종료 코드: %s\\n' \"$rc\"\nread -r -p 'Enter를 누르면 종료합니다.' _\nexit \"$rc\"\n"
            try body.write(to: command, atomically: true, encoding: .utf8)
            try FileManager.default.setAttributes([.posixPermissions: 0o700], ofItemAtPath: command.path)
            let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/open"); p.arguments = ["-a", "Terminal", command.path]; try p.run()
            updateResult = nil; refreshUpdateUI()
        } catch { alert("업데이트 시작 실패", error.localizedDescription) }
    }
    @objc private func openReleases() {
        guard !updateRepo.isEmpty, let url = URL(string: "https://github.com/" + updateRepo + "/releases") else { configureRepo(); return }
        NSWorkspace.shared.open(url)
    }
    @objc private func openBackups() {
        let folder = root.appendingPathComponent("Jiji-backups")
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        NSWorkspace.shared.open(folder)
    }
    private func launchEngine() {
        let task = Process()
        task.executableURL = URL(fileURLWithPath: "/usr/bin/open")
        task.arguments = ["-a", "Übersicht"]
        do { try task.run() } catch { alert("Übersicht 실행 실패", error.localizedDescription) }
    }
    @objc private func openEngine() { launchEngine() }
    @objc private func openFolder() {
        let url = root.appendingPathComponent("widgets/Jiji.widget", isDirectory: true)
        if !NSWorkspace.shared.open(url) { alert("위젯 폴더를 열 수 없습니다.", url.path) }
    }
    private func alert(_ title: String, _ details: String) {
        NSApp.activate(ignoringOtherApps: true)
        let a = NSAlert(); a.messageText = title; a.informativeText = details; a.addButton(withTitle: "확인"); a.runModal()
    }
    @objc private func quit() { NSApp.terminate(nil) }
    func applicationWillTerminate(_ notification: Notification) {
        timer?.invalidate()
        updateTimer?.invalidate()
        try? FileManager.default.removeItem(at: bridgeURL)
    }
}

let app = NSApplication.shared
let delegate = JijiMenu()
app.delegate = delegate
app.run()
