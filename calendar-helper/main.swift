import Foundation
import AppKit
import EventKit
import Darwin

umask(0o077)

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let store = EKEventStore()
let root = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Jiji Desktop/Jiji-data", isDirectory: true)
let cache = root.appendingPathComponent("calendar-days.json")
let todayCache = root.appendingPathComponent("calendar-today.json")
let nextCache = root.appendingPathComponent("calendar-next.json")
let reminderCache = root.appendingPathComponent("reminders-today.json")
func writeCache(_ url: URL, _ payload: [String: Any]) {
    do {
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        try JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys]).write(to: url, options: .atomic)
        try FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: url.path)
    } catch { NSLog("Jiji cache: %@", error.localizedDescription) }
}
var cal = Calendar(identifier: .gregorian)
cal.timeZone = .current

func dayKey(_ date: Date) -> String {
    let c = cal.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
}

func finish(_ status: String, _ days: [String: Int] = [:], _ today: [[String: Any]] = [], _ date: String? = nil, _ upcoming: [[String: Any]] = []) {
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
    writeCache(nextCache, ["status": status, "events": upcoming, "updatedAt": updatedAt])
    readRemindersWithPermission()
}

func readEvents() {
    let now = Date()
    guard let start = cal.dateInterval(of: .month, for: now)?.start,
          let from = cal.date(byAdding: .month, value: -1, to: start),
          let to = cal.date(byAdding: .month, value: 2, to: start) else { finish("error"); return }
    let todayStart = cal.startOfDay(for: now)
    guard let tomorrow = cal.date(byAdding: .day, value: 1, to: todayStart) else { finish("error"); return }
    let horizon = cal.date(byAdding: .day, value: 60, to: now) ?? to
    let events = store.events(matching: store.predicateForEvents(withStart: from, end: max(to, horizon), calendars: nil))
    var days: [String: Int] = [:]
    var today: [[String: Any]] = []
    var upcoming: [[String: Any]] = []
    for event in events where event.status != .canceled {
        guard let eventStart = event.startDate, let eventEnd = event.endDate else { continue }
        // End is exclusive (including midnight endings and all-day events).
        let end = eventEnd > eventStart ? eventEnd : eventStart.addingTimeInterval(1)
        if !event.isAllDay && eventStart >= now && eventStart < horizon {
            let title = (event.title ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            upcoming.append(["title": title.isEmpty ? "제목 없는 일정" : title, "start": eventStart.timeIntervalSince1970, "end": end.timeIntervalSince1970])
        }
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
    finish("ok", days, today, dayKey(now), upcoming.sorted { ($0["start"] as? Double ?? 0) < ($1["start"] as? Double ?? 0) })
}

func finishReminders(_ status: String, _ items: [[String: Any]] = []) {
    writeCache(reminderCache, ["status": status, "date": dayKey(Date()), "items": items, "updatedAt": Int(Date().timeIntervalSince1970)])
    exit(0)
}
func readReminders() {
    let now = Date()
    guard let tomorrow = cal.date(byAdding: .day, value: 1, to: cal.startOfDay(for: now)) else { finishReminders("error"); return }
    let predicate = store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: nil)
    _ = store.fetchReminders(matching: predicate) { result in
        DispatchQueue.main.async {
            guard let reminders = result else { finishReminders("error"); return }
            var items: [[String: Any]] = []
            for item in reminders where !item.isCompleted {
                guard let components = item.dueDateComponents else { continue }
                var calendar = components.calendar ?? cal
                calendar.timeZone = components.timeZone ?? cal.timeZone
                guard let due = calendar.date(from: components), due < tomorrow else { continue }
                let title = (item.title ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                items.append(["id": item.calendarItemIdentifier, "title": title.isEmpty ? "제목 없는 할 일" : title, "due": due.timeIntervalSince1970, "allDay": components.hour == nil, "list": item.calendar.title])
            }
            finishReminders("ok", items.sorted { ($0["due"] as? Double ?? 0) < ($1["due"] as? Double ?? 0) })
        }
    }
}
func readRemindersWithPermission() {
    if #available(macOS 14.0, *) {
        let status = EKEventStore.authorizationStatus(for: .reminder)
        if status == .fullAccess { readReminders() }
        else if status == .notDetermined {
            store.requestFullAccessToReminders { granted, error in
                DispatchQueue.main.async { if granted { readReminders() } else { finishReminders(error == nil ? "denied" : "error") } }
            }
        } else { finishReminders("denied") }
    } else { finishReminders("unsupported") }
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
