import AppKit
import SpriteKit

/// Muñecos, árbol, tren, faroles y luces, dibujados con formas simples (arte 100 % propio).
enum Deco {
    static let bufandas: [NSColor] = [NSColor(hex: 0xD62839), NSColor(hex: 0x1E8449), NSColor(hex: 0x2E86DE),
                                      NSColor(hex: 0xF4B400), NSColor(hex: 0x8E44AD)]
    static let bombillos: [NSColor] = [NSColor(hex: 0xFF4D4D), NSColor(hex: 0x4DFF88), NSColor(hex: 0xFFD24D),
                                       NSColor(hex: 0x4DB8FF), NSColor(hex: 0xFF7AE0)]
    static let nieve = NSColor(hex: 0xFBFDFF)
    static let bordeNieve = NSColor(hex: 0xC5D6EA)

    // MARK: piezas básicas

    static func circle(_ r: CGFloat, _ fill: NSColor, stroke: NSColor? = nil, at p: CGPoint = .zero) -> SKShapeNode {
        let n = SKShapeNode(circleOfRadius: r)
        n.fillColor = fill
        n.strokeColor = stroke ?? .clear
        n.lineWidth = stroke == nil ? 0 : 1
        n.position = p
        return n
    }

    static func rect(_ w: CGFloat, _ h: CGFloat, _ fill: NSColor, corner: CGFloat = 0, at p: CGPoint = .zero) -> SKShapeNode {
        let n = SKShapeNode(rect: CGRect(x: -w / 2, y: -h / 2, width: w, height: h), cornerRadius: corner)
        n.fillColor = fill
        n.strokeColor = .clear
        n.lineWidth = 0
        n.position = p
        return n
    }

    static func shape(_ points: [CGPoint], _ fill: NSColor, stroke: NSColor? = nil) -> SKShapeNode {
        let p = CGMutablePath()
        p.addLines(between: points)
        p.closeSubpath()
        let n = SKShapeNode(path: p)
        n.fillColor = fill
        n.strokeColor = stroke ?? .clear
        n.lineWidth = stroke == nil ? 0 : 1
        return n
    }

    static func line(_ points: [CGPoint], _ color: NSColor, width: CGFloat) -> SKShapeNode {
        let p = CGMutablePath()
        p.addLines(between: points)
        let n = SKShapeNode(path: p)
        n.strokeColor = color
        n.lineWidth = width
        n.lineCap = .round
        n.fillColor = .clear
        return n
    }

    static func glow(_ color: NSColor, size: CGFloat) -> SKSpriteNode {
        let s = SKSpriteNode(texture: Textures.glow)
        s.size = CGSize(width: size, height: size)
        s.color = color
        s.colorBlendFactor = 1
        s.blendMode = .add
        return s
    }

    static func twinkle(_ node: SKNode, low: CGFloat = 0.25) {
        let a = Double.random(in: 0.35...1.1), b = Double.random(in: 0.35...1.1)
        node.run(.sequence([.wait(forDuration: .random(in: 0...1.2)),
                            .repeatForever(.sequence([.fadeAlpha(to: low, duration: a), .fadeAlpha(to: 1, duration: b)]))]))
    }

    static func star(radius r: CGFloat, color: NSColor) -> SKShapeNode {
        var pts: [CGPoint] = []
        for i in 0..<10 {
            let ang = CGFloat(i) * .pi / 5 + .pi / 2
            let rr = i % 2 == 0 ? r : r * 0.45
            pts.append(CGPoint(x: cos(ang) * rr, y: sin(ang) * rr))
        }
        return shape(pts, color, stroke: NSColor(hex: 0xC99A1E))
    }

    // MARK: muñeco de nieve

    static func snowman(_ c: SnowmanConfig) -> SKNode {
        let n = SKNode()
        n.name = "snowman"
        let palo = NSColor(hex: 0x6E4B2A)
        n.addChild(line([CGPoint(x: -14, y: 64), CGPoint(x: -40, y: 84)], palo, width: 3))
        n.addChild(line([CGPoint(x: -32, y: 78), CGPoint(x: -38, y: 90)], palo, width: 2))
        n.addChild(line([CGPoint(x: 14, y: 64), CGPoint(x: 41, y: 80)], palo, width: 3))
        n.addChild(line([CGPoint(x: 33, y: 76), CGPoint(x: 42, y: 88)], palo, width: 2))
        n.addChild(circle(26, nieve, stroke: bordeNieve, at: CGPoint(x: 0, y: 24)))
        n.addChild(circle(19, nieve, stroke: bordeNieve, at: CGPoint(x: 0, y: 60)))
        let color = bufandas[abs(c.bufanda) % bufandas.count]
        let cola = rect(8, 18, color, corner: 3, at: CGPoint(x: 9, y: 66))
        cola.zRotation = 0.15
        n.addChild(cola)
        n.addChild(circle(14, nieve, stroke: bordeNieve, at: CGPoint(x: 0, y: 87)))
        n.addChild(rect(32, 7, color, corner: 3, at: CGPoint(x: 0, y: 75)))
        let carbon = NSColor(hex: 0x1B1B1F)
        n.addChild(circle(2, carbon, at: CGPoint(x: -5, y: 91)))
        n.addChild(circle(2, carbon, at: CGPoint(x: 5, y: 91)))
        let nariz = shape([CGPoint(x: 0, y: 88), CGPoint(x: 13, y: 86), CGPoint(x: 0, y: 84)], NSColor(hex: 0xF28C28))
        n.addChild(nariz)
        for (dx, dy) in [(-6, 81), (-3, 80), (0, 79.5), (3, 80), (6, 81)] as [(CGFloat, CGFloat)] {
            n.addChild(circle(1, carbon, at: CGPoint(x: dx, y: dy)))
        }
        for y in [50, 59, 67] as [CGFloat] { n.addChild(circle(2.2, carbon, at: CGPoint(x: 0, y: y))) }
        n.addChild(hat(c.sombrero, color: color))
        n.run(.repeatForever(.sequence([.rotate(toAngle: 0.035, duration: 1.7), .rotate(toAngle: -0.035, duration: 1.7)])))
        return n
    }

    static func hat(_ s: Sombrero, color: NSColor) -> SKNode {
        let h = SKNode()
        switch s {
        case .navidad:
            let rojo = shape([CGPoint(x: -14, y: 99), CGPoint(x: 14, y: 99), CGPoint(x: 18, y: 112), CGPoint(x: 24, y: 120),
                              CGPoint(x: 6, y: 116), CGPoint(x: -8, y: 110)], NSColor(hex: 0xD62839))
            h.addChild(rojo)
            h.addChild(rect(32, 7, .white, corner: 3.5, at: CGPoint(x: 0, y: 99)))
            h.addChild(circle(4.5, .white, at: CGPoint(x: 24, y: 120)))
        case .copa:
            h.addChild(rect(34, 4, NSColor(hex: 0x15151A), corner: 2, at: CGPoint(x: 0, y: 100)))
            h.addChild(rect(20, 20, NSColor(hex: 0x15151A), corner: 2, at: CGPoint(x: 0, y: 111)))
            h.addChild(rect(20, 4, NSColor(hex: 0xD62839), at: CGPoint(x: 0, y: 104)))
        case .vueltiao:
            let crema = NSColor(hex: 0xEADBB4), negro = NSColor(hex: 0x1B1B1F)
            let ala = SKShapeNode(ellipseOf: CGSize(width: 54, height: 10))
            ala.fillColor = crema; ala.strokeColor = negro; ala.lineWidth = 1.5
            ala.position = CGPoint(x: 0, y: 100)
            h.addChild(ala)
            h.addChild(shape([CGPoint(x: -11, y: 101), CGPoint(x: 11, y: 101), CGPoint(x: 9, y: 116), CGPoint(x: -9, y: 116)],
                             crema, stroke: negro))
            for y in [105, 109, 113] as [CGFloat] {
                h.addChild(line([CGPoint(x: -10, y: y), CGPoint(x: 10, y: y)], negro, width: 1.4))
            }
        case .lana:
            let p = CGMutablePath()
            p.addArc(center: CGPoint(x: 0, y: 97), radius: 15, startAngle: 0, endAngle: .pi, clockwise: false)
            p.closeSubpath()
            let cupula = SKShapeNode(path: p)
            cupula.fillColor = color; cupula.strokeColor = .clear
            h.addChild(cupula)
            h.addChild(rect(31, 6, color.blended(withFraction: 0.35, of: .white) ?? color, corner: 3, at: CGPoint(x: 0, y: 98)))
            h.addChild(circle(5, .white, at: CGPoint(x: 0, y: 113)))
        case .ninguno:
            break
        }
        return h
    }

    // MARK: árbol

    static func tree(_ c: TreeConfig) -> SKNode {
        let n = SKNode()
        n.name = "tree"
        n.setScale([0.75, 1.0, 1.35][max(0, min(2, c.tamano))])
        n.addChild(rect(18, 22, NSColor(hex: 0x6B4226), corner: 3, at: CGPoint(x: 0, y: 11)))
        let verde = NSColor(hex: 0x1E6B3C), verdeOscuro = NSColor(hex: 0x154D2B)
        var adornos: [CGPoint] = []
        for i in 0..<4 {
            let w = CGFloat(130 - i * 26), y = CGFloat(18 + i * 34), h: CGFloat = 58
            n.addChild(shape([CGPoint(x: -w / 2, y: y), CGPoint(x: w / 2, y: y), CGPoint(x: 0, y: y + h)], verde, stroke: verdeOscuro))
            n.addChild(rect(w * 0.92, 4, NSColor.white.withAlphaComponent(0.9), corner: 2, at: CGPoint(x: 0, y: y + 1)))
            for k in 0..<3 {
                let f = (CGFloat(k) - 1) * 0.55
                adornos.append(CGPoint(x: f * w / 2 + CGFloat(i % 2) * 6, y: y + 10 + CGFloat(k % 2) * 7))
            }
        }
        let guirnalda = CGMutablePath()
        guirnalda.move(to: CGPoint(x: -52, y: 36))
        guirnalda.addQuadCurve(to: CGPoint(x: 46, y: 64), control: CGPoint(x: 0, y: 34))
        guirnalda.move(to: CGPoint(x: -38, y: 78))
        guirnalda.addQuadCurve(to: CGPoint(x: 32, y: 104), control: CGPoint(x: -4, y: 76))
        guirnalda.move(to: CGPoint(x: -24, y: 120))
        guirnalda.addQuadCurve(to: CGPoint(x: 20, y: 138), control: CGPoint(x: 0, y: 116))
        let g = SKShapeNode(path: guirnalda)
        g.strokeColor = NSColor(hex: 0xF2C14E); g.lineWidth = 2; g.fillColor = .clear
        n.addChild(g)
        let colores = [NSColor(hex: 0xD62839), NSColor(hex: 0xF2C14E), NSColor(hex: 0x2E86DE), NSColor(hex: 0xDADDE3), NSColor(hex: 0x8E44AD)]
        for (i, p) in adornos.enumerated() {
            let bola = circle(4.5, colores[i % colores.count], at: p)
            bola.addChild(circle(1.2, NSColor.white.withAlphaComponent(0.8), at: CGPoint(x: -1.5, y: 1.5)))
            n.addChild(bola)
        }
        for i in 0..<16 {
            let t = CGFloat(i) / 16
            let y = 26 + t * 140
            let half = (1 - t) * 52 + 6
            let x = (i % 2 == 0 ? -1 : 1) * CGFloat.r(0.2, 0.8) * half
            let foco = glow(bombillos[i % bombillos.count], size: 12)
            foco.position = CGPoint(x: x, y: y)
            twinkle(foco)
            n.addChild(foco)
        }
        if c.estrella {
            let brillo = glow(NSColor(hex: 0xFFE08A), size: 46)
            brillo.position = CGPoint(x: 0, y: 182)
            n.addChild(brillo)
            let s = star(radius: 13, color: NSColor(hex: 0xF7D154))
            s.position = CGPoint(x: 0, y: 182)
            s.run(.repeatForever(.sequence([.scale(to: 1.12, duration: 0.9), .scale(to: 1, duration: 0.9)])))
            n.addChild(s)
        }
        return n
    }

    // MARK: regalo

    static func giftBox(color: NSColor = NSColor(hex: 0xD62839)) -> SKNode {
        let n = SKNode()
        n.name = "gift"
        let oro = NSColor(hex: 0xF2C14E)
        n.addChild(rect(24, 18, color, corner: 2, at: CGPoint(x: 0, y: 9)))
        n.addChild(rect(26, 5, color.blended(withFraction: 0.2, of: .black) ?? color, corner: 1, at: CGPoint(x: 0, y: 18)))
        n.addChild(rect(4, 20, oro, at: CGPoint(x: 0, y: 10)))
        n.addChild(circle(4, oro, at: CGPoint(x: -4, y: 23)))
        n.addChild(circle(4, oro, at: CGPoint(x: 4, y: 23)))
        return n
    }

    // MARK: farol del Día de las Velitas

    static func farol(color: NSColor) -> SKNode {
        let n = SKNode()
        n.name = "farol"
        let oscuro = NSColor(hex: 0x3A2A1A)
        n.addChild(rect(16, 3, oscuro, corner: 1, at: CGPoint(x: 0, y: 2)))
        n.addChild(rect(6, 14, NSColor(hex: 0xFFF6E0), corner: 1, at: CGPoint(x: 0, y: 11)))
        let llama = glow(NSColor(hex: 0xFFB347), size: 30)
        llama.position = CGPoint(x: 0, y: 21)
        llama.run(.repeatForever(.sequence([
            .group([.scale(to: CGFloat.r(0.85, 1.15), duration: 0.12), .fadeAlpha(to: CGFloat.r(0.7, 1), duration: 0.12)]),
            .group([.scale(to: CGFloat.r(0.9, 1.2), duration: 0.15), .fadeAlpha(to: 1, duration: 0.15)])
        ])))
        n.addChild(llama)
        n.addChild(circle(2.2, NSColor(hex: 0xFFF2B0), at: CGPoint(x: 0, y: 20)))
        let papel = rect(20, 30, color.withAlphaComponent(0.45), corner: 5, at: CGPoint(x: 0, y: 17))
        papel.strokeColor = color; papel.lineWidth = 1
        n.addChild(papel)
        n.addChild(rect(14, 3, oscuro, corner: 1, at: CGPoint(x: 0, y: 33)))
        return n
    }

    // MARK: tren de regalo

    struct Train {
        let node: SKNode
        let card: SKNode
        let wheels: [SKNode]
        let chimney: CGPoint
    }

    static func train(_ gift: GiftPayload) -> Train {
        let n = SKNode()
        n.name = "train"
        let negro = NSColor(hex: 0x1B1B1F), oro = NSColor(hex: 0xF2C14E)
        // Locomotora (mira a la izquierda)
        n.addChild(shape([CGPoint(x: -10, y: 6), CGPoint(x: 4, y: 6), CGPoint(x: 4, y: 22)], oro))
        n.addChild(rect(54, 26, NSColor(hex: 0xC0392B), corner: 6, at: CGPoint(x: 27, y: 25)))
        n.addChild(rect(34, 44, NSColor(hex: 0x922B21), corner: 3, at: CGPoint(x: 64, y: 34)))
        n.addChild(rect(18, 14, NSColor(hex: 0xFFE9A8), corner: 2, at: CGPoint(x: 64, y: 42)))
        n.addChild(rect(42, 5, negro, corner: 2, at: CGPoint(x: 64, y: 58)))
        n.addChild(rect(10, 18, negro, at: CGPoint(x: 15, y: 46)))
        n.addChild(rect(16, 5, negro, corner: 1, at: CGPoint(x: 15, y: 56)))
        n.addChild(circle(4, oro, at: CGPoint(x: 36, y: 41)))
        // Vagones
        n.addChild(rect(14, 4, negro, at: CGPoint(x: 86, y: 14)))
        n.addChild(rect(58, 22, NSColor(hex: 0x1E8449), corner: 3, at: CGPoint(x: 121, y: 19)))
        n.addChild(rect(58, 3, oro, at: CGPoint(x: 121, y: 30)))
        n.addChild(rect(14, 4, negro, at: CGPoint(x: 156, y: 14)))
        n.addChild(rect(58, 22, NSColor(hex: 0x1F4E79), corner: 3, at: CGPoint(x: 191, y: 19)))
        n.addChild(rect(58, 3, oro, at: CGPoint(x: 191, y: 30)))
        // Carga
        let carga: SKNode
        switch gift.regalo {
        case .regalo: carga = giftBox()
        case .muneco:
            carga = snowman(SnowmanConfig(x: 0, sombrero: .navidad, bufanda: 0))
            carga.setScale(0.42); carga.removeAllActions()
        case .arbol:
            carga = tree(TreeConfig(tamano: 0, estrella: true))
            carga.setScale(0.3)
        }
        carga.position = CGPoint(x: 121, y: 31)
        n.addChild(carga)
        // Duende con la carta
        n.addChild(rect(12, 16, NSColor(hex: 0x1E8449), corner: 4, at: CGPoint(x: 196, y: 39)))
        n.addChild(circle(6, NSColor(hex: 0xF5CBA7), at: CGPoint(x: 196, y: 52)))
        n.addChild(shape([CGPoint(x: 189, y: 55), CGPoint(x: 203, y: 55), CGPoint(x: 207, y: 66)], NSColor(hex: 0xD62839)))
        n.addChild(circle(2.5, .white, at: CGPoint(x: 207, y: 66)))
        n.addChild(rect(14, 10, .white, corner: 1, at: CGPoint(x: 182, y: 40)))
        n.addChild(circle(2.4, NSColor(hex: 0xD62839), at: CGPoint(x: 182, y: 40)))
        // Ruedas
        var wheels: [SKNode] = []
        for x in [12, 34, 64, 104, 138, 174, 208] as [CGFloat] {
            let w = circle(x < 80 ? 9 : 7, NSColor(hex: 0x2B2B33), stroke: NSColor(hex: 0x6C6C78), at: CGPoint(x: x, y: 9))
            w.addChild(line([CGPoint(x: -6, y: 0), CGPoint(x: 6, y: 0)], NSColor(hex: 0x9A9AA6), width: 1.5))
            w.addChild(line([CGPoint(x: 0, y: -6), CGPoint(x: 0, y: 6)], NSColor(hex: 0x9A9AA6), width: 1.5))
            n.addChild(w)
            wheels.append(w)
        }
        // Tarjeta con la nota
        let card = SKNode()
        let label = SKLabelNode(fontNamed: "Avenir Next Demi Bold")
        let de = gift.de.trimmingCharacters(in: .whitespaces)
        label.text = (de.isEmpty ? "" : "De: \(de)\n\n") + (gift.nota.isEmpty ? "¡Feliz Navidad!" : gift.nota)
        label.fontSize = 15
        label.fontColor = NSColor(hex: 0x2B1D14)
        label.numberOfLines = 0
        label.preferredMaxLayoutWidth = 250
        label.lineBreakMode = .byWordWrapping
        label.verticalAlignmentMode = .center
        label.horizontalAlignmentMode = .center
        let f = label.calculateAccumulatedFrame()
        let w = max(150, f.width + 36), h = f.height + 30
        let fondo = SKShapeNode(rect: CGRect(x: -w / 2, y: -h / 2, width: w, height: h), cornerRadius: 14)
        fondo.fillColor = NSColor(hex: 0xFFFDF6)
        fondo.strokeColor = NSColor(hex: 0xD62839)
        fondo.lineWidth = 3
        card.addChild(shape([CGPoint(x: -9, y: -h / 2 + 1), CGPoint(x: 9, y: -h / 2 + 1), CGPoint(x: 0, y: -h / 2 - 12)], NSColor(hex: 0xD62839)))
        card.addChild(fondo)
        card.addChild(label)
        card.position = CGPoint(x: 196, y: 80 + h / 2)
        card.setScale(0)
        n.addChild(card)
        return Train(node: n, card: card, wheels: wheels, chimney: CGPoint(x: 15, y: 60))
    }
}
