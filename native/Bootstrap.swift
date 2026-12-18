import Foundation

// Migration copies only known settings; it never edits the old installation.
struct NativeBootstrap {
    static let names = ["preferences.json","presets.json","display-profiles.json","weather-location.json","tasks.json","focus.json","dday.json","economy.txt","Jiji-settings.json"] + ["calendar","clock","today","weather","shortcuts","next","dday","focus","system","music","companion"].map { "layout-\($0).json" }
    static func migrate(from old: URL, to new: URL) throws {
        let fm = FileManager.default
        try fm.createDirectory(at: new, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        for name in names {
            let src = old.appendingPathComponent(name), dst = new.appendingPathComponent(name)
            guard !fm.fileExists(atPath: dst.path), fm.fileExists(atPath: src.path) else { continue }
            let attrs = try fm.attributesOfItem(atPath: src.path)
            guard attrs[.type] as? FileAttributeType == .typeRegular, ((attrs[.size] as? NSNumber)?.intValue ?? Int.max) <= 16*1024*1024 else { continue }
            let data = try Data(contentsOf: src)
            if name.hasSuffix(".json") {
                guard (try? JSONSerialization.jsonObject(with: data, options: [.fragmentsAllowed])) != nil else { continue }
            }
            try data.write(to: dst, options: [.atomic])
            try fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: dst.path)
        }
    }
    static func prepare(root: URL, legacy: URL, resources: URL, version: String) throws {
        let fm = FileManager.default
        let data = root.appendingPathComponent("Jiji-data", isDirectory: true)
        let marker = root.appendingPathComponent("native-version.txt")
        let lib = root.appendingPathComponent("widgets/Jiji.widget/lib", isDirectory: true)
        let helper = root.appendingPathComponent("Jiji Calendar.app", isDirectory: true)
        try fm.createDirectory(at: root, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        if !fm.fileExists(atPath: marker.path) { try migrate(from: legacy.appendingPathComponent("Jiji-data"), to: data) }
        let installedVersion = try? String(contentsOf: marker, encoding: .utf8)
        let supportReady = fm.fileExists(atPath: lib.appendingPathComponent("layout.jsx").path)
            && fm.fileExists(atPath: helper.appendingPathComponent("Contents/MacOS/JijiCalendar").path)
        // v1.0.1 changes only the native host; keep the working helper and its
        // signature rather than needlessly reinstalling it or disrupting access.
        if installedVersion == "1.0.0", version == "1.0.1", supportReady {
            try version.write(to: marker, atomically: true, encoding: .utf8)
            return
        }
        if installedVersion != version || !supportReady {
            try fm.createDirectory(at: lib.deletingLastPathComponent(), withIntermediateDirectories: true)
            let stage = root.appendingPathComponent(".install-" + UUID().uuidString)
            try fm.createDirectory(at: stage, withIntermediateDirectories: true)
            defer { try? fm.removeItem(at: stage) }
            let l = stage.appendingPathComponent("lib"), h = stage.appendingPathComponent("Jiji Calendar.app")
            try fm.copyItem(at: resources.appendingPathComponent("Support/lib"), to: l)
            try fm.copyItem(at: resources.appendingPathComponent("Support/Jiji Calendar.app"), to: h)
            for (src,dst) in [(l,lib),(h,helper)] {
                if fm.fileExists(atPath: dst.path) { _ = try fm.replaceItemAt(dst, withItemAt: src) }
                else { try fm.moveItem(at: src, to: dst) }
            }
            try version.write(to: marker, atomically: true, encoding: .utf8)
        }
    }
}
