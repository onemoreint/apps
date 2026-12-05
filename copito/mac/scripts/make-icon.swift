// Dibuja el ícono de Copito (1024×1024): un copo blanco sobre un cielo de invierno.
// Uso: swift scripts/make-icon.swift salida.png
import AppKit

let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "icon.png"
let size = 1024
guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8,
                                 samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
                                 bytesPerRow: 0, bitsPerPixel: 0),
      let gc = NSGraphicsContext(bitmapImageRep: rep) else { fatalError("sin contexto") }
NSGraphicsContext.current = gc
let ctx = gc.cgContext
let S = CGFloat(size)

// Fondo redondeado con degradado
let inset: CGFloat = 92
let rect = CGRect(x: inset, y: inset, width: S - inset * 2, height: S - inset * 2)
let bg = CGPath(roundedRect: rect, cornerWidth: 190, cornerHeight: 190, transform: nil)
ctx.saveGState()
ctx.addPath(bg)
ctx.clip()
let cs = CGColorSpaceCreateDeviceRGB()
let top = CGColor(red: 0.07, green: 0.12, blue: 0.30, alpha: 1)
let bottom = CGColor(red: 0.20, green: 0.45, blue: 0.75, alpha: 1)
let gradient = CGGradient(colorsSpace: cs, colors: [top, bottom] as CFArray, locations: [0, 1])!
ctx.drawLinearGradient(gradient, start: CGPoint(x: 0, y: S - inset), end: CGPoint(x: 0, y: inset), options: [])
// Montoncito de nieve abajo
ctx.setFillColor(CGColor(red: 0.95, green: 0.97, blue: 1, alpha: 1))
ctx.fillEllipse(in: CGRect(x: inset - 120, y: inset - 260, width: S - inset * 2 + 240, height: 420))
ctx.restoreGState()

// Copo
let c = CGPoint(x: S / 2, y: S / 2 + 50)
ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
ctx.setLineCap(.round)
ctx.setLineWidth(38)
ctx.setShadow(offset: .zero, blur: 30, color: CGColor(red: 0.6, green: 0.85, blue: 1, alpha: 0.9))
for i in 0..<6 {
    let a = CGFloat(i) * .pi / 3 + .pi / 2
    let dir = CGPoint(x: cos(a), y: sin(a))
    let len: CGFloat = 270
    ctx.move(to: c)
    ctx.addLine(to: CGPoint(x: c.x + dir.x * len, y: c.y + dir.y * len))
    for (t, b) in [(0.5, 85.0), (0.78, 60.0)] as [(CGFloat, CGFloat)] {
        let p = CGPoint(x: c.x + dir.x * len * t, y: c.y + dir.y * len * t)
        for side in [-1.0, 1.0] as [CGFloat] {
            let ba = a + side * .pi / 4
            ctx.move(to: p)
            ctx.addLine(to: CGPoint(x: p.x + cos(ba) * b, y: p.y + sin(ba) * b))
        }
    }
}
ctx.strokePath()

NSGraphicsContext.current = nil
let data = rep.representation(using: .png, properties: [:])!
try! data.write(to: URL(fileURLWithPath: out))
print("Ícono: \(out)")
