import AppKit
import Foundation
import ServiceManagement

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
    private let root = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Übersicht", isDirectory: true)
    private var bridgeURL: URL { root.appendingPathComponent("Jiji-data/menu-bridge.json") }
    private var now: Double { Date().timeIntervalSince1970 * 1000 }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        hideLauncher = UserDefaults.standard.object(forKey: "hideLauncher") as? Bool ?? true
        item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        item.button?.image = catIcon()
        item.button?.setAccessibilityLabel("Jiji Desktop")
        item.button?.toolTip = "Jiji Desktop · 위젯 관리"
        let menu = NSMenu()
        menu.delegate = self
        menu.autoenablesItems = false
        let heading = NSMenuItem(title: "Jiji Desktop · Twilight", action: nil, keyEquivalent: "")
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
        visibilityItem = add(menu, "바탕화면 설정 버튼 표시", #selector(toggleLauncher))
        loginItem = add(menu, "로그인 시 메뉴바 자동 실행", #selector(toggleLogin))
        add(menu, "위젯 폴더 열기", #selector(openFolder), symbol: "folder")
        add(menu, "Übersicht 실행", #selector(openEngine), symbol: "macwindow")
        menu.addItem(.separator())
        add(menu, "Jiji Menu 종료", #selector(quit), key: "q")
        item.menu = menu
        publish()
        let t = Timer(timeInterval: 4, repeats: true) { [weak self] _ in self?.publish() }
        RunLoop.main.add(t, forMode: .common)
        timer = t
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
        try? FileManager.default.removeItem(at: bridgeURL)
    }
}

let app = NSApplication.shared
let delegate = JijiMenu()
app.delegate = delegate
app.run()
