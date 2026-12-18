import Foundation
import Darwin

// A process-held lock, never removed while the app is running. The OS releases
// it even when the process crashes; an old empty lock file is harmless.
final class InstanceLock {
    private let fd: Int32
    init?(url: URL) {
        let handle = open(url.path, O_CREAT | O_RDWR | O_CLOEXEC | O_NOFOLLOW, mode_t(0o600))
        guard handle >= 0 else { return nil }
        guard flock(handle, LOCK_EX | LOCK_NB) == 0 else {
            close(handle)
            return nil
        }
        fd = handle
    }
    deinit { close(fd) }
}

enum LegacyIdentity {
    private static func normalized(_ value: String) -> String {
        value.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: Locale(identifier: "en_US_POSIX"))
            .lowercased().filter { !$0.isWhitespace && $0 != "-" && $0 != "_" }
    }
    // Check only exact application names / executable names / bundle ID
    // components. No broad substring matches and no general process killing.
    static func matches(bundleIdentifier: String?, names: [String]) -> Bool {
        let aliases: Set<String> = ["ubersicht", "uebersicht", "jijimenu"]
        if let identifier = bundleIdentifier,
           let component = identifier.split(separator: ".").last,
           aliases.contains(normalized(String(component))) { return true }
        return names.contains { aliases.contains(normalized($0)) }
    }
}
