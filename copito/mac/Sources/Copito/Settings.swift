import Foundation
import AppKit
import Combine

/// Los climas. Los dos últimos son "Fechas latinas" (Plus) y llegan solos en su día.
enum Weather: String, CaseIterable, Identifiable, Codable {
    case nieve, hojas, lluvia, sakura, luciernagas, estrellas, velitas, fuegos

    var id: String { rawValue }

    var titulo: String {
        switch self {
        case .nieve: return "Nieve"
        case .hojas: return "Hojas"
        case .lluvia: return "Lluvia"
        case .sakura: return "Sakura"
        case .luciernagas: return "Luciérnagas"
        case .estrellas: return "Estrellas"
        case .velitas: return "Velitas"
        case .fuegos: return "Pólvora"
        }
    }

    var simbolo: String {
        switch self {
        case .nieve: return "snowflake"
        case .hojas: return "leaf.fill"
        case .lluvia: return "cloud.bolt.rain.fill"
        case .sakura: return "camera.macro"
        case .luciernagas: return "sparkles"
        case .estrellas: return "moon.stars.fill"
        case .velitas: return "flame.fill"
        case .fuegos: return "fireworks"
        }
    }

    /// Se acumula sobre ventanas y el piso.
    var acumula: Bool { self == .nieve || self == .hojas || self == .sakura }
    var esPlus: Bool { self == .velitas || self == .fuegos }
    static var clasicos: [Weather] { [.nieve, .hojas, .lluvia, .sakura, .luciernagas, .estrellas] }
}

enum Sombrero: String, CaseIterable, Codable, Identifiable {
    case navidad, copa, vueltiao, lana, ninguno
    var id: String { rawValue }
    var titulo: String {
        switch self {
        case .navidad: return "Gorro navideño"
        case .copa: return "Sombrero de copa"
        case .vueltiao: return "Sombrero vueltiao"
        case .lana: return "Gorro de lana"
        case .ninguno: return "Sin sombrero"
        }
    }
}

struct SnowmanConfig: Codable, Identifiable, Equatable {
    var id = UUID()
    var x: Double            // 0…1 del ancho de la pantalla principal
    var sombrero: Sombrero
    var bufanda: Int         // índice de color
}

struct TreeConfig: Codable, Equatable {
    var tamano: Int = 1      // 0 pequeño, 1 mediano, 2 grande
    var estrella: Bool = true
    var x: Double = 0.86
}

enum GiftKind: String, CaseIterable, Codable, Identifiable {
    case regalo, muneco, arbol
    var id: String { rawValue }
    var titulo: String {
        switch self {
        case .regalo: return "Un regalo"
        case .muneco: return "Un muñeco de nieve"
        case .arbol: return "Un arbolito"
        }
    }
}

/// Preferencias de la app guardadas en UserDefaults (solo en este Mac).
final class AppSettings: ObservableObject {
    static let shared = AppSettings()
    private let d = UserDefaults.standard

    @Published var enabled: Bool { didSet { d.set(enabled, forKey: "enabled") } }
    @Published var weather: Weather { didSet { d.set(weather.rawValue, forKey: "weather") } }
    @Published var amount: Double { didSet { d.set(amount, forKey: "amount") } }
    @Published var wind: Double { didSet { d.set(wind, forKey: "wind") } }
    @Published var climaDelDia: Bool { didSet { d.set(climaDelDia, forKey: "climaDelDia") } }
    @Published var acumularEnVentanas: Bool { didSet { d.set(acumularEnVentanas, forKey: "acumular") } }
    @Published var carambanos: Bool { didSet { d.set(carambanos, forKey: "carambanos") } }
    @Published var lucesEnVentanas: Bool { didSet { d.set(lucesEnVentanas, forKey: "luces") } }
    @Published var fondoDiario: Bool { didSet { d.set(fondoDiario, forKey: "fondoDiario") } }
    @Published var fechasLatinas: Bool { didSet { d.set(fechasLatinas, forKey: "fechasLatinas") } }
    @Published var snowmen: [SnowmanConfig] { didSet { save(snowmen, "snowmen") } }
    @Published var tree: TreeConfig? { didSet { save(tree, "tree") } }
    @Published var licenseKey: String { didSet { d.set(licenseKey, forKey: "licenseKey"); refreshLicense() } }
    @Published private(set) var license: LicensePayload? = nil

    var isPlus: Bool { license != nil }

    private init() {
        d.register(defaults: [
            "enabled": true, "weather": Weather.nieve.rawValue, "amount": 0.55, "wind": 0.15,
            "climaDelDia": false, "acumular": true, "carambanos": true, "luces": false,
            "fondoDiario": false, "fechasLatinas": true, "licenseKey": ""
        ])
        enabled = d.bool(forKey: "enabled")
        weather = Weather(rawValue: d.string(forKey: "weather") ?? "") ?? .nieve
        amount = d.double(forKey: "amount")
        wind = d.double(forKey: "wind")
        climaDelDia = d.bool(forKey: "climaDelDia")
        acumularEnVentanas = d.bool(forKey: "acumular")
        carambanos = d.bool(forKey: "carambanos")
        lucesEnVentanas = d.bool(forKey: "luces")
        fondoDiario = d.bool(forKey: "fondoDiario")
        fechasLatinas = d.bool(forKey: "fechasLatinas")
        snowmen = Self.load([SnowmanConfig].self, "snowmen", d) ?? []
        tree = Self.load(TreeConfig.self, "tree", d)
        licenseKey = d.string(forKey: "licenseKey") ?? ""
        license = LicenseManager.verify(licenseKey)
    }

    private func refreshLicense() { license = LicenseManager.verify(licenseKey) }

    private func save<T: Encodable>(_ value: T?, _ key: String) {
        if let value, let data = try? JSONEncoder().encode(value) { d.set(data, forKey: key) } else { d.removeObject(forKey: key) }
    }

    private static func load<T: Decodable>(_ type: T.Type, _ key: String, _ d: UserDefaults) -> T? {
        guard let data = d.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(type, from: data)
    }

    /// Muñecos gratis: 1. Con Plus: hasta 8.
    var maxSnowmen: Int { isPlus ? 8 : 1 }
}

/// Calendario: cuenta regresiva y clima del día (con fechas latinas).
enum Calendario {
    static func climaParaHoy(_ fecha: Date = Date(), fechasLatinas: Bool, plus: Bool) -> Weather {
        let cal = Calendar.current
        let m = cal.component(.month, from: fecha), dia = cal.component(.day, from: fecha)
        if fechasLatinas && plus {
            if m == 12 && (dia == 7 || dia == 8) { return .velitas }       // Día de las Velitas
            if (m == 12 && dia == 31) || (m == 1 && dia == 1) { return .fuegos }  // Año Nuevo
        }
        if m == 12 || m == 1 { return .nieve }
        let n = cal.ordinality(of: .day, in: .year, for: fecha) ?? 1
        return Weather.clasicos[n % Weather.clasicos.count]
    }

    static func cuentaRegresiva(_ fecha: Date = Date()) -> String {
        let cal = Calendar.current
        let hoy = cal.startOfDay(for: fecha)
        let year = cal.component(.year, from: fecha)
        func dias(_ m: Int, _ d: Int, _ y: Int) -> Int {
            let objetivo = cal.date(from: DateComponents(year: y, month: m, day: d))!
            return cal.dateComponents([.day], from: hoy, to: objetivo).day ?? 0
        }
        let nochebuena = dias(12, 24, year)
        if nochebuena > 1 { return "Faltan \(nochebuena) días para Nochebuena" }
        if nochebuena == 1 { return "¡Mañana es Nochebuena!" }
        if nochebuena == 0 { return "¡Feliz Nochebuena!" }
        let anoNuevo = dias(12, 31, year)
        if anoNuevo > 1 { return "Faltan \(anoNuevo) días para el Año Nuevo" }
        if anoNuevo >= 0 { return "¡Feliz Año Nuevo!" }
        return "Faltan \(dias(12, 24, year + 1)) días para Nochebuena"
    }
}
