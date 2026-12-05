// Licencias de Copito Plus (Ed25519, sin servidor).
//
// 1) Una sola vez, desde copito/mac:
//      swift tools/generar-licencia.swift nueva-clave
//    Crea la clave privada en ~/.copito/clave-privada.txt (FUERA del repo, nunca la subas)
//    y escribe la clave pública en Sources/Copito/Config.swift. Luego compila y publica.
//
// 2) Por cada venta:
//      swift tools/generar-licencia.swift emitir cliente@correo.com 1     (1 o 3 Macs)
//    Imprime la clave COPITO-… que le mandas al cliente por correo o WhatsApp.
import Foundation
import CryptoKit

let fm = FileManager.default
let dir = fm.homeDirectoryForCurrentUser.appendingPathComponent(".copito", isDirectory: true)
let keyFile = dir.appendingPathComponent("clave-privada.txt")
let configPath = "Sources/Copito/Config.swift"

func b64url(_ d: Data) -> String {
    d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
}

func fail(_ msg: String) -> Never {
    FileHandle.standardError.write((msg + "\n").data(using: .utf8)!)
    exit(1)
}

let args = Array(CommandLine.arguments.dropFirst())
switch args.first {
case "nueva-clave":
    if fm.fileExists(atPath: keyFile.path) { fail("Ya existe \(keyFile.path). Si la borras, las licencias vendidas dejan de servir.") }
    guard let config = try? String(contentsOfFile: configPath, encoding: .utf8) else {
        fail("Corre este comando desde la carpeta copito/mac (no encuentro \(configPath)).")
    }
    let key = Curve25519.Signing.PrivateKey()
    try? fm.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
    fm.createFile(atPath: keyFile.path, contents: key.rawRepresentation.base64EncodedString().data(using: .utf8),
                  attributes: [.posixPermissions: 0o600])
    let pub = key.publicKey.rawRepresentation.base64EncodedString()
    let pattern = #"static let licensePublicKey = "[^"]*""#
    guard let range = config.range(of: pattern, options: .regularExpression) else { fail("No encontré licensePublicKey en Config.swift") }
    let updated = config.replacingCharacters(in: range, with: "static let licensePublicKey = \"\(pub)\"")
    try! updated.write(toFile: configPath, atomically: true, encoding: .utf8)
    print("Clave privada guardada en \(keyFile.path) (guárdala también en un lugar seguro).")
    print("Clave pública escrita en \(configPath): \(pub)")
    print("Ahora compila y publica una versión nueva.")

case "emitir":
    guard args.count >= 3, let plan = Int(args[2]), plan == 1 || plan == 3 else {
        fail("Uso: swift tools/generar-licencia.swift emitir correo@cliente.com 1|3")
    }
    guard let raw = try? String(contentsOf: keyFile, encoding: .utf8),
          let data = Data(base64Encoded: raw.trimmingCharacters(in: .whitespacesAndNewlines)),
          let key = try? Curve25519.Signing.PrivateKey(rawRepresentation: data) else {
        fail("No encuentro la clave privada en \(keyFile.path). Corre primero: nueva-clave")
    }
    struct Payload: Codable { let e: String; let p: Int; let t: Int }
    let payload = try! JSONEncoder().encode(Payload(e: args[1], p: plan, t: Int(Date().timeIntervalSince1970)))
    let signature = try! key.signature(for: payload)
    print("COPITO-\(b64url(payload)).\(b64url(signature))")

default:
    print("""
    Uso:
      swift tools/generar-licencia.swift nueva-clave
      swift tools/generar-licencia.swift emitir correo@cliente.com 1|3
    """)
}
