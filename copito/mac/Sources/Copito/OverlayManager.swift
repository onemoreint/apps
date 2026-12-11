import AppKit
import SpriteKit
import Combine
import IOKit.ps

// MARK: - Ventanas de otras apps (solo posición y tamaño)

struct TrackedWindow {
    let id: Int
    let frame: CGRect   // coordenadas globales de Cocoa (origen abajo a la izquierda)
}

/// Pide a macOS la posición de las ventanas visibles. No lee títulos ni contenido,
/// así que no necesita el permiso de Grabación de pantalla.
enum WindowTracker {
    static func snapshot() -> [TrackedWindow] {
        guard let info = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else {
            return []
        }
        let myPid = Int(ProcessInfo.processInfo.processIdentifier)
        let primaryHeight = NSScreen.screens.first?.frame.height ?? 0
        var out: [TrackedWindow] = []
        for w in info {
            guard let layer = w[kCGWindowLayer as String] as? Int, layer == 0,
                  let pid = w[kCGWindowOwnerPID as String] as? Int, pid != myPid,
                  let number = w[kCGWindowNumber as String] as? Int,
                  let boundsDict = w[kCGWindowBounds as String] as? NSDictionary,
                  let bounds = CGRect(dictionaryRepresentation: boundsDict as CFDictionary)
            else { continue }
            if let alpha = w[kCGWindowAlpha as String] as? Double, alpha < 0.1 { continue }
            if bounds.width < 120 || bounds.height < 60 { continue }
            let cocoa = CGRect(x: bounds.minX, y: primaryHeight - bounds.maxY, width: bounds.width, height: bounds.height)
            out.append(TrackedWindow(id: number, frame: cocoa))
        }
        return out
    }
}

// MARK: - Ventana transparente que deja pasar los clics

final class OverlayWindow: NSWindow {
    init(screen: NSScreen) {
        super.init(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
        setFrame(screen.frame, display: false)
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        ignoresMouseEvents = true
        level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.dockWindow)) + 1)
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
        isReleasedWhenClosed = false
        animationBehavior = .none
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

// MARK: - Energía

enum Power {
    static var onBattery: Bool {
        guard let info = IOPSCopyPowerSourcesInfo()?.takeRetainedValue(),
              let type = IOPSGetProvidingPowerSourceType(info)?.takeUnretainedValue() else { return false }
        return (type as String) == "Battery Power"
    }

    static var shouldSave: Bool { onBattery || ProcessInfo.processInfo.isLowPowerModeEnabled }
}

// MARK: - Director de la capa de efectos

final class OverlayManager {
    static let shared = OverlayManager()

    private var windows: [OverlayWindow] = []
    private var views: [SKView] = []
    private var scenes: [WeatherScene] = []
    private var timer: Timer?
    private var slowTimer: Timer?
    private var bag = Set<AnyCancellable>()
    private var displaysAsleep = false
    private var lowPower = false
    private var mouseMonitor: Any?
    private var hotKey: HotKey?

    private var settings: AppSettings { AppSettings.shared }
    private var mainScene: WeatherScene? { scenes.first(where: { $0.isMain }) ?? scenes.first }

    func start() {
        lowPower = Power.shouldSave
        buildOverlays()

        let s = settings
        s.$weather.dropFirst().removeDuplicates().receive(on: DispatchQueue.main)
            .sink { [weak self] w in self?.scenes.forEach { $0.apply(weather: w) } }.store(in: &bag)
        s.$enabled.dropFirst().receive(on: DispatchQueue.main)
            .sink { [weak self] _ in self?.refreshVisibility() }.store(in: &bag)
        s.$snowmen.dropFirst().receive(on: DispatchQueue.main)
            .sink { [weak self] _ in self?.scenes.forEach { $0.rebuildDecorations() } }.store(in: &bag)
        s.$tree.dropFirst().receive(on: DispatchQueue.main)
            .sink { [weak self] _ in self?.scenes.forEach { $0.rebuildDecorations() } }.store(in: &bag)

        let t = Timer(timeInterval: 0.1, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(t, forMode: .common)
        timer = t
        let slow = Timer(timeInterval: 30, repeats: true) { [weak self] _ in self?.slowTick() }
        RunLoop.main.add(slow, forMode: .common)
        slowTimer = slow

        NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { [weak self] _ in
            self?.buildOverlays()
        }
        let ws = NSWorkspace.shared.notificationCenter
        ws.addObserver(forName: NSWorkspace.screensDidSleepNotification, object: nil, queue: .main) { [weak self] _ in
            self?.displaysAsleep = true
            self?.refreshVisibility()
        }
        ws.addObserver(forName: NSWorkspace.screensDidWakeNotification, object: nil, queue: .main) { [weak self] _ in
            self?.displaysAsleep = false
            self?.refreshVisibility()
        }

        // ⌥ + clic en cualquier parte: bola de nieve. Los eventos de ratón no piden permiso de Accesibilidad.
        mouseMonitor = NSEvent.addGlobalMonitorForEvents(matching: .leftMouseDown) { [weak self] event in
            guard event.modifierFlags.contains(.option), !event.modifierFlags.contains(.command) else { return }
            let point = NSEvent.mouseLocation
            DispatchQueue.main.async { self?.throwSnowball(at: point) }
        }

        // ⌃⌥S enciende y apaga desde cualquier app.
        hotKey = HotKey(keyCode: 1, modifiers: HotKey.control | HotKey.option) {
            DispatchQueue.main.async { AppSettings.shared.enabled.toggle() }
        }

        Daily.shared.check()
    }

    func buildOverlays() {
        windows.forEach { $0.orderOut(nil) }
        windows.removeAll(); views.removeAll(); scenes.removeAll()
        let primary = NSScreen.screens.first
        for screen in NSScreen.screens {
            let window = OverlayWindow(screen: screen)
            let view = SKView(frame: NSRect(origin: .zero, size: screen.frame.size))
            view.allowsTransparency = true
            view.preferredFramesPerSecond = lowPower ? 30 : 60
            view.shouldCullNonVisibleNodes = true
            let scene = WeatherScene(screen: screen, isMain: screen == primary)
            scene.lowPower = lowPower
            view.presentScene(scene)
            window.contentView = view
            windows.append(window); views.append(view); scenes.append(scene)
        }
        refreshVisibility()
    }

    private func refreshVisibility() {
        let on = settings.enabled && !displaysAsleep
        for (i, window) in windows.enumerated() {
            scenes[i].isPaused = !on
            if on { window.orderFrontRegardless() } else { window.orderOut(nil) }
        }
    }

    private func tick() {
        guard settings.enabled, !displaysAsleep else { return }
        let snapshot = WindowTracker.snapshot()
        for (i, scene) in scenes.enumerated() {
            let fullscreen = scene.updateSurfaces(snapshot)
            scene.isPaused = fullscreen
            windows[i].alphaValue = fullscreen ? 0 : 1
        }
    }

    private func slowTick() {
        let lp = Power.shouldSave
        if lp != lowPower {
            lowPower = lp
            scenes.forEach { $0.lowPower = lp }
            views.forEach { $0.preferredFramesPerSecond = lp ? 30 : 60 }
        }
        Daily.shared.check()
    }

    // MARK: acciones desde el panel

    func shakeOff() { scenes.forEach { $0.shakeOff() } }
    func plough() { scenes.forEach { $0.plough() } }

    func throwSnowball(at global: CGPoint) {
        guard settings.enabled else { return }
        guard let scene = scenes.first(where: { $0.screenFrame.contains(global) }) else { return }
        scene.throwSnowball(to: CGPoint(x: global.x - scene.screenFrame.minX, y: global.y - scene.screenFrame.minY))
    }

    func runTrain(_ gift: GiftPayload) {
        if !settings.enabled { settings.enabled = true }
        guard let scene = mainScene else { return }
        scene.runTrain(gift) { gift in
            let s = AppSettings.shared
            switch gift.regalo {
            case .muneco where s.snowmen.count < s.maxSnowmen:
                s.snowmen.append(SnowmanConfig(x: Double.random(in: 0.2...0.7), sombrero: .navidad, bufanda: Int.random(in: 0..<5)))
            case .arbol where s.tree == nil:
                s.tree = TreeConfig(tamano: 1, estrella: true, x: 0.86)
            default:
                scene.dropGift()
            }
        }
    }
}

// MARK: - Cosas que pasan una vez al día

final class Daily {
    static let shared = Daily()
    private let d = UserDefaults.standard

    func check(force: Bool = false) {
        let s = AppSettings.shared
        let today = DateFormatter.dayKey.string(from: Date())
        guard force || d.string(forKey: "ultimoDia") != today else { return }
        d.set(today, forKey: "ultimoDia")
        if s.climaDelDia {
            let w = Calendario.climaParaHoy(fechasLatinas: s.fechasLatinas, plus: s.isPlus)
            if s.weather != w { s.weather = w }
        }
        if s.fondoDiario && s.isPlus {
            Wallpaper.generateAndApply(seed: UInt64.random(in: 1...UInt64.max))
        }
        Updater.check(silent: true)
    }
}

extension DateFormatter {
    static let dayKey: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()
}
