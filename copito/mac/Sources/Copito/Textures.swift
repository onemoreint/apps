import AppKit
import SpriteKit

/// Todo el arte se dibuja con código: no hay imágenes de terceros dentro de la app.
enum Textures {
    static func make(_ size: CGSize, _ draw: @escaping (CGContext, CGSize) -> Void) -> SKTexture {
        let image = NSImage(size: size, flipped: false) { rect in
            guard let ctx = NSGraphicsContext.current?.cgContext else { return false }
            draw(ctx, rect.size)
            return true
        }
        let texture = SKTexture(image: image)
        texture.filteringMode = .linear
        return texture
    }

    static func radial(_ ctx: CGContext, _ s: CGSize, _ colors: [NSColor], _ locations: [CGFloat]) {
        let cs = CGColorSpaceCreateDeviceRGB()
        guard let g = CGGradient(colorsSpace: cs, colors: colors.map { $0.cgColor } as CFArray, locations: locations) else { return }
        let c = CGPoint(x: s.width / 2, y: s.height / 2)
        ctx.drawRadialGradient(g, startCenter: c, startRadius: 0, endCenter: c, endRadius: min(s.width, s.height) / 2, options: [])
    }

    /// Copo suave.
    static let flake: SKTexture = make(CGSize(width: 16, height: 16)) { ctx, s in
        radial(ctx, s, [.white, NSColor.white.withAlphaComponent(0.85), NSColor.white.withAlphaComponent(0)], [0, 0.45, 1])
    }

    /// Brillo blanco que se tiñe con `color` + `colorBlendFactor`.
    static let glow: SKTexture = make(CGSize(width: 32, height: 32)) { ctx, s in
        radial(ctx, s, [.white, NSColor.white.withAlphaComponent(0.5), NSColor.white.withAlphaComponent(0)], [0, 0.25, 1])
    }

    static let leaf: SKTexture = make(CGSize(width: 24, height: 24)) { ctx, s in
        let p = CGMutablePath()
        p.move(to: CGPoint(x: 3, y: 12))
        p.addQuadCurve(to: CGPoint(x: 21, y: 12), control: CGPoint(x: 12, y: 24))
        p.addQuadCurve(to: CGPoint(x: 3, y: 12), control: CGPoint(x: 12, y: 0))
        ctx.addPath(p)
        ctx.setFillColor(NSColor.white.cgColor)
        ctx.fillPath()
        ctx.setStrokeColor(NSColor(white: 0.75, alpha: 1).cgColor)
        ctx.setLineWidth(1)
        ctx.move(to: CGPoint(x: 1, y: 12)); ctx.addLine(to: CGPoint(x: 19, y: 12))
        ctx.strokePath()
    }

    static let petal: SKTexture = make(CGSize(width: 20, height: 20)) { ctx, s in
        let p = CGMutablePath()
        p.move(to: CGPoint(x: 10, y: 1))
        p.addCurve(to: CGPoint(x: 8, y: 18), control1: CGPoint(x: 1, y: 6), control2: CGPoint(x: 2, y: 16))
        p.addLine(to: CGPoint(x: 10, y: 15))
        p.addLine(to: CGPoint(x: 12, y: 18))
        p.addCurve(to: CGPoint(x: 10, y: 1), control1: CGPoint(x: 18, y: 16), control2: CGPoint(x: 19, y: 6))
        ctx.addPath(p)
        ctx.setFillColor(NSColor.white.cgColor)
        ctx.fillPath()
    }

    static let raindrop: SKTexture = make(CGSize(width: 3, height: 28)) { ctx, s in
        let cs = CGColorSpaceCreateDeviceRGB()
        let colors = [NSColor.white.withAlphaComponent(0).cgColor, NSColor.white.withAlphaComponent(0.75).cgColor] as CFArray
        if let g = CGGradient(colorsSpace: cs, colors: colors, locations: [0, 1]) {
            ctx.drawLinearGradient(g, start: CGPoint(x: 0, y: s.height), end: CGPoint(x: 0, y: 0), options: [])
        }
    }

    static let streak: SKTexture = make(CGSize(width: 140, height: 4)) { ctx, s in
        let cs = CGColorSpaceCreateDeviceRGB()
        let colors = [NSColor.white.withAlphaComponent(0).cgColor, NSColor.white.cgColor] as CFArray
        if let g = CGGradient(colorsSpace: cs, colors: colors, locations: [0, 1]) {
            ctx.drawLinearGradient(g, start: .zero, end: CGPoint(x: s.width, y: 0), options: [])
        }
    }
}

extension CGFloat {
    static func r(_ a: CGFloat, _ b: CGFloat) -> CGFloat { CGFloat.random(in: a...b) }
}

extension NSColor {
    convenience init(hex: UInt32, alpha: CGFloat = 1) {
        self.init(srgbRed: CGFloat((hex >> 16) & 0xff) / 255, green: CGFloat((hex >> 8) & 0xff) / 255,
                  blue: CGFloat(hex & 0xff) / 255, alpha: alpha)
    }
}
