
// ---- Paket: Game Center bridge (added by setup-mac.sh) ----------------------------------------
// The web game calls these through native.js: auth, score, achieve, dashboard.
import GameKit

@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "auth", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "score", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "achieve", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "dashboard", returnType: CAPPluginReturnPromise)
    ]
    private var authCalls: [CAPPluginCall] = []
    private var authStarted = false

    @objc func auth(_ call: CAPPluginCall) {
        let player = GKLocalPlayer.local
        if player.isAuthenticated { call.resolve(["ok": true]); return }
        authCalls.append(call)
        if authStarted { return }
        authStarted = true
        DispatchQueue.main.async {
            player.authenticateHandler = { [weak self] viewController, error in
                guard let self = self else { return }
                if let vc = viewController {
                    self.bridge?.viewController?.present(vc, animated: true)
                    return
                }
                let ok = GKLocalPlayer.local.isAuthenticated
                let calls = self.authCalls
                self.authCalls = []
                self.authStarted = false
                for c in calls { c.resolve(["ok": ok, "error": error?.localizedDescription ?? ""]) }
            }
        }
    }

    @objc func score(_ call: CAPPluginCall) {
        guard GKLocalPlayer.local.isAuthenticated,
              let board = call.getString("leaderboard"),
              let value = call.getInt("score") else { call.resolve(["ok": false]); return }
        GKLeaderboard.submitScore(value, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [board]) { error in
            call.resolve(["ok": error == nil])
        }
    }

    @objc func achieve(_ call: CAPPluginCall) {
        guard GKLocalPlayer.local.isAuthenticated, let id = call.getString("id") else { call.resolve(["ok": false]); return }
        let a = GKAchievement(identifier: id)
        a.percentComplete = call.getDouble("percent") ?? 100
        a.showsCompletionBanner = true
        GKAchievement.report([a]) { error in call.resolve(["ok": error == nil]) }
    }

    @objc func dashboard(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard GKLocalPlayer.local.isAuthenticated else { call.resolve(["ok": false]); return }
            let vc = GKGameCenterViewController(state: .dashboard)
            vc.gameCenterDelegate = self
            self.bridge?.viewController?.present(vc, animated: true)
            call.resolve(["ok": true])
        }
    }

    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }
}

// The storyboard points at this view controller so the plugin above is registered at start-up.
class PaketViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(GameCenterPlugin())
    }
    override var prefersStatusBarHidden: Bool { return true }
    override var prefersHomeIndicatorAutoHidden: Bool { return true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { return .all }
}
