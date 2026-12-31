import UIKit
import Capacitor
import LocalAuthentication

@objc(AppLockPlugin)
class AppLockPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "AppLockPlugin"
    let jsName = "AppLock"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ask", returnType: CAPPluginReturnPromise)
    ]

    private var waiting: CAPPluginCall?
    private var context: LAContext?

    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(becameActive), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    @objc func ask(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.waiting?.resolve(["ok": false, "none": false])
            self.waiting = nil
            if UIApplication.shared.applicationState == .active {
                self.check(call)
            } else {
                self.waiting = call
            }
        }
    }

    @objc private func becameActive() {
        guard let call = waiting else { return }
        waiting = nil
        check(call)
    }

    private func check(_ call: CAPPluginCall) {
        context?.invalidate()
        let asking = LAContext()
        context = asking
        var problem: NSError?
        guard asking.canEvaluatePolicy(.deviceOwnerAuthentication, error: &problem) else {
            let none = problem?.domain == LAError.errorDomain && problem?.code == LAError.Code.passcodeNotSet.rawValue
            call.resolve(["ok": false, "none": none])
            return
        }
        asking.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: call.getString("reason") ?? "Unlock Daybook") { ok, _ in
            call.resolve(["ok": ok, "none": false])
        }
    }
}
