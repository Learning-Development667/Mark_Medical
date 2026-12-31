import UIKit
import Capacitor
import EventKit
import EventKitUI

class DaybookViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(PhoneCalendarPlugin())
        bridge?.registerPluginInstance(AppLockPlugin())
    }
}

@objc(PhoneCalendarPlugin)
class PhoneCalendarPlugin: CAPPlugin, CAPBridgedPlugin, EKCalendarChooserDelegate, UIAdaptivePresentationControllerDelegate {
    let identifier = "PhoneCalendarPlugin"
    let jsName = "PhoneCalendar"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "add", returnType: CAPPluginReturnPromise)
    ]

    private let store = EKEventStore()
    private var waiting: CAPPluginCall?

    @objc func add(_ call: CAPPluginCall) {
        let answered: (Bool, Error?) -> Void = { [weak self] allowed, _ in
            DispatchQueue.main.async {
                guard allowed else {
                    call.resolve(["allowed": false, "added": 0])
                    return
                }
                self?.choose(call)
            }
        }
        if #available(iOS 17.0, *) {
            store.requestWriteOnlyAccessToEvents(completion: answered)
        } else {
            store.requestAccess(to: .event, completion: answered)
        }
    }

    private func choose(_ call: CAPPluginCall) {
        guard waiting == nil, let screen = bridge?.viewController else {
            call.reject("The calendar list could not be opened")
            return
        }
        waiting = call
        let chooser = EKCalendarChooser(selectionStyle: .single, displayStyle: .writableCalendarsOnly, entityType: .event, eventStore: store)
        chooser.showsDoneButton = true
        chooser.showsCancelButton = true
        chooser.delegate = self
        let holder = UINavigationController(rootViewController: chooser)
        holder.presentationController?.delegate = self
        screen.present(holder, animated: true)
    }

    func calendarChooserDidFinish(_ calendarChooser: EKCalendarChooser) {
        let picked = calendarChooser.selectedCalendars.first
        calendarChooser.dismiss(animated: true) { [weak self] in self?.finish(picked) }
    }

    func calendarChooserDidCancel(_ calendarChooser: EKCalendarChooser) {
        calendarChooser.dismiss(animated: true) { [weak self] in self?.finish(nil) }
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        finish(nil)
    }

    private func finish(_ calendar: EKCalendar?) {
        guard let call = waiting else { return }
        waiting = nil
        guard let calendar = calendar else {
            call.resolve(["allowed": true, "added": 0])
            return
        }
        do {
            var added = 0
            for item in call.getArray("events", JSObject.self) ?? [] {
                guard let title = item["title"] as? String, let day = PhoneCalendarPlugin.number(item["day"]) else { continue }
                let event = EKEvent(eventStore: store)
                event.title = title
                event.calendar = calendar
                if let start = PhoneCalendarPlugin.number(item["start"]), let end = PhoneCalendarPlugin.number(item["end"]) {
                    event.startDate = Date(timeIntervalSince1970: start / 1000)
                    event.endDate = Date(timeIntervalSince1970: end / 1000)
                    if let zone = item["zone"] as? String { event.timeZone = TimeZone(identifier: zone) }
                } else {
                    let date = PhoneCalendarPlugin.localDay(day)
                    event.isAllDay = true
                    event.startDate = date
                    event.endDate = date
                    event.availability = .free
                }
                try store.save(event, span: .thisEvent, commit: false)
                added += 1
            }
            try store.commit()
            call.resolve(["allowed": true, "added": added])
        } catch {
            store.reset()
            call.reject("The sessions could not be added", nil, error)
        }
    }

    private static func number(_ value: JSValue?) -> Double? {
        if let n = value as? NSNumber { return n.doubleValue }
        if let n = value as? Double { return n }
        if let n = value as? Int { return Double(n) }
        return nil
    }

    private static func localDay(_ utcMidnight: Double) -> Date {
        var utc = Calendar(identifier: .gregorian)
        utc.timeZone = TimeZone(secondsFromGMT: 0) ?? .current
        let parts = utc.dateComponents([.year, .month, .day], from: Date(timeIntervalSince1970: utcMidnight / 1000))
        var here = Calendar(identifier: .gregorian)
        here.timeZone = .current
        return here.date(from: parts) ?? Date(timeIntervalSince1970: utcMidnight / 1000)
    }
}
