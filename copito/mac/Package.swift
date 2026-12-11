// swift-tools-version:5.9
import PackageDescription

// Copito — nieve y Navidad sobre el escritorio del Mac.
// Solo frameworks de Apple (AppKit, SwiftUI, SpriteKit, CryptoKit). Sin dependencias externas.
let package = Package(
    name: "Copito",
    platforms: [.macOS(.v14)],
    targets: [
        .executableTarget(
            name: "Copito",
            path: "Sources/Copito"
        )
    ]
)
