import Foundation
import AppKit
import EventKit
import Darwin

umask(0o077)

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let store = EKEventStore()
let root = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Übersicht/Jiji-data", isDirectory: true)
let cache = root.appendingPathComponent("calendar-days.json")
let todayCache = root.appendingPathComponent("calendar-today.json")
var cal = Calendar(identifier: .gregorian)
cal.timeZone = .current

func dayKey(_ date: Date) -> String {
    let c = cal.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
}

func finish(_ status: String, _ days: [String: Int] = [:], _ today: [[String: Any]] = [], _ date: String? = nil) {
    let updatedAt = Int(Date().timeIntervalSince1970)
    let payload: [String: Any] = ["status": status, "days": days, "updatedAt": updatedAt]
    let todayPayload: [String: Any] = ["status": status, "date": date ?? dayKey(Date()), "events": today, "updatedAt": updatedAt]
    do {
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        let data = try JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys])
        try data.write(to: cache, options: .atomic)
        let todayData = try JSONSerialization.data(withJSONObject: todayPayload, options: [.sortedKeys])
        try todayData.write(to: todayCache, options: .atomic)
        try FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: todayCache.path)
    } catch { NSLog("Jiji Calendar cache: %@", error.localizedDescription) }
    exit(0)
}

func readEvents() {
    let now = Date()
    guard let start = cal.dateInterval(of: .month, for: now)?.start,
          let from = cal.date(byAdding: .month, value: -1, to: start),
          let to = cal.date(byAdding: .month, value: 2, to: start) else { finish("error"); return }
    let todayStart = cal.startOfDay(for: now)
    guard let tomorrow = cal.date(byAdding: .day, value: 1, to: todayStart) else { finish("error"); return }
    let events = store.events(matching: store.predicateForEvents(withStart: from, end: to, calendars: nil))
    var days: [String: Int] = [:]
    var today: [[String: Any]] = []
    for event in events where event.status != .canceled {
        guard let eventStart = event.startDate, let eventEnd = event.endDate else { continue }
        // End is exclusive (including midnight endings and all-day events).
        let end = eventEnd > eventStart ? eventEnd : eventStart.addingTimeInterval(1)
        guard eventStart < to, end > from else { continue }
        if eventStart < tomorrow && end > todayStart {
            let title = (event.title ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            today.append(["title": title.isEmpty ? "제목 없는 일정" : title,
                          "start": eventStart.timeIntervalSince1970,
                          "end": end.timeIntervalSince1970,
                          "allDay": event.isAllDay])
        }
        var day = cal.startOfDay(for: max(eventStart, from))
        while day < min(end, to) {
            let c = cal.dateComponents([.year, .month, .day], from: day)
            let key = String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
            days[key, default: 0] += 1
            guard let next = cal.date(byAdding: .day, value: 1, to: day), next > day else { break }
            day = next
        }
    }
    finish("ok", days, today, dayKey(now))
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
