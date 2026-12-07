import Foundation
import AppKit
import EventKit

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let store = EKEventStore()
let root = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Übersicht/Jiji-data", isDirectory: true)
let cache = root.appendingPathComponent("calendar-days.json")
var cal = Calendar(identifier: .gregorian)
cal.timeZone = .current

func finish(_ status: String, _ days: [String: Int] = [:]) {
    let payload: [String: Any] = ["status": status, "days": days, "updatedAt": Int(Date().timeIntervalSince1970)]
    do {
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        let data = try JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys])
        try data.write(to: cache, options: .atomic)
    } catch { NSLog("Jiji Calendar cache: %@", error.localizedDescription) }
    exit(0)
}

func readEvents() {
    let now = Date()
    guard let start = cal.dateInterval(of: .month, for: now)?.start,
          let from = cal.date(byAdding: .month, value: -1, to: start),
          let to = cal.date(byAdding: .month, value: 2, to: start) else { finish("error"); return }
    let events = store.events(matching: store.predicateForEvents(withStart: from, end: to, calendars: nil))
    var days: [String: Int] = [:]
    for event in events where event.status != .canceled {
        guard let eventStart = event.startDate, let eventEnd = event.endDate else { continue }
        // End is exclusive (including midnight endings and all-day events).
        let end = eventEnd > eventStart ? eventEnd : eventStart.addingTimeInterval(1)
        guard eventStart < to, end > from else { continue }
        var day = cal.startOfDay(for: max(eventStart, from))
        while day < min(end, to) {
            let c = cal.dateComponents([.year, .month, .day], from: day)
            let key = String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
            days[key, default: 0] += 1
            guard let next = cal.date(byAdding: .day, value: 1, to: day), next > day else { break }
            day = next
        }
    }
    finish("ok", days)
}

DispatchQueue.main.async {
    if #available(macOS 14.0, *) {
        let status = EKEventStore.authorizationStatus(for: .event)
        if status == .fullAccess { readEvents() }
        else if status == .notDetermined || status == .writeOnly {
            store.requestFullAccessToEvents { granted, error in
                DispatchQueue.main.async { if granted { readEvents() } else { finish(error == nil ? "denied" : "error") } }
            }
        } else { finish("denied") }
    } else { finish("unsupported") }
}
app.run()
