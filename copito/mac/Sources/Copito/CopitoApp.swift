import SwiftUI
import AppKit

@main
struct CopitoApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) var delegate

    var body: some Scene {
        MenuBarExtra {
            PanelView()
        } label: {
            MenuIcon()
        }
        .menuBarExtraStyle(.window)
    }
}

struct MenuIcon: View {
    @ObservedObject var s = AppSettings.shared
    var body: some View {
        Image(systemName: s.enabled ? "snowflake" : "snowflake.slash")
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var pendingGift: GiftPayload?
    private var started = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        installEditMenu()
        OverlayManager.shared.start()
        started = true
        if let gift = pendingGift {
            pendingGift = nil
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { OverlayManager.shared.runTrain(gift) }
        }
    }

    /// Enlaces copito://regalo#… (el tren de regalo).
    func application(_ application: NSApplication, open urls: [URL]) {
        for url in urls {
            guard let gift = GiftPayload.from(url: url) else { continue }
            if started { OverlayManager.shared.runTrain(gift) } else { pendingGift = gift }
        }
    }

    /// Sin menú Edición, ⌘V no pega en los campos de texto de una app de barra de menú.
    private func installEditMenu() {
        let main = NSMenu()
        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Salir de Copito", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        main.addItem(appItem)
        let editItem = NSMenuItem()
        let edit = NSMenu(title: "Edición")
        edit.addItem(withTitle: "Deshacer", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "Cortar", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copiar", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Pegar", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Seleccionar todo", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit
        main.addItem(editItem)
        NSApp.mainMenu = main
    }
}
