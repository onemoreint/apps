import AppKit

/// Generador de fondos de invierno: cada fondo es único (cielo, montañas, pinos y cabaña)
/// y se dibuja en el Mac a la resolución de la pantalla. Nada se descarga.
struct SeededRNG: RandomNumberGenerator {
    private var state: UInt64
    init(seed: UInt64) { state = seed == 0 ? 0x9E3779B97F4A7C15 : seed }
    mutating func next() -> UInt64 {
        state &+= 0x9E3779B97F4A7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}

enum Wallpaper {
    private static let palettes: [(top: UInt32, bottom: UInt32, aurora: UInt32?)] = [
        (0x0B1026, 0x2B3A67, 0x5BFFB0),   // medianoche con aurora verde
        (0x1A1036, 0x6B3A7A, 0xB18CFF),   // violeta
        (0x0E2433, 0x3E7C8C, nil),        // azul hielo
        (0x2C1A3D, 0xE38B6F, nil),        // atardecer
        (0x081A2E, 0x14506B, 0x7CF5FF),   // aurora celeste
        (0x14121F, 0x40304A, 0xFF8FC8),   // rosa
    ]

    static var folder: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        return base.appendingPathComponent("Copito/fondos", isDirectory: true)
    }

    static func generateAndApply(seed: UInt64) {
        let screens = NSScreen.screens
        let px = screens.map { CGSize(width: $0.frame.width * $0.backingScaleFactor, height: $0.frame.height * $0.backingScaleFactor) }
        let target = px.max(by: { $0.width * $0.height < $1.width * $1.height }) ?? CGSize(width: 2880, height: 1800)
        let width = Int(min(6016, target.width)), height = Int(min(3384, target.height))
        DispatchQueue.global(qos: .userInitiated).async {
            guard let image = render(width: width, height: height, seed: seed) else { return }
            let rep = NSBitmapImageRep(cgImage: image)
            guard let data = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.9]) else { return }
            let fm = FileManager.default
            try? fm.createDirectory(at: folder, withIntermediateDirectories: true)
            let url = folder.appendingPathComponent("copito-\(seed % 1_000_000_007).jpg")
            do { try data.write(to: url) } catch { return }
            // Deja solo los 3 más recientes.
            if let files = try? fm.contentsOfDirectory(at: folder, includingPropertiesForKeys: [.contentModificationDateKey]) {
                let sorted = files.sorted {
                    let a = (try? $0.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate) ?? .distantPast
                    let b = (try? $1.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate) ?? .distantPast
                    return a > b
                }
                sorted.dropFirst(3).forEach { try? fm.removeItem(at: $0) }
            }
            DispatchQueue.main.async {
                let options: [NSWorkspace.DesktopImageOptionKey: Any] = [
                    .imageScaling: NSImageScaling.scaleProportionallyUpOrDown.rawValue,
                    .allowClipping: true
                ]
                for screen in NSScreen.screens {
                    try? NSWorkspace.shared.setDesktopImageURL(url, for: screen, options: options)
                }
            }
        }
    }

    static func render(width: Int, height: Int, seed: UInt64) -> CGImage? {
        var rng = SeededRNG(seed: seed)
        func r(_ a: CGFloat, _ b: CGFloat) -> CGFloat { CGFloat.random(in: a...b, using: &rng) }
        let cs = CGColorSpaceCreateDeviceRGB()
        guard let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                                  space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        let W = CGFloat(width), H = CGFloat(height), k = H / 1000
        let pal = palettes[Int(rng.next() % UInt64(palettes.count))]
        let top = NSColor(hex: pal.top), bottom = NSColor(hex: pal.bottom)

        // Cielo
        if let g = CGGradient(colorsSpace: cs, colors: [top.cgColor, bottom.cgColor] as CFArray, locations: [0, 1]) {
            ctx.drawLinearGradient(g, start: CGPoint(x: 0, y: H), end: CGPoint(x: 0, y: H * 0.25), options: [.drawsAfterEndLocation])
        }

        // Aurora
        if let a = pal.aurora {
            let c = NSColor(hex: a)
            let phase = r(0, 6), amp = r(40, 90) * k, base = H * r(0.62, 0.74)
            var x: CGFloat = 0
            while x < W {
                let y = base + sin(x / W * 6 + phase) * amp + sin(x / W * 17 + phase * 2) * amp * 0.3
                let hgt = (120 + sin(x / W * 9 + phase) * 60) * k
                let colors = [c.withAlphaComponent(0).cgColor, c.withAlphaComponent(0.22).cgColor, c.withAlphaComponent(0).cgColor] as CFArray
                if let g = CGGradient(colorsSpace: cs, colors: colors, locations: [0, 0.35, 1]) {
                    ctx.saveGState()
                    ctx.clip(to: CGRect(x: x, y: y, width: 7 * k + 1, height: hgt))
                    ctx.drawLinearGradient(g, start: CGPoint(x: 0, y: y), end: CGPoint(x: 0, y: y + hgt), options: [])
                    ctx.restoreGState()
                }
                x += 6 * k
            }
        }

        // Estrellas
        for _ in 0..<Int(500 * W / 2880) {
            let p = CGPoint(x: r(0, W), y: r(H * 0.4, H))
            let s = r(0.6, 2.2) * k
            ctx.setFillColor(NSColor.white.withAlphaComponent(r(0.3, 0.95)).cgColor)
            ctx.fillEllipse(in: CGRect(x: p.x, y: p.y, width: s, height: s))
        }

        // Luna
        let moon = CGPoint(x: W * r(0.15, 0.85), y: H * r(0.72, 0.88))
        let mr = r(34, 52) * k
        if let g = CGGradient(colorsSpace: cs, colors: [NSColor(hex: 0xFFF6DA, alpha: 0.35).cgColor, NSColor(hex: 0xFFF6DA, alpha: 0).cgColor] as CFArray, locations: [0, 1]) {
            ctx.drawRadialGradient(g, startCenter: moon, startRadius: mr, endCenter: moon, endRadius: mr * 4, options: [])
        }
        ctx.setFillColor(NSColor(hex: 0xFFF6DA).cgColor)
        ctx.fillEllipse(in: CGRect(x: moon.x - mr, y: moon.y - mr, width: mr * 2, height: mr * 2))

        // Montañas (3 capas)
        for layer in 0..<3 {
            let f = CGFloat(layer) / 3
            let color = (bottom.blended(withFraction: 0.35 + f * 0.4, of: NSColor(hex: 0x05070D)) ?? bottom)
            let baseY = H * (0.42 - f * 0.08)
            let path = CGMutablePath()
            path.move(to: CGPoint(x: 0, y: 0))
            var x: CGFloat = 0
            var y = baseY + r(-40, 60) * k
            var peaks: [CGPoint] = []
            while x <= W {
                path.addLine(to: CGPoint(x: x, y: y))
                peaks.append(CGPoint(x: x, y: y))
                x += r(60, 160) * k
                y = max(H * 0.2, min(H * 0.62, y + r(-110, 110) * k * (1 - f * 0.5)))
            }
            path.addLine(to: CGPoint(x: W, y: y))
            path.addLine(to: CGPoint(x: W, y: 0))
            path.closeSubpath()
            ctx.addPath(path)
            ctx.setFillColor(color.cgColor)
            ctx.fillPath()
            // Nieve en las cumbres más altas
            ctx.setFillColor(NSColor.white.withAlphaComponent(0.75 - f * 0.25).cgColor)
            for i in 1..<max(2, peaks.count - 1) where i < peaks.count - 1 {
                let p = peaks[i]
                guard p.y > peaks[i - 1].y && p.y > peaks[i + 1].y, p.y > baseY else { continue }
                let cap = CGMutablePath()
                cap.move(to: p)
                cap.addLine(to: CGPoint(x: p.x + (peaks[i + 1].x - p.x) * 0.3, y: p.y - (p.y - peaks[i + 1].y) * 0.3))
                cap.addLine(to: CGPoint(x: p.x, y: p.y - (p.y - peaks[i + 1].y) * 0.18))
                cap.addLine(to: CGPoint(x: p.x - (p.x - peaks[i - 1].x) * 0.3, y: p.y - (p.y - peaks[i - 1].y) * 0.3))
                cap.closeSubpath()
                ctx.addPath(cap)
                ctx.fillPath()
            }
        }

        // Colina nevada
        let hill = CGMutablePath()
        hill.move(to: CGPoint(x: 0, y: 0))
        hill.addLine(to: CGPoint(x: 0, y: H * 0.2))
        hill.addCurve(to: CGPoint(x: W, y: H * 0.16), control1: CGPoint(x: W * 0.35, y: H * 0.3), control2: CGPoint(x: W * 0.65, y: H * 0.1))
        hill.addLine(to: CGPoint(x: W, y: 0))
        hill.closeSubpath()
        ctx.addPath(hill)
        if let g = CGGradient(colorsSpace: cs, colors: [NSColor(hex: 0xEAF2FB).cgColor, NSColor(hex: 0xB9C9DE).cgColor] as CFArray, locations: [0, 1]) {
            ctx.saveGState(); ctx.clip()
            ctx.drawLinearGradient(g, start: CGPoint(x: 0, y: H * 0.3), end: .zero, options: [])
            ctx.restoreGState()
        }
        func hillY(_ x: CGFloat) -> CGFloat {
            let t = x / W
            let a = H * 0.2, b = H * 0.3, c = H * 0.1, d = H * 0.16
            let u = 1 - t
            return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
        }

        // Cabaña
        let cx = W * r(0.3, 0.7)
        let cy = hillY(cx) - 6 * k
        let cwid = 110 * k, chgt = 70 * k
        ctx.setFillColor(NSColor(hex: 0x5A3825).cgColor)
        ctx.fill(CGRect(x: cx - cwid / 2, y: cy, width: cwid, height: chgt))
        ctx.setFillColor(NSColor(hex: 0x3A2418).cgColor)
        ctx.fill(CGRect(x: cx + cwid * 0.2, y: cy + chgt + 10 * k, width: 16 * k, height: 40 * k))
        let roof = CGMutablePath()
        roof.move(to: CGPoint(x: cx - cwid * 0.65, y: cy + chgt))
        roof.addLine(to: CGPoint(x: cx, y: cy + chgt + 58 * k))
        roof.addLine(to: CGPoint(x: cx + cwid * 0.65, y: cy + chgt))
        roof.closeSubpath()
        ctx.addPath(roof)
        ctx.setFillColor(NSColor(hex: 0xF4F8FD).cgColor)
        ctx.fillPath()
        let win = CGPoint(x: cx - cwid * 0.18, y: cy + chgt * 0.45)
        if let g = CGGradient(colorsSpace: cs, colors: [NSColor(hex: 0xFFC861, alpha: 0.55).cgColor, NSColor(hex: 0xFFC861, alpha: 0).cgColor] as CFArray, locations: [0, 1]) {
            ctx.drawRadialGradient(g, startCenter: win, startRadius: 0, endCenter: win, endRadius: 90 * k, options: [])
        }
        ctx.setFillColor(NSColor(hex: 0xFFD27A).cgColor)
        ctx.fill(CGRect(x: win.x - 12 * k, y: win.y - 12 * k, width: 24 * k, height: 24 * k))
        ctx.setFillColor(NSColor(hex: 0x2A1A10).cgColor)
        ctx.fill(CGRect(x: cx + cwid * 0.12, y: cy, width: 22 * k, height: 40 * k))
        for i in 0..<5 {
            let p = CGPoint(x: cx + cwid * 0.2 + 8 * k + CGFloat(i) * 9 * k, y: cy + chgt + 60 * k + CGFloat(i) * 26 * k)
            let s = (14 + CGFloat(i) * 7) * k
            ctx.setFillColor(NSColor.white.withAlphaComponent(0.35 - CGFloat(i) * 0.05).cgColor)
            ctx.fillEllipse(in: CGRect(x: p.x - s / 2, y: p.y - s / 2, width: s, height: s))
        }

        // Pinos
        let count = Int(r(10, 18))
        for _ in 0..<count {
            var x = r(0, W)
            if abs(x - cx) < cwid { x += cwid * 1.4 * (x < cx ? -1 : 1) }
            let base = hillY(x) - r(4, 20) * k
            let s = r(0.6, 1.3) * k
            for tier in 0..<3 {
                let w = (70 - CGFloat(tier) * 16) * s, y0 = base + 18 * s + CGFloat(tier) * 34 * s
                let p = CGMutablePath()
                p.move(to: CGPoint(x: x - w / 2, y: y0))
                p.addLine(to: CGPoint(x: x, y: y0 + 60 * s))
                p.addLine(to: CGPoint(x: x + w / 2, y: y0))
                p.closeSubpath()
                ctx.addPath(p)
                ctx.setFillColor(NSColor(hex: 0x0F2A1E).cgColor)
                ctx.fillPath()
                ctx.setFillColor(NSColor.white.withAlphaComponent(0.85).cgColor)
                ctx.fill(CGRect(x: x - w * 0.42, y: y0, width: w * 0.84, height: 3 * s))
            }
            ctx.setFillColor(NSColor(hex: 0x3A2418).cgColor)
            ctx.fill(CGRect(x: x - 5 * s, y: base, width: 10 * s, height: 20 * s))
        }

        // Copos en primer plano
        for _ in 0..<Int(380 * W / 2880) {
            let s = r(1.5, 5) * k
            ctx.setFillColor(NSColor.white.withAlphaComponent(r(0.4, 0.9)).cgColor)
            ctx.fillEllipse(in: CGRect(x: r(0, W), y: r(0, H), width: s, height: s))
        }
        return ctx.makeImage()
    }
}

/// Avisa si hay una versión nueva (lee version.json de la landing).
enum Updater {
    struct Info: Decodable { let version: String; let url: String }

    static func check(silent: Bool) {
        URLSession.shared.dataTask(with: Config.versionURL) { data, _, _ in
            let info = data.flatMap { try? JSONDecoder().decode(Info.self, from: $0) }
            DispatchQueue.main.async {
                guard let info else {
                    if !silent { alert("No se pudo revisar", "Revisa tu conexión a internet e inténtalo de nuevo.") }
                    return
                }
                if isNewer(info.version, than: Config.version) {
                    NSApp.activate(ignoringOtherApps: true)
                    let a = NSAlert()
                    a.messageText = "Hay una versión nueva de Copito (\(info.version))"
                    a.informativeText = "Tienes la \(Config.version). ¿Quieres descargarla?"
                    a.addButton(withTitle: "Descargar")
                    a.addButton(withTitle: "Ahora no")
                    if a.runModal() == .alertFirstButtonReturn, let url = URL(string: info.url) {
                        NSWorkspace.shared.open(url)
                    }
                } else if !silent {
                    alert("Estás al día", "Tienes la versión más reciente (\(Config.version)).")
                }
            }
        }.resume()
    }

    static func isNewer(_ a: String, than b: String) -> Bool {
        let x = a.split(separator: ".").map { Int($0) ?? 0 }, y = b.split(separator: ".").map { Int($0) ?? 0 }
        for i in 0..<max(x.count, y.count) {
            let p = i < x.count ? x[i] : 0, q = i < y.count ? y[i] : 0
            if p != q { return p > q }
        }
        return false
    }

    static func alert(_ title: String, _ text: String) {
        NSApp.activate(ignoringOtherApps: true)
        let a = NSAlert()
        a.messageText = title
        a.informativeText = text
        a.runModal()
    }
}
