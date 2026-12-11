import AppKit
import SpriteKit

private let cw: CGFloat = 3        // ancho de cada columna de nieve, en puntos
private let groundID = -1          // el "piso" (borde inferior de la pantalla / Dock)

// MARK: - Montón de nieve sobre un borde (ventana o piso)

final class Pile {
    var edgeY: CGFloat
    var minX: CGFloat
    var heights: [CGFloat]
    var segments: [(CGFloat, CGFloat)] = []   // tramos visibles (no tapados por otras ventanas)
    let maxHeight: CGFloat
    let node = SKShapeNode()
    var dirty = true
    var catchChance: Double = 1   // la ventana de adelante atrapa más nieve que las de atrás
    private var seeds: [CGFloat]

    init(edgeY: CGFloat, minX: CGFloat, width: CGFloat, maxHeight: CGFloat, color: NSColor) {
        self.edgeY = edgeY
        self.minX = minX
        self.maxHeight = maxHeight
        let n = max(1, Int(width / cw))
        heights = Array(repeating: 0, count: n)
        seeds = (0..<n).map { _ in CGFloat.r(0.45, 1) }
        node.fillColor = color
        // Borde azulado: la nieve blanca se distingue aunque caiga sobre una ventana blanca.
        node.strokeColor = color.blended(withFraction: 0.45, of: NSColor(hex: 0x4A6A90)) ?? color
        node.lineWidth = 1.2
        node.isAntialiased = true
    }

    var width: CGFloat { CGFloat(heights.count) * cw }
    var total: CGFloat { heights.reduce(0, +) }

    func visible(_ x: CGFloat) -> Bool { segments.contains { x >= $0.0 && x <= $0.1 } }

    func reset(edgeY: CGFloat, minX: CGFloat, width: CGFloat) {
        self.edgeY = edgeY
        self.minX = minX
        let n = max(1, Int(width / cw))
        heights = Array(repeating: 0, count: n)
        seeds = (0..<n).map { _ in CGFloat.r(0.45, 1) }
        dirty = true
    }

    /// Agrega nieve; el copo rueda hacia el vecino más bajo para que el montón quede natural.
    func add(at x: CGFloat, _ amount: CGFloat) {
        var c = Int((x - minX) / cw)
        guard c >= 0, c < heights.count else { return }
        for _ in 0..<8 {
            let h = heights[c]
            let l = c > 0 ? heights[c - 1] : .infinity
            let r = c < heights.count - 1 ? heights[c + 1] : .infinity
            if l < h - 1.1 && l <= r { c -= 1 } else if r < h - 1.1 { c += 1 } else { break }
        }
        heights[c] = min(maxHeight, heights[c] + amount)
        dirty = true
    }

    func clear(from c0: Int = 0, to c1: Int? = nil) {
        let end = min(heights.count - 1, c1 ?? heights.count - 1)
        guard c0 <= end else { return }
        for i in max(0, c0)...end { heights[i] = 0 }
        dirty = true
    }

    func rebuild(icicles: Bool) {
        let p = CGMutablePath()
        for (a, b) in segments {
            let c0 = max(0, Int(floor((a - minX) / cw)))
            let c1 = min(heights.count - 1, Int(floor((b - minX) / cw)))
            guard c1 > c0, heights[c0...c1].contains(where: { $0 > 0.4 }) else { continue }
            p.move(to: CGPoint(x: minX + CGFloat(c0) * cw, y: edgeY))
            for c in c0...c1 {
                let h = (heights[max(c0, c - 1)] + heights[c] * 2 + heights[min(c1, c + 1)]) / 4
                p.addLine(to: CGPoint(x: minX + (CGFloat(c) + 0.5) * cw, y: edgeY + h))
            }
            p.addLine(to: CGPoint(x: minX + CGFloat(c1 + 1) * cw, y: edgeY))
            p.closeSubpath()
            if icicles {
                var c = c0 + 2
                while c < c1 - 1 {
                    if heights[c] > 8 {
                        let len = min(16, (heights[c] - 7) * 1.8) * seeds[c]
                        let x = minX + CGFloat(c) * cw
                        p.move(to: CGPoint(x: x - 2.2, y: edgeY + 0.5))
                        p.addLine(to: CGPoint(x: x, y: edgeY - len))
                        p.addLine(to: CGPoint(x: x + 2.2, y: edgeY + 0.5))
                        p.closeSubpath()
                    }
                    c += 5
                }
            }
        }
        node.path = p
        dirty = false
    }
}

// MARK: - Partícula

struct Particle {
    let node: SKSpriteNode
    var vx: CGFloat = 0
    var vy: CGFloat = 0
    var phase: CGFloat = 0
    var spin: CGFloat = 0
    var size: CGFloat = 4
}

// MARK: - Escena de una pantalla

final class WeatherScene: SKScene {
    let screenFrame: CGRect
    let isMain: Bool
    var lowPower = false
    /// Altura del Dock (si está abajo): ahí se paran los muñecos, el árbol y el tren, sin tapar los íconos.
    let shelfY: CGFloat

    private var particles: [Particle] = []
    private var piles: [Int: Pile] = [:]
    private let pileLayer = SKNode(), lightLayer = SKNode(), decoLayer = SKNode()
    private let particleLayer = SKNode(), fxLayer = SKNode()
    private var weather: Weather = .nieve
    private var lastTime: TimeInterval = 0
    private var nextEvent: TimeInterval = -1
    private var lastPileDraw: TimeInterval = 0
    private var lightsSignature = ""
    private var chunks = 0
    private var filled = false

    init(screen: NSScreen, isMain: Bool) {
        screenFrame = screen.frame
        self.isMain = isMain
        let dock = screen.visibleFrame.minY - screen.frame.minY
        shelfY = (dock > 8 && dock < 160) ? dock - 2 : 4
        super.init(size: screen.frame.size)
        backgroundColor = .clear
        scaleMode = .resizeFill
        anchorPoint = .zero
        for (i, layer) in [pileLayer, lightLayer, decoLayer, particleLayer, fxLayer].enumerated() {
            layer.zPosition = CGFloat(i) * 10
            addChild(layer)
        }
    }

    required init?(coder: NSCoder) { fatalError("no se usa") }

    override func didMove(to view: SKView) {
        apply(weather: AppSettings.shared.weather)
        rebuildDecorations()
    }

    // MARK: clima

    func apply(weather w: Weather) {
        weather = w
        particles.forEach { $0.node.removeFromParent() }
        particles.removeAll()
        filled = false
        fxLayer.removeAllChildren()
        chunks = 0
        for p in piles.values {
            p.node.run(.sequence([.fadeOut(withDuration: 1.2), .removeFromParent()]))
        }
        piles.removeAll()
        lightsSignature = ""
        decoLayer.children.filter { $0.name == "farol" }.forEach { $0.removeFromParent() }
        if w.acumula {
            let g = makePile(edgeY: 0, minX: 0, width: size.width, maxHeight: 22)
            g.segments = [(0, size.width)]
            piles[groundID] = g
        }
        if w == .velitas {
            var x: CGFloat = 46
            var i = 0
            while x < size.width - 30 {
                let f = Deco.farol(color: Deco.bombillos[i % Deco.bombillos.count])
                f.position = CGPoint(x: x, y: 2)
                decoLayer.addChild(f)
                x += 88; i += 1
            }
        }
        nextEvent = -1
    }

    private var pileColor: NSColor {
        switch weather {
        case .hojas: return NSColor(hex: 0xB86A2B)
        case .sakura: return NSColor(hex: 0xF6C3D7)
        default: return NSColor(hex: 0xFAFCFF)
        }
    }

    private func makePile(edgeY: CGFloat, minX: CGFloat, width: CGFloat, maxHeight: CGFloat) -> Pile {
        let p = Pile(edgeY: edgeY, minX: minX, width: width, maxHeight: maxHeight, color: pileColor)
        pileLayer.addChild(p.node)
        return p
    }

    private var targetCount: Int {
        let base: Double
        switch weather {
        case .nieve: base = 420
        case .hojas: base = 70
        case .lluvia: base = 380
        case .sakura: base = 110
        case .luciernagas: base = 55
        case .estrellas: base = 90
        case .velitas: base = 45
        case .fuegos: base = 0
        }
        let widthFactor = min(1.6, max(0.6, Double(size.width) / 1600))
        return Int(base * (0.15 + AppSettings.shared.amount * 1.1) * (lowPower ? 0.55 : 1) * widthFactor)
    }

    private func spawn() -> Particle {
        let node = SKSpriteNode(texture: Textures.flake)
        var p = Particle(node: node)
        switch weather {
        case .nieve:
            p.size = .r(2.5, 7)
            node.alpha = .r(0.7, 1)
        case .hojas:
            node.texture = Textures.leaf
            p.size = .r(12, 20)
            node.color = [NSColor(hex: 0xD35400), NSColor(hex: 0xE67E22), NSColor(hex: 0xC0392B), NSColor(hex: 0xF1C40F), NSColor(hex: 0x8D5524)].randomElement()!
            node.colorBlendFactor = 1
            p.spin = .r(-2.5, 2.5)
        case .lluvia:
            node.texture = Textures.raindrop
            node.alpha = .r(0.35, 0.7)
        case .sakura:
            node.texture = Textures.petal
            p.size = .r(9, 14)
            node.color = [NSColor(hex: 0xFFC0D9), NSColor(hex: 0xFFB7CE), NSColor(hex: 0xFADADD), NSColor(hex: 0xF8A5C2)].randomElement()!
            node.colorBlendFactor = 1
            p.spin = .r(-2, 2)
        case .luciernagas:
            node.texture = Textures.glow
            p.size = .r(8, 15)
            node.color = NSColor(hex: 0xD8FF6A)
            node.colorBlendFactor = 1
            node.blendMode = .add
            p.spin = .r(0, 6)
        case .estrellas:
            node.texture = Textures.glow
            p.size = .r(4, 9)
            node.color = NSColor(hex: 0xFFE9A8)
            node.colorBlendFactor = 1
            node.blendMode = .add
        case .velitas:
            node.texture = Textures.glow
            p.size = .r(5, 10)
            node.color = NSColor(hex: 0xFFA845)
            node.colorBlendFactor = 1
            node.blendMode = .add
        case .fuegos:
            break
        }
        node.size = weather == .lluvia ? CGSize(width: 1.6, height: .r(16, 28)) : CGSize(width: p.size, height: p.size)
        p.phase = .r(0, .pi * 2)
        reset(&p, initial: true)
        particleLayer.addChild(node)
        return p
    }

    private func reset(_ p: inout Particle, initial: Bool) {
        let w = size.width, h = size.height
        let x = CGFloat.r(-60, w + 60)
        switch weather {
        case .luciernagas:
            p.node.position = CGPoint(x: .r(0, w), y: .r(0, h * 0.8))
            p.vx = .r(-20, 20); p.vy = .r(-20, 20)
        case .velitas:
            p.node.position = CGPoint(x: x, y: initial ? .r(0, h * 0.5) : -10)
            p.vy = .r(20, 45)
        default:
            let y = initial ? CGFloat.r(0, h) : h + .r(5, 60)
            p.node.position = CGPoint(x: x, y: y)
            switch weather {
            case .nieve: p.vy = -CGFloat.r(28, 70) * (0.6 + p.size / 10)
            case .hojas: p.vy = -CGFloat.r(45, 85)
            case .lluvia: p.vy = -CGFloat.r(650, 950)
            case .sakura: p.vy = -CGFloat.r(25, 50)
            case .estrellas: p.vy = -CGFloat.r(15, 35)
            default: p.vy = -40
            }
        }
    }

    // MARK: bucle

    override func update(_ currentTime: TimeInterval) {
        let dt = CGFloat(lastTime == 0 ? 1.0 / 60 : min(0.05, currentTime - lastTime))
        lastTime = currentTime
        let s = AppSettings.shared
        let wind = CGFloat(s.wind)
        let w = size.width, h = size.height

        let target = targetCount
        var added = 0
        while particles.count < target && (added < 12 || !filled) {
            particles.append(spawn()); added += 1
        }
        filled = true
        while particles.count > target { particles.removeLast().node.removeFromParent() }

        let sway: CGFloat = weather == .nieve ? 14 : 38
        let windF: CGFloat = weather == .lluvia ? 220 : (weather == .nieve ? 70 : 90)
        let accumulate = weather.acumula

        for i in particles.indices {
            var p = particles[i]
            var pos = p.node.position
            p.phase += dt
            switch weather {
            case .luciernagas:
                p.vx = max(-28, min(28, p.vx + .r(-40, 40) * dt))
                p.vy = max(-28, min(28, p.vy + .r(-40, 40) * dt))
                pos.x += (p.vx + wind * 10) * dt
                pos.y += p.vy * dt
                if pos.x < -20 { pos.x = w + 10 } else if pos.x > w + 20 { pos.x = -10 }
                if pos.y < 0 { p.vy = abs(p.vy) } else if pos.y > h * 0.85 { p.vy = -abs(p.vy) }
                p.node.alpha = 0.25 + 0.75 * abs(sin(p.phase * 1.3 + p.spin))
            case .velitas:
                pos.y += p.vy * dt
                pos.x += (sin(p.phase * 2) * 12 + wind * 25) * dt
                p.node.alpha = max(0, 1 - pos.y / (h * 0.55))
                if pos.y > h * 0.55 { reset(&p, initial: false); particles[i] = p; continue }
            default:
                let nx = pos.x + (p.vx + wind * windF + (weather == .lluvia ? 0 : sin(p.phase * 1.6 + p.spin) * sway)) * dt
                let ny = pos.y + p.vy * dt
                if accumulate && land(x: nx, from: pos.y, to: ny, size: p.size) {
                    reset(&p, initial: false); particles[i] = p; continue
                }
                pos = CGPoint(x: nx, y: ny)
                if weather == .lluvia {
                    p.node.zRotation = atan2(p.vy, wind * windF) + .pi / 2
                } else if p.spin != 0 {
                    p.node.zRotation += p.spin * dt
                }
                if pos.y < -30 || pos.x < -90 || pos.x > w + 90 {
                    reset(&p, initial: false); particles[i] = p; continue
                }
            }
            p.node.position = pos
            particles[i] = p
        }

        events(currentTime)

        if currentTime - lastPileDraw > 0.08 {
            lastPileDraw = currentTime
            let icicles = weather == .nieve && s.carambanos
            for p in piles.values where p.dirty { p.rebuild(icicles: icicles) }
        }
    }

    private func land(x: CGFloat, from y0: CGFloat, to y1: CGFloat, size sz: CGFloat) -> Bool {
        for (id, pile) in piles {
            guard x >= pile.minX, x < pile.minX + pile.width else { continue }
            let c = Int((x - pile.minX) / cw)
            guard c >= 0, c < pile.heights.count else { continue }
            let surface = pile.edgeY + pile.heights[c]
            guard y0 >= surface - 0.5, y1 < surface, pile.visible(x) else { continue }
            if Double.random(in: 0...1) > pile.catchChance { continue }
            pile.add(at: x, weather == .nieve ? sz * 0.28 : sz * 0.13)
            return true
        }
        return false
    }

    // MARK: ventanas

    /// Recibe las ventanas (de adelante hacia atrás). Devuelve true si una app ocupa la pantalla completa.
    @discardableResult
    func updateSurfaces(_ windows: [TrackedWindow]) -> Bool {
        let s = AppSettings.shared
        let w = size.width, h = size.height
        var fullscreen = false
        var front: [CGRect] = []
        var seen = Set<Int>()
        var lightEntries: [(CGFloat, [(CGFloat, CGFloat)])] = []

        for (index, win) in windows.enumerated() {
            let r = win.frame.offsetBy(dx: -screenFrame.minX, dy: -screenFrame.minY)
            defer { front.append(r) }
            guard r.maxX > 0, r.minX < w, r.maxY > 0, r.minY < h else { continue }
            if index == 0 && r.minX <= 1 && r.minY <= 1 && r.maxX >= w - 1 && r.maxY >= h - 1 { fullscreen = true }
            let top = r.maxY
            guard top > 30, top <= h else { continue }

            var segs: [(CGFloat, CGFloat)] = [(max(0, r.minX), min(w, r.maxX))]
            for f in front where f.minY < top + 16 && f.maxY > top - 1 {
                segs = Self.subtract(segs, f.minX, f.maxX)
            }
            segs = segs.filter { $0.1 - $0.0 > 6 }
            if !segs.isEmpty { lightEntries.append((top, segs)) }

            guard weather.acumula, s.acumularEnVentanas else { continue }
            seen.insert(win.id)
            if let pile = piles[win.id] {
                if abs(pile.edgeY - top) > 0.5 || abs(pile.minX - r.minX) > 0.5 {
                    spill(pile)
                    pile.reset(edgeY: top, minX: r.minX, width: r.width)
                } else if pile.heights.count != max(1, Int(r.width / cw)) {
                    pile.reset(edgeY: top, minX: r.minX, width: r.width)
                }
                if !Self.same(pile.segments, segs) { pile.segments = segs; pile.dirty = true }
                pile.catchChance = index == 0 ? 0.8 : 0.4
            } else {
                let pile = makePile(edgeY: top, minX: r.minX, width: r.width, maxHeight: 14)
                pile.segments = segs
                pile.catchChance = index == 0 ? 0.8 : 0.4
                piles[win.id] = pile
            }
        }
        for (id, pile) in piles where id != groundID && !seen.contains(id) {
            spill(pile)
            pile.node.removeFromParent()
            piles[id] = nil
        }
        updateLights(lightEntries)
        return fullscreen
    }

    static func subtract(_ segs: [(CGFloat, CGFloat)], _ a: CGFloat, _ b: CGFloat) -> [(CGFloat, CGFloat)] {
        var out: [(CGFloat, CGFloat)] = []
        for (s0, s1) in segs {
            if b <= s0 || a >= s1 { out.append((s0, s1)); continue }
            if a > s0 { out.append((s0, a)) }
            if b < s1 { out.append((b, s1)) }
        }
        return out
    }

    static func same(_ a: [(CGFloat, CGFloat)], _ b: [(CGFloat, CGFloat)]) -> Bool {
        guard a.count == b.count else { return false }
        for (x, y) in zip(a, b) where abs(x.0 - y.0) > 0.5 || abs(x.1 - y.1) > 0.5 { return false }
        return true
    }

    /// La nieve se cae de una ventana que se mueve o se cierra.
    private func spill(_ pile: Pile) {
        guard pile.total > 4 else { return }
        var c = 0
        while c < pile.heights.count && chunks < 140 {
            let hh = pile.heights[c]
            let x = pile.minX + CGFloat(c) * cw
            if hh > 1.5 && pile.visible(x) {
                let n = SKSpriteNode(texture: Textures.flake)
                let sz = min(14, 3 + hh * 0.7)
                n.size = CGSize(width: sz, height: sz)
                if weather != .nieve { n.texture = Textures.glow; n.color = pileColor; n.colorBlendFactor = 1 }
                n.position = CGPoint(x: x, y: pile.edgeY + hh / 2)
                let fall = pile.edgeY + 40
                let dur = Double(sqrt(2 * fall / 900)) + .random(in: 0...0.3)
                let move = SKAction.moveBy(x: .r(-25, 25), y: -fall - 20, duration: dur)
                move.timingMode = .easeIn
                n.run(.sequence([
                    .group([move, .sequence([.wait(forDuration: dur * 0.6), .fadeOut(withDuration: dur * 0.4)])]),
                    .run { [weak self] in self?.chunks -= 1 },
                    .removeFromParent()
                ]))
                fxLayer.addChild(n)
                chunks += 1
            }
            c += 4
        }
    }

    // MARK: luces entre ventanas (Plus)

    private func updateLights(_ entries: [(CGFloat, [(CGFloat, CGFloat)])]) {
        let s = AppSettings.shared
        guard s.lucesEnVentanas, s.isPlus else {
            if !lightLayer.children.isEmpty { lightLayer.removeAllChildren() }
            lightsSignature = ""
            return
        }
        let use = Array(entries.prefix(4))
        let sig = use.map { e in "\(Int(e.0)):" + e.1.map { "\(Int($0.0))-\(Int($0.1))" }.joined(separator: ",") }.joined(separator: "|")
        guard sig != lightsSignature else { return }
        lightsSignature = sig
        lightLayer.removeAllChildren()
        let spacing: CGFloat = 34
        for (y, segs) in use {
            for (a, b) in segs where b - a > 80 {
                let count = Int((b - a - 20) / spacing)
                guard count > 0 else { continue }
                let wire = CGMutablePath()
                wire.move(to: CGPoint(x: a + 10, y: y - 2))
                for k in 1...count {
                    let x = a + 10 + CGFloat(k) * spacing
                    wire.addQuadCurve(to: CGPoint(x: x, y: y - 2), control: CGPoint(x: x - spacing / 2, y: y - 11))
                    let bulbPos = CGPoint(x: x - spacing / 2, y: y - 7.5)
                    let color = Deco.bombillos[k % Deco.bombillos.count]
                    let g = Deco.glow(color, size: 16)
                    g.position = bulbPos
                    Deco.twinkle(g, low: 0.35)
                    lightLayer.addChild(g)
                    lightLayer.addChild(Deco.circle(2.4, color, at: bulbPos))
                }
                let node = SKShapeNode(path: wire)
                node.strokeColor = NSColor(hex: 0x1F3A2A)
                node.lineWidth = 1.2
                node.fillColor = .clear
                node.zPosition = -1
                lightLayer.addChild(node)
            }
        }
    }

    // MARK: decoración

    func rebuildDecorations() {
        guard isMain else { return }
        decoLayer.children.filter { $0.name == "snowman" || $0.name == "tree" }.forEach { $0.removeFromParent() }
        let s = AppSettings.shared
        for c in s.snowmen {
            let n = Deco.snowman(c)
            n.position = CGPoint(x: CGFloat(c.x) * size.width, y: shelfY)
            decoLayer.addChild(n)
        }
        if let t = s.tree {
            let n = Deco.tree(t)
            n.position = CGPoint(x: CGFloat(t.x) * size.width, y: shelfY - 2)
            decoLayer.addChild(n)
        }
    }

    func dropGift() {
        guard decoLayer.children.filter({ $0.name == "gift" }).count < 6 else { return }
        let g = Deco.giftBox(color: Deco.bufandas.randomElement()!)
        g.position = CGPoint(x: size.width / 2 + .r(-60, 60), y: shelfY)
        g.setScale(0)
        g.run(.sequence([.scale(to: 1.15, duration: 0.2), .scale(to: 1, duration: 0.1)]))
        decoLayer.addChild(g)
    }

    // MARK: acciones

    func shakeOff() {
        for (id, pile) in piles where id != groundID {
            spill(pile)
            pile.clear()
        }
    }

    func plough() {
        let n = SKNode()
        n.addChild(Deco.rect(46, 20, NSColor(hex: 0xF4B400), corner: 4, at: CGPoint(x: 0, y: 18)))
        n.addChild(Deco.rect(20, 16, NSColor(hex: 0xF4B400), corner: 3, at: CGPoint(x: -6, y: 36)))
        n.addChild(Deco.rect(12, 9, NSColor(hex: 0xBFE6FF), corner: 2, at: CGPoint(x: -6, y: 37)))
        n.addChild(Deco.shape([CGPoint(x: 23, y: 4), CGPoint(x: 36, y: 0), CGPoint(x: 36, y: 30), CGPoint(x: 23, y: 24)], NSColor(hex: 0xE67E22)))
        n.addChild(Deco.circle(7, NSColor(hex: 0x2B2B33), at: CGPoint(x: -12, y: 8)))
        n.addChild(Deco.circle(7, NSColor(hex: 0x2B2B33), at: CGPoint(x: 12, y: 8)))
        let beacon = Deco.glow(NSColor(hex: 0xFF8A00), size: 18)
        beacon.position = CGPoint(x: -6, y: 47)
        beacon.run(.repeatForever(.sequence([.fadeAlpha(to: 0.2, duration: 0.3), .fadeAlpha(to: 1, duration: 0.3)])))
        n.addChild(beacon)
        let startX: CGFloat = -60, endX = size.width + 60
        n.position = CGPoint(x: startX, y: 0)
        decoLayer.addChild(n)
        let duration = Double((endX - startX) / 260)
        var lastCol = 0
        let clear = SKAction.customAction(withDuration: duration) { [weak self] _, t in
            guard let self, let ground = self.piles[groundID] else { return }
            let x = startX + (endX - startX) * t / CGFloat(duration) + 36
            let col = Int(x / cw)
            if col > lastCol {
                ground.clear(from: lastCol, to: col)
                lastCol = col
            }
        }
        n.run(.sequence([.group([.moveTo(x: endX, duration: duration), clear]), .removeFromParent()]))
    }

    func throwSnowball(to target: CGPoint) {
        let fromLeft = Bool.random()
        let start = CGPoint(x: fromLeft ? -20 : size.width + 20, y: .r(40, 160))
        let control = CGPoint(x: (start.x + target.x) / 2, y: max(start.y, target.y) + .r(120, 220))
        let path = CGMutablePath()
        path.move(to: start)
        path.addQuadCurve(to: target, control: control)
        let ball = Deco.circle(7, Deco.nieve, stroke: Deco.bordeNieve)
        ball.position = start
        fxLayer.addChild(ball)
        ball.run(.sequence([.follow(path, asOffset: false, orientToPath: false, duration: 0.6),
                            .run { [weak self] in self?.splat(at: target) },
                            .removeFromParent()]))
    }

    private func splat(at p: CGPoint) {
        let mark = SKNode()
        for _ in 0..<6 {
            mark.addChild(Deco.circle(.r(4, 9), Deco.nieve, at: CGPoint(x: .r(-9, 9), y: .r(-7, 7))))
        }
        mark.position = p
        fxLayer.addChild(mark)
        mark.run(.sequence([.wait(forDuration: 2.2), .fadeOut(withDuration: 0.8), .removeFromParent()]))
        for i in 0..<12 {
            let a = CGFloat(i) / 12 * .pi * 2
            let f = SKSpriteNode(texture: Textures.flake)
            f.size = CGSize(width: 5, height: 5)
            f.position = p
            fxLayer.addChild(f)
            let move = SKAction.moveBy(x: cos(a) * .r(18, 40), y: sin(a) * .r(18, 40) - 10, duration: 0.45)
            move.timingMode = .easeOut
            f.run(.sequence([.group([move, .fadeOut(withDuration: 0.45)]), .removeFromParent()]))
        }
        for snowman in decoLayer.children where snowman.name == "snowman" {
            if snowman.calculateAccumulatedFrame().insetBy(dx: -10, dy: -10).contains(p) {
                snowman.run(.sequence([.rotate(byAngle: 0.25, duration: 0.08), .rotate(byAngle: -0.4, duration: 0.12), .rotate(toAngle: 0, duration: 0.2)]))
            }
        }
        if let ground = piles[groundID], p.y < 40 {
            for dx in stride(from: -10 as CGFloat, through: 10, by: 3) { ground.add(at: p.x + dx, 0.8) }
        }
    }

    func runTrain(_ gift: GiftPayload, completion: @escaping (GiftPayload) -> Void) {
        let t = Deco.train(gift)
        let node = t.node
        node.position = CGPoint(x: size.width + 40, y: shelfY)
        node.zPosition = 5
        decoLayer.addChild(node)
        let startWheels = { t.wheels.forEach { $0.run(.repeatForever(.rotate(byAngle: .pi * 2, duration: 0.6)), withKey: "roll") } }
        let stopWheels = { t.wheels.forEach { $0.removeAction(forKey: "roll") } }
        let smoke = SKAction.repeatForever(.sequence([.run { [weak self, weak node] in
            guard let self, let node else { return }
            let puff = Deco.circle(.r(5, 8), NSColor.white.withAlphaComponent(0.85))
            puff.position = CGPoint(x: node.position.x + t.chimney.x, y: node.position.y + t.chimney.y)
            self.fxLayer.addChild(puff)
            let rise = SKAction.moveBy(x: .r(10, 34), y: .r(40, 70), duration: 1.4)
            rise.timingMode = .easeOut
            puff.run(.sequence([.group([rise, .scale(to: 2.4, duration: 1.4), .fadeOut(withDuration: 1.4)]), .removeFromParent()]))
        }, .wait(forDuration: 0.22)]))
        startWheels()
        node.run(smoke, withKey: "smoke")
        let enter = SKAction.moveTo(x: size.width / 2 - 110, duration: 4.5)
        enter.timingMode = .easeOut
        let leave = SKAction.moveTo(x: -280, duration: 4.5)
        leave.timingMode = .easeIn
        node.run(.sequence([
            enter,
            .run {
                stopWheels()
                node.removeAction(forKey: "smoke")
                NSSound(named: "Glass")?.play()
                t.card.run(.sequence([.scale(to: 1.1, duration: 0.25), .scale(to: 1, duration: 0.12)]))
            },
            .wait(forDuration: 11),
            .run {
                t.card.run(.scale(to: 0, duration: 0.2))
                startWheels()
                node.run(smoke, withKey: "smoke")
            },
            leave,
            .run { completion(gift) },
            .removeFromParent()
        ]))
    }

    // MARK: efectos especiales

    private func events(_ now: TimeInterval) {
        if nextEvent < 0 { nextEvent = now + 2; return }
        guard now >= nextEvent else { return }
        let slow: Double = lowPower ? 2 : 1
        switch weather {
        case .lluvia:
            lightning()
            nextEvent = now + .random(in: 6...16)
        case .estrellas:
            shootingStar()
            nextEvent = now + .random(in: 0.9...2.6) * slow
        case .fuegos:
            firework()
            nextEvent = now + .random(in: 0.6...1.6) * slow
        default:
            nextEvent = now + 3600
        }
    }

    private func lightning() {
        let flash = SKSpriteNode(color: .white, size: size)
        flash.anchorPoint = .zero
        flash.alpha = 0
        fxLayer.addChild(flash)
        let seq = SKAction.sequence([.fadeAlpha(to: 0.22, duration: 0.04), .fadeAlpha(to: 0, duration: 0.08),
                                     .fadeAlpha(to: 0.15, duration: 0.04), .fadeAlpha(to: 0, duration: 0.5), .removeFromParent()])
        flash.run(seq)
        let bolt = CGMutablePath()
        var p = CGPoint(x: .r(size.width * 0.1, size.width * 0.9), y: size.height)
        bolt.move(to: p)
        while p.y > size.height * 0.35 {
            p = CGPoint(x: p.x + .r(-40, 40), y: p.y - .r(30, 70))
            bolt.addLine(to: p)
        }
        let b = SKShapeNode(path: bolt)
        b.strokeColor = NSColor(hex: 0xEAF2FF)
        b.lineWidth = 2.5
        b.glowWidth = 5
        b.alpha = 0
        fxLayer.addChild(b)
        b.run(seq)
    }

    private func shootingStar() {
        let s = SKSpriteNode(texture: Textures.streak)
        s.size = CGSize(width: 140, height: 3)
        let angle = CGFloat.pi + .r(0.25, 0.55)
        s.zRotation = angle
        s.position = CGPoint(x: .r(size.width * 0.25, size.width * 1.05), y: .r(size.height * 0.6, size.height * 0.95))
        s.alpha = 0
        s.blendMode = .add
        fxLayer.addChild(s)
        s.run(.sequence([
            .group([.moveBy(x: cos(angle) * 560, y: sin(angle) * 560, duration: 0.9),
                    .sequence([.fadeIn(withDuration: 0.1), .wait(forDuration: 0.5), .fadeOut(withDuration: 0.3)])]),
            .removeFromParent()
        ]))
    }

    private func firework() {
        let x = CGFloat.r(0.1, 0.9) * size.width
        let peak = CGFloat.r(0.5, 0.85) * size.height
        let rocket = Deco.glow(NSColor(hex: 0xFFE3A3), size: 9)
        rocket.position = CGPoint(x: x, y: -10)
        fxLayer.addChild(rocket)
        let rise = SKAction.moveTo(y: peak, duration: 1.1)
        rise.timingMode = .easeOut
        rocket.run(.sequence([rise, .run { [weak self] in self?.burst(at: CGPoint(x: x, y: peak)) }, .removeFromParent()]))
    }

    private func burst(at c: CGPoint) {
        let hue = CGFloat.r(0, 1)
        let colors = [NSColor(hue: hue, saturation: 0.8, brightness: 1, alpha: 1),
                      NSColor(hue: (hue + 0.12).truncatingRemainder(dividingBy: 1), saturation: 0.6, brightness: 1, alpha: 1)]
        let flash = Deco.glow(colors[0], size: 130)
        flash.position = c
        flash.alpha = 0.6
        fxLayer.addChild(flash)
        flash.run(.sequence([.fadeOut(withDuration: 0.4), .removeFromParent()]))
        let count = lowPower ? 26 : 46
        for i in 0..<count {
            let a = CGFloat(i) / CGFloat(count) * .pi * 2 + .r(-0.05, 0.05)
            let d = CGFloat.r(70, 140)
            let spark = Deco.glow(colors[i % 2], size: .r(6, 10))
            spark.position = c
            fxLayer.addChild(spark)
            let move = SKAction.moveBy(x: cos(a) * d, y: sin(a) * d, duration: 1.1)
            move.timingMode = .easeOut
            let fall = SKAction.moveBy(x: 0, y: -45, duration: 1.4)
            fall.timingMode = .easeIn
            spark.run(.sequence([.group([move, fall, .sequence([.wait(forDuration: 0.7), .fadeOut(withDuration: 0.8)])]), .removeFromParent()]))
        }
    }
}
