import Foundation

@main struct Test {
    static func main() throws {
        let match = LegacyIdentity.matches
        precondition(match("traces.Uebersicht", []))
        precondition(match(nil, ["Übersicht"]))
        precondition(match(nil, ["U\u{0308}bersicht"]))
        precondition(match(nil, ["uebersicht"]))
        precondition(match(nil, ["Jiji Menu"]))
        precondition(match(nil, ["JijiMenu"]))
        precondition(!match("com.jijidesktop.native", ["Jiji Desktop", "JijiDesktop"]))
        precondition(!match("com.jijidesktop.native.calendarhelper", ["Jiji Calendar"]))
        precondition(!match("com.example.notuebersicht", ["Jiji Menu Backup", "Other App"]))
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }
        let url = dir.appendingPathComponent("instance.lock")
        var first: InstanceLock? = InstanceLock(url: url)
        precondition(first != nil)
        precondition(InstanceLock(url: url) == nil)
        first = nil
        let third = InstanceLock(url: url)
        precondition(third != nil)
        print("runtime-guard: exact aliases, unrelated apps excluded, exclusive lock/release PASS")
    }
}
