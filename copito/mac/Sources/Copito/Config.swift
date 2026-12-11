import Foundation

/// Datos fijos de la app. Nada secreto vive aquí: la clave pública de licencias
/// es pública por diseño; la privada nunca entra al repositorio.
enum Config {
    static let appName = "Copito"
    static let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0.0"

    /// Donde vive la landing y la página del tren de regalo (GitHub Pages de onemoreint/apps).
    static let webBase = "https://onemoreint.github.io/apps/copito"
    static let buyURL = URL(string: "\(webBase)/#precios")!
    static let versionURL = URL(string: "\(webBase)/version.json")!
    static let supportEmail = "clerigman@gmail.com"

    /// Clave pública Ed25519 (base64) para verificar licencias Plus sin internet.
    /// La escribe `swift tools/generar-licencia.swift nueva-clave`. Vacía = Plus no se puede activar.
    static let licensePublicKey = ""
}
