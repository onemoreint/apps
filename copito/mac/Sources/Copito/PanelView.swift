import SwiftUI
import AppKit
import ServiceManagement

private let rojo = Color(red: 0.84, green: 0.16, blue: 0.22)

struct PanelView: View {
    @ObservedObject var s = AppSettings.shared
    @State private var tab = 0

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            header
            Picker("", selection: $tab) {
                Text("Clima").tag(0)
                Text("Jugar").tag(1)
                Text("Regalo").tag(2)
                Text("Ajustes").tag(3)
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            Group {
                switch tab {
                case 0: ClimaTab()
                case 1: JugarTab()
                case 2: RegaloTab()
                default: AjustesTab()
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Divider()
            footer
        }
        .padding(14)
        .frame(width: 340)
    }

    private var header: some View {
        HStack(alignment: .center) {
            Image(systemName: "snowflake")
                .font(.system(size: 22, weight: .semibold))
                .foregroundStyle(.cyan)
            VStack(alignment: .leading, spacing: 1) {
                Text("Copito").font(.system(size: 17, weight: .bold, design: .rounded))
                Text(Calendario.cuentaRegresiva()).font(.caption).foregroundStyle(.secondary)
            }
            Spacer()
            Toggle("", isOn: $s.enabled)
                .toggleStyle(.switch)
                .labelsHidden()
                .help("Encender o apagar (⌃⌥S desde cualquier app)")
        }
    }

    private var footer: some View {
        HStack {
            Text("⌃⌥S apaga y enciende · ⌥+clic lanza bolas")
                .font(.caption2).foregroundStyle(.secondary)
            Spacer()
            Button("Salir") { NSApp.terminate(nil) }
                .buttonStyle(.borderless)
                .font(.caption)
        }
    }
}

// MARK: - Clima

struct ClimaTab: View {
    @ObservedObject var s = AppSettings.shared
    private let cols = Array(repeating: GridItem(.flexible(), spacing: 6), count: 4)

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            LazyVGrid(columns: cols, spacing: 6) {
                ForEach(Weather.allCases) { w in
                    let locked = w.esPlus && !s.isPlus
                    Button {
                        if locked { PlusGate.show() } else { s.weather = w }
                    } label: {
                        VStack(spacing: 3) {
                            Image(systemName: w.simbolo).font(.system(size: 17))
                            Text(w.titulo).font(.system(size: 10, weight: .medium)).lineLimit(1).minimumScaleFactor(0.8)
                        }
                        .frame(maxWidth: .infinity, minHeight: 50)
                        .background(RoundedRectangle(cornerRadius: 9).fill(s.weather == w ? Color.accentColor.opacity(0.25) : Color.primary.opacity(0.06)))
                        .overlay(alignment: .topTrailing) {
                            if locked {
                                Image(systemName: "lock.fill").font(.system(size: 8)).padding(4).foregroundStyle(.secondary)
                            }
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
            Text("Velitas y Pólvora son las fechas latinas: llegan solas el 7 de diciembre y el 31.")
                .font(.caption2).foregroundStyle(.secondary)
            LabeledSlider(title: "Cantidad", icon: "circle.grid.3x3.fill", value: $s.amount, range: 0...1)
            LabeledSlider(title: "Viento", icon: "wind", value: $s.wind, range: -1...1)
            Toggle("Clima nuevo cada día", isOn: $s.climaDelDia)
                .onChange(of: s.climaDelDia) { _, on in if on { Daily.shared.check(force: true) } }
        }
    }
}

struct LabeledSlider: View {
    let title: String
    let icon: String
    @Binding var value: Double
    let range: ClosedRange<Double>

    var body: some View {
        HStack {
            Label(title, systemImage: icon).frame(width: 96, alignment: .leading)
            Slider(value: $value, in: range)
        }
    }
}

// MARK: - Jugar

struct JugarTab: View {
    @ObservedObject var s = AppSettings.shared
    @State private var sombrero: Sombrero = .vueltiao
    @State private var bufanda = 0

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Muñecos de nieve").font(.headline)
            HStack {
                Picker("Sombrero", selection: $sombrero) {
                    ForEach(Sombrero.allCases) { Text($0.titulo).tag($0) }
                }
                .labelsHidden()
                .frame(width: 150)
                HStack(spacing: 4) {
                    ForEach(0..<Deco.bufandas.count, id: \.self) { i in
                        Circle().fill(Color(nsColor: Deco.bufandas[i]))
                            .frame(width: 16, height: 16)
                            .overlay(Circle().stroke(Color.primary, lineWidth: bufanda == i ? 2 : 0))
                            .onTapGesture { bufanda = i }
                    }
                }
            }
            HStack {
                Button {
                    if s.snowmen.count >= s.maxSnowmen {
                        if !s.isPlus { PlusGate.show() }
                        return
                    }
                    s.snowmen.append(SnowmanConfig(x: Double.random(in: 0.08...0.72), sombrero: sombrero, bufanda: bufanda))
                } label: { Label("Hacer muñeco", systemImage: "figure.stand") }
                Button("Quitar muñecos") { s.snowmen.removeAll() }
                    .disabled(s.snowmen.isEmpty)
            }
            Text(s.isPlus ? "\(s.snowmen.count) de \(s.maxSnowmen) muñecos" : "Gratis: 1 muñeco. Con Plus: hasta 8.")
                .font(.caption2).foregroundStyle(.secondary)

            Divider()
            Text("Árbol de Navidad").font(.headline)
            if let tree = s.tree {
                HStack {
                    Picker("Tamaño", selection: Binding(get: { tree.tamano }, set: { s.tree?.tamano = $0 })) {
                        Text("Pequeño").tag(0); Text("Mediano").tag(1); Text("Grande").tag(2)
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()
                    Toggle("Estrella", isOn: Binding(get: { tree.estrella }, set: { s.tree?.estrella = $0 }))
                }
                Button("Quitar árbol") { s.tree = nil }
            } else {
                Button {
                    if s.isPlus { s.tree = TreeConfig() } else { PlusGate.show() }
                } label: { Label("Plantar árbol", systemImage: "tree.fill") }
            }

            Divider()
            HStack {
                Button { OverlayManager.shared.shakeOff() } label: { Label("Sacudir ventanas", systemImage: "wind.snow") }
                Button { OverlayManager.shared.plough() } label: { Label("Quitanieves", systemImage: "truck.box.fill") }
            }
        }
    }
}

// MARK: - Tren de regalo

struct RegaloTab: View {
    @State private var de = UserDefaults.standard.string(forKey: "miNombre") ?? ""
    @State private var nota = ""
    @State private var regalo: GiftKind = .regalo
    @State private var copiado = false

    private var gift: GiftPayload { GiftPayload(de: de, nota: String(nota.prefix(GiftPayload.maxNota)), regalo: regalo) }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Manda un tren a un amigo").font(.headline)
            Text("Escribe una nota y comparte el enlace por WhatsApp. Si tu amigo tiene Copito, el tren llega a su escritorio; si no, lo ve en su navegador.")
                .font(.caption).foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
            TextField("Tu nombre", text: $de)
                .onChange(of: de) { _, v in UserDefaults.standard.set(v, forKey: "miNombre") }
            TextField("Tu mensaje (máx. \(GiftPayload.maxNota))", text: $nota, axis: .vertical)
                .lineLimit(3...5)
            Picker("Lleva", selection: $regalo) {
                ForEach(GiftKind.allCases) { Text($0.titulo).tag($0) }
            }
            HStack {
                Button {
                    let pb = NSPasteboard.general
                    pb.clearContents()
                    pb.setString(gift.link.absoluteString, forType: .string)
                    copiado = true
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { copiado = false }
                } label: { Label(copiado ? "¡Copiado!" : "Copiar enlace", systemImage: copiado ? "checkmark" : "link") }
                .buttonStyle(.borderedProminent)
                .tint(rojo)
                Button {
                    let text = "Te mandé un tren de Navidad 🚂🎁 \(gift.link.absoluteString)"
                    let encoded = text.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
                    if let url = URL(string: "https://wa.me/?text=\(encoded)") { NSWorkspace.shared.open(url) }
                } label: { Label("WhatsApp", systemImage: "paperplane.fill") }
                Button("Ver demo") { OverlayManager.shared.runTrain(gift) }
            }
        }
    }
}

// MARK: - Ajustes

struct AjustesTab: View {
    @ObservedObject var s = AppSettings.shared
    @State private var clave = ""
    @State private var error = ""
    @State private var alIniciar = SMAppService.mainApp.status == .enabled

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Toggle("Acumular nieve sobre las ventanas", isOn: $s.acumularEnVentanas)
            Toggle("Carámbanos", isOn: $s.carambanos)
            Toggle(isOn: plusBinding($s.lucesEnVentanas)) { PlusLabel("Luces navideñas en las ventanas") }
            Toggle("Fechas latinas en el clima del día", isOn: $s.fechasLatinas)
            Toggle("Abrir Copito al encender el Mac", isOn: $alIniciar)
                .onChange(of: alIniciar) { _, on in
                    do { if on { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() } }
                    catch { alIniciar = SMAppService.mainApp.status == .enabled }
                }
            Divider()
            Text("Fondo de pantalla").font(.headline)
            HStack {
                Button {
                    if s.isPlus { Wallpaper.generateAndApply(seed: UInt64.random(in: 1...UInt64.max)) } else { PlusGate.show() }
                } label: { Label { PlusLabel("Crear fondo nuevo") } icon: { Image(systemName: "photo.on.rectangle.angled") } }
                Toggle("Cada día", isOn: plusBinding($s.fondoDiario))
            }
            Divider()
            plusSection
            HStack {
                Button("Buscar actualizaciones") { Updater.check(silent: false) }
                Spacer()
                Text("v\(Config.version)").font(.caption).foregroundStyle(.secondary)
            }
        }
    }

    @ViewBuilder private var plusSection: some View {
        if let lic = s.license {
            HStack {
                Label("Copito Plus activo", systemImage: "checkmark.seal.fill").foregroundStyle(.green)
                Spacer()
                Text("\(lic.e) · \(lic.p) Mac\(lic.p == 1 ? "" : "s")").font(.caption).foregroundStyle(.secondary)
            }
            Button("Quitar la licencia de este Mac") { s.licenseKey = "" }
                .font(.caption)
        } else {
            Text("Copito Plus").font(.headline)
            Text("Árbol, luces en las ventanas, 8 muñecos, fondos únicos y las fechas latinas. Pago único.")
                .font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            HStack {
                TextField("Pega tu clave COPITO-…", text: $clave)
                Button {
                    clave = NSPasteboard.general.string(forType: .string)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? clave
                } label: { Image(systemName: "doc.on.clipboard") }
                .help("Pegar")
                Button("Activar") {
                    if LicenseManager.verify(clave) != nil { s.licenseKey = clave; error = "" }
                    else { error = LicenseManager.configured ? "Esa clave no es válida." : "Las licencias aún no están configuradas en esta versión." }
                }
            }
            if !error.isEmpty { Text(error).font(.caption).foregroundStyle(.red) }
            Button("Comprar Copito Plus") { NSWorkspace.shared.open(Config.buyURL) }
                .buttonStyle(.borderedProminent)
                .tint(rojo)
        }
    }

    private func plusBinding(_ b: Binding<Bool>) -> Binding<Bool> {
        Binding(get: { b.wrappedValue && s.isPlus }, set: { v in
            if s.isPlus { b.wrappedValue = v } else if v { PlusGate.show() }
        })
    }
}

struct PlusLabel: View {
    let text: String
    init(_ text: String) { self.text = text }
    var body: some View {
        HStack(spacing: 4) {
            Text(text)
            if !AppSettings.shared.isPlus {
                Text("PLUS").font(.system(size: 8, weight: .heavy)).padding(.horizontal, 4).padding(.vertical, 1)
                    .background(Capsule().fill(rojo)).foregroundStyle(.white)
            }
        }
    }
}

enum PlusGate {
    static func show() {
        NSApp.activate(ignoringOtherApps: true)
        let a = NSAlert()
        a.messageText = "Esto es de Copito Plus"
        a.informativeText = "Plus desbloquea el árbol, las luces en las ventanas, hasta 8 muñecos, fondos de pantalla únicos y las fechas latinas (Velitas y Pólvora). Es un pago único."
        a.addButton(withTitle: "Ver Copito Plus")
        a.addButton(withTitle: "Ahora no")
        if a.runModal() == .alertFirstButtonReturn { NSWorkspace.shared.open(Config.buyURL) }
    }
}
