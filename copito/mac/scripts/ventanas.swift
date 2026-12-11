// Diagnóstico: lista las ventanas que ve Copito (capa, app, posición). Uso: swift scripts/ventanas.swift
import CoreGraphics
import Foundation
let info = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
for w in info {
    let layer = w[kCGWindowLayer as String] as? Int ?? -1
    let owner = w[kCGWindowOwnerName as String] as? String ?? "?"
    let alpha = w[kCGWindowAlpha as String] as? Double ?? -1
    let b = (w[kCGWindowBounds as String] as? NSDictionary).flatMap { CGRect(dictionaryRepresentation: $0 as CFDictionary) } ?? .zero
    print("capa \(layer)\t\(owner)\talpha \(alpha)\t\(Int(b.minX)),\(Int(b.minY)) \(Int(b.width))x\(Int(b.height))")
}
