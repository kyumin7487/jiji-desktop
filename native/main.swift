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
    private let desktop = DesktopHost()
    private var instanceLock: InstanceLock?
    private var legacyBlocked = false
    private var legacyStatus: NSMenuItem!
    private var switchLegacyItem: NSMenuItem!
    private var legacyObservers: [NSObjectProtocol] = []
    private var legacyTimer: Timer?
    private var switchingLegacy = false
    private var desktopActions: [NSMenuItem] = []
    private var interactionItem: NSMenuItem!
    private var item: NSStatusItem!
    private var timer: Timer?
    private var command: MenuCommand?
    private var publishedBridge = false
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

    private var currentVersion: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0.1" }
    private var updateRepo: String { UserDefaults.standard.string(forKey: "updateRepo") ?? "" }
    private var autoCheck: Bool { UserDefaults.standard.object(forKey: "autoCheckUpdates") as? Bool ?? true }
    private var helper: URL { Bundle.main.bundleURL.appendingPathComponent("Contents/Resources/updater.py") }

    private let root = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Jiji Desktop", isDirectory: true)
    private var bridgeURL: URL { root.appendingPathComponent("Jiji-data/menu-bridge.json") }
    private var now: Double { Date().timeIntervalSince1970 * 1000 }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        do {
            try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        } catch { alert("Jiji Desktop 초기 설정 실패", error.localizedDescription); NSApp.terminate(nil); return }
        guard let lock = InstanceLock(url: root.appendingPathComponent("native-instance.lock")) else {
            let others = NSRunningApplication.runningApplications(withBundleIdentifier: "com.jijidesktop.native")
            if !others.contains(where: { $0.processIdentifier != ProcessInfo.processInfo.processIdentifier && !$0.isTerminated }) {
                alert("Jiji Desktop 실행 실패", "중복 실행 방지 잠금을 열지 못했습니다. 실행 중인 앱을 종료한 뒤 다시 시도하세요.")
            }
            NSApp.terminate(nil); return
        }
        instanceLock = lock
        // Check older builds that do not yet participate in the lock.
        let others = NSRunningApplication.runningApplications(withBundleIdentifier: "com.jijidesktop.native")
        if others.contains(where: { other in
            guard other.processIdentifier != ProcessInfo.processInfo.processIdentifier, !other.isTerminated,
                  let url = other.bundleURL,
                  let version = Bundle(url: url)?.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
            else { return false }
            return version == "1.0.0"
        }) {
            alert("이전 Jiji Desktop이 실행 중입니다", "v1.0.0 앱을 종료하고 다시 실행하세요.")
            NSApp.terminate(nil); return
        }
        do {
            try NativeBootstrap.prepare(root: root, legacy: FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Übersicht"), resources: Bundle.main.resourceURL!, version: currentVersion)
        } catch { alert("Jiji Desktop 초기 설정 실패", error.localizedDescription); NSApp.terminate(nil); return }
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
        legacyStatus = NSMenuItem(title: "중복 실행 확인 중…", action: nil, keyEquivalent: "")
        legacyStatus.isEnabled = false
        menu.addItem(legacyStatus)
        switchLegacyItem = add(menu, "기존 위젯 종료 후 전환…", #selector(switchFromLegacy), symbol: "arrow.left.arrow.right")
        add(menu, "로그인 항목 관리…", #selector(openLoginSettings), symbol: "gearshape")
        menu.addItem(.separator())
        desktopActions.append(add(menu, "위젯 설정 열기", #selector(settings), symbol: "slider.horizontal.3"))
        desktopActions.append(add(menu, "배치 편집 시작", #selector(edit), symbol: "arrow.up.and.down.and.arrow.left.and.arrow.right"))
        desktopActions.append(add(menu, "배치 편집 완료", #selector(done), symbol: "checkmark"))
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
        presets.submenu = presetMenu; menu.addItem(presets); desktopActions.append(presets)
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
        interactionItem = add(menu, "위젯 클릭 모드", #selector(toggleInteraction), symbol: "cursorarrow")
        desktopActions.append(add(menu, "다른 모니터로 이동", #selector(nextScreen), symbol: "display"))
        desktopActions.append(add(menu, "위젯 다시 불러오기", #selector(openEngine), symbol: "arrow.clockwise"))
        desktopActions.append(interactionItem)
        desktopActions.append(displaySaveItem)
        desktopActions.append(displayAutoItem)
        menu.addItem(.separator())
        let updates = NSMenuItem(title: "소프트웨어 업데이트", action: nil, keyEquivalent: "")
        let updateMenu = NSMenu(); updateMenu.autoenablesItems = false
        updateStatus = NSMenuItem(title: "저장소를 등록해 주세요", action: nil, keyEquivalent: "")
        updateStatus.isEnabled = false; updateMenu.addItem(updateStatus)
        add(updateMenu, "업데이트 확인", #selector(manualCheck), symbol: "arrow.clockwise")
        updateInstall = add(updateMenu, "릴리스에서 다운로드…", #selector(openReleases), symbol: "arrow.down.circle")
        updateInstall.isEnabled = false
        updateMenu.addItem(.separator())
        updateRepoItem = add(updateMenu, "GitHub 저장소 설정…", #selector(configureRepo))
        updateAuto = add(updateMenu, "자동 업데이트 확인 (6시간)", #selector(toggleAutoCheck))
        add(updateMenu, "릴리스 페이지 열기", #selector(openReleases))
        add(updateMenu, "설치 백업 폴더 열기", #selector(openBackups))
        updates.submenu = updateMenu; menu.addItem(updates)
        menu.addItem(.separator())
        add(menu, "Jiji Desktop 종료", #selector(quit), key: "q")
        item.menu = menu
        startLegacyMonitor()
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

    private func legacyApps() -> [NSRunningApplication] {
        NSWorkspace.shared.runningApplications.filter { app in
            guard !app.isTerminated,
                  app.processIdentifier != ProcessInfo.processInfo.processIdentifier,
                  app.bundleIdentifier != "com.jijidesktop.native" else { return false }
            let names = [app.localizedName, app.bundleURL?.deletingPathExtension().lastPathComponent, app.executableURL?.lastPathComponent].compactMap { $0 }
            return LegacyIdentity.matches(bundleIdentifier: app.bundleIdentifier, names: names)
        }
    }
    private func startLegacyMonitor() {
        let center = NSWorkspace.shared.notificationCenter
        for name in [NSWorkspace.didLaunchApplicationNotification, NSWorkspace.didTerminateApplicationNotification, NSWorkspace.didWakeNotification] {
            legacyObservers.append(center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in self?.reconcileLegacy() })
        }
        // Fallback also handles login order and launch/termination notification races.
        let t = Timer(timeInterval: 2, repeats: true) { [weak self] _ in self?.reconcileLegacy() }
        RunLoop.main.add(t, forMode: .common)
        legacyTimer = t
        reconcileLegacy()
        if legacyBlocked {
            DispatchQueue.main.async { [weak self] in
                guard let self = self, self.legacyBlocked else { return }
                self.switchFromLegacy()
            }
        }
    }
    private func reconcileLegacy() {
        let apps = legacyApps()
        let blocked = !apps.isEmpty
        if blocked != legacyBlocked {
            legacyBlocked = blocked
            // Don't replay an old menu command when switching engines.
            command = nil
            displayCandidate = nil
            desktop.setSuspended(blocked)
            publish()
        }
        if !blocked { desktop.showIfNeeded() }
        legacyStatus.title = blocked ? "기존 위젯 실행 중 · Jiji 표시 일시 중지" : "중복 실행 없음 · 네이티브 모드"
        switchLegacyItem.isEnabled = blocked && !switchingLegacy
        for action in desktopActions { action.isEnabled = !blocked }
        if blocked { item.button?.toolTip = "Jiji Desktop · 이전 위젯과의 중복 표시 방지 중" }
        else { refreshUpdateUI() }
    }
    @objc private func switchFromLegacy() {
        reconcileLegacy()
        guard legacyBlocked, !switchingLegacy else { return }
        switchingLegacy = true
        switchLegacyItem.isEnabled = false
        defer { switchingLegacy = false; reconcileLegacy() }
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = "기존 위젯 앱이 실행 중입니다"
        alert.informativeText = "중복 표시를 방지하기 위해 새 Jiji 위젯을 잠시 숨겼습니다. Übersicht와 이전 Jiji Menu를 종료하면 자동으로 새 위젯이 표시됩니다. 다른 Übersicht 위젯도 함께 종료될 수 있지만 파일과 설정은 삭제하지 않습니다."
        alert.addButton(withTitle: "기존 앱 종료 후 전환")
        alert.addButton(withTitle: "기존 앱 유지")
        guard alert.runModal() == .alertFirstButtonReturn else { return }
        // Graceful application termination; never force-quit or delete the legacy setup.
        let apps = legacyApps()
        func isMenu(_ app: NSRunningApplication) -> Bool {
            let name = app.executableURL?.lastPathComponent ?? app.localizedName ?? ""
            return name.lowercased().replacingOccurrences(of: " ", with: "") == "jijimenu"
        }
        // Request the previous menu's termination before the rendering engine.
        for app in apps.filter({ isMenu($0) }) { _ = app.terminate() }
        for app in apps.filter({ !isMenu($0) }) { _ = app.terminate() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
            guard let self = self else { return }
            self.reconcileLegacy()
            if self.legacyBlocked {
                self.alert("기존 앱이 아직 실행 중입니다", "기존 앱 메뉴에서 종료해 주세요. 로그인 항목에서 Übersicht 및 Jiji Menu를 끄면 재실행을 방지할 수 있습니다. 새 위젯은 중복 표시하지 않습니다.")
            }
        }
    }
    @objc private func openLoginSettings() { SMAppService.openSystemSettingsLoginItems() }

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
            publishedBridge = true
            lastError = nil
        } catch { lastError = error.localizedDescription }
    }
    private func send(_ action: String) {
        reconcileLegacy()
        guard !legacyBlocked else { return }
        command = MenuCommand(id: UUID().uuidString, action: action, at: now)
        publish()
        if let error = lastError { alert("위젯에 연결하지 못했습니다.", error); return }
        desktop.show()
    }
    @objc private func settings() { desktop.setInteraction(true); send("settings") }
    @objc private func edit() { desktop.setInteraction(true); send("edit") }
    @objc private func done() { send("done"); desktop.setInteraction(false) }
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
        reconcileLegacy()
        interactionItem.state = desktop.interacting ? .on : .off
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
            } catch { alert("로그인 실행 설정 실패", "시스템 설정 → 일반 → 로그인 항목에서 Jiji Desktop을 직접 추가할 수 있습니다.\n\(error.localizedDescription)") }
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
        displaySaveItem.isEnabled = !legacyBlocked
        let label = e.mode == "work" ? "외부 모니터" : "맥북 단독"
        displayStatus.title = label + " · \(e.count)개 화면" + (savedDisplayKey() == e.key ? " · 저장됨" : " · 미전환")
    }
    func applicationDidChangeScreenParameters(_ notification: Notification) { desktop.screenChanged(); observeDisplays() }
    private func observeDisplays() {
        guard displayStatus != nil else { return }
        refreshDisplayUI()
        guard !legacyBlocked, displayAuto, let e = environment() else { displayCandidate = nil; return }
        if displayCandidate != e.key {
            displayCandidate = e.key; candidateSince = Date()
            if let c = command, c.action.hasPrefix("display-switch-"), !c.action.hasSuffix(e.key) { command = nil; publish() }
            return
        }
        guard Date().timeIntervalSince(candidateSince) >= 4, savedDisplayKey() != e.key else { return }
        // Do not replace an outstanding manual command. An expired/deferred command can retry.
        if let c = command, now - c.at < 22000 { return }
        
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
        updateInstall.title = available ? "v" + version + " 릴리스 열기…" : "릴리스에서 다운로드…"
        updateStatus.title = checkingUpdate ? "업데이트 확인 중…" : String((updateResult?["message"] as? String ?? (updateRepo.isEmpty ? "저장소를 등록해 주세요" : "v" + currentVersion + " · 확인 대기")).prefix(100))
        item.button?.title = available ? "↑" : ""
        item.button?.toolTip = legacyBlocked ? "Jiji Desktop · 이전 위젯과의 중복 표시 방지 중" : (available ? "Jiji Desktop · 새 버전 v" + version : "Jiji Desktop · 위젯 관리")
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
    @objc private func openReleases() {
        guard !updateRepo.isEmpty, let url = URL(string: "https://github.com/" + updateRepo + "/releases") else { configureRepo(); return }
        NSWorkspace.shared.open(url)
    }
    @objc private func openBackups() {
        let folder = root.appendingPathComponent("Jiji-backups")
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        NSWorkspace.shared.open(folder)
    }
    @objc private func toggleInteraction() { desktop.setInteraction(!desktop.interacting) }
    @objc private func nextScreen() { desktop.nextScreen() }
    @objc private func openEngine() { desktop.refresh() }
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
        legacyTimer?.invalidate()
        for observer in legacyObservers { NSWorkspace.shared.notificationCenter.removeObserver(observer) }
        if publishedBridge { try? FileManager.default.removeItem(at: bridgeURL) }
        instanceLock = nil
    }
}

let app = NSApplication.shared
let delegate = JijiMenu()
app.delegate = delegate
app.run()
