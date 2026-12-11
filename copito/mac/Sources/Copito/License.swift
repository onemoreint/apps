import Foundation
import CryptoKit

/// Contenido firmado de una licencia Plus.
/// e = correo del comprador, p = número de Macs del plan, t = fecha de emisión (segundos Unix).
struct LicensePayload: Codable, Equatable {
    let e: String
    let p: Int
    let t: Int
}

/// Licencias que se verifican sin internet: formato `COPITO-<datos>.<firma>` en base64url,
/// firmadas con Ed25519. La clave privada la guarda José fuera del repo (~/.copito/).
enum LicenseManager {
    static func verify(_ raw: String) -> LicensePayload? {
        let key = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard key.hasPrefix("COPITO-"), !Config.licensePublicKey.isEmpty else { return nil }
        let parts = key.dropFirst("COPITO-".count).split(separator: ".")
        guard parts.count == 2,
              let payload = Base64URL.decode(String(parts[0])),
              let signature = Base64URL.decode(String(parts[1])),
              let pkData = Data(base64Encoded: Config.licensePublicKey),
              let publicKey = try? Curve25519.Signing.PublicKey(rawRepresentation: pkData),
              publicKey.isValidSignature(signature, for: payload)
        else { return nil }
        return try? JSONDecoder().decode(LicensePayload.self, from: payload)
    }

    static var configured: Bool { !Config.licensePublicKey.isEmpty }
}

enum Base64URL {
    static func encode(_ data: Data) -> String {
        data.base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }

    static func decode(_ string: String) -> Data? {
        var s = string.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while s.count % 4 != 0 { s += "=" }
        return Data(base64Encoded: s)
    }
}

/// El tren de regalo viaja completo dentro del enlace: no hay servidor ni base de datos.
struct GiftPayload: Codable, Equatable {
    var de: String
    var nota: String
    var regalo: GiftKind

    static let maxNota = 180

    var link: URL {
        let data = (try? JSONEncoder().encode(self)) ?? Data()
        return URL(string: "\(Config.webBase)/regalo/#\(Base64URL.encode(data))")!
    }

    /// Acepta `copito://regalo#datos`, `copito://regalo?d=datos` o el enlace web.
    static func from(url: URL) -> GiftPayload? {
        var token = url.fragment
        if token == nil || token?.isEmpty == true,
           let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems {
            token = items.first(where: { $0.name == "d" })?.value
        }
        guard let token, let data = Base64URL.decode(token),
              var gift = try? JSONDecoder().decode(GiftPayload.self, from: data) else { return nil }
        gift.de = String(gift.de.prefix(40))
        gift.nota = String(gift.nota.prefix(maxNota))
        return gift
    }
}
