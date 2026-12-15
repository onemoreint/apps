#!/usr/bin/env python3
"""Pruebas end-to-end de la demo Acuantioquia Smart con Playwright (Chromium headless).
Uso: python3 tests/run_tests.py   (desde la carpeta del proyecto, tras python3 build.py)"""
import json, pathlib, re, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'index.html').as_uri()
SHOTS = ROOT / 'tests/.out'; SHOTS.mkdir(parents=True, exist_ok=True)
results = []

def check(name, cond, detail=''):
    results.append((name, bool(cond), detail))
    print(('PASS ' if cond else 'FAIL ') + name + (f' — {detail}' if detail else ''))

def metrics(p): return p.evaluate('window.__AQ.metrics()')
def ncases(p): return p.evaluate('window.__AQ.state().cases.length')
def say(p, text):
    p.fill('#chat-input', text); p.press('#chat-input', 'Enter'); p.wait_for_timeout(60)
def chip(p, label):
    p.locator('#quick .qr', has_text=label).first.click(); p.wait_for_timeout(500)
def last_aqua(p): return p.locator('#log .msg.aqua').last.inner_text()
def log_text(p): return p.locator('#log').inner_text()

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    external, errors = [], []

    def new_page(w, h=900, ctx_opts=None):
        ctx = browser.new_context(viewport={'width': w, 'height': h}, **(ctx_opts or {}))
        page = ctx.new_page()
        page.on('request', lambda r: external.append(r.url) if not r.url.startswith(('file:', 'data:', 'about:', 'blob:')) else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(URL); page.wait_for_timeout(200)
        return ctx, page

    # ---------- 1. Responsive: sin desplazamiento horizontal y botones operativos ----------
    for w in (360, 768, 1440):
        ctx, p = new_page(w, 800)
        overflow = {}
        for v in ('portal', 'aqua', 'panel', 'galeria', 'propuesta'):
            p.click(f'.tab[data-go="{v}"]'); p.wait_for_timeout(150)
            if v == 'panel':
                p.locator('.case-item').first.click(); p.wait_for_timeout(150)
            ov = p.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
            wide = p.evaluate('''[...document.querySelectorAll('.view.active *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0 && r.right>innerWidth+1 && getComputedStyle(e).position!=='fixed' && !e.closest('.log,.convo,.quick,.case-list,svg,.car-track,.car-thumbs,.car-filters')}).slice(0,3).map(e=>e.tagName+'.'+e.className)''')
            overflow[v] = (ov, wide)
            p.screenshot(path=str(SHOTS / f'{w}-{v}.png'), full_page=(v != 'aqua'))
        check(f'[1] {w}px sin desplazamiento horizontal en las 4 vistas', all(o[0] <= 0 and not o[1] for o in overflow.values()), json.dumps(overflow, ensure_ascii=False))
        # Altura mínima de 44 px en botones visibles del portal y del chat
        p.click('.tab[data-go="portal"]')
        small = p.evaluate('''[...document.querySelectorAll('.view.active button, .demo-bar button')].filter(b=>b.offsetParent && b.getBoundingClientRect().height<44).map(b=>b.textContent.trim().slice(0,30))''')
        p.click('.tab[data-go="aqua"]')
        small += p.evaluate('''[...document.querySelectorAll('#chat button')].filter(b=>b.offsetParent && b.getBoundingClientRect().height<44).map(b=>b.textContent.trim().slice(0,30))''')
        check(f'[1] {w}px botones de al menos 44 px', not small, str(small))
        # El compositor del chat queda dentro de la pantalla
        box = p.locator('#chat-input').bounding_box()
        check(f'[1] {w}px compositor del chat visible en pantalla', box and box['y'] + box['height'] <= 800, str(box))
        ctx.close()

    # Robustez: fuente de respaldo más ancha (como en servidores Linux) a 320 y 360 px
    for w in (320, 360):
        ctx, p = new_page(w, 800)
        p.add_style_tag(content='*{font-family:"DejaVu Sans",Verdana,sans-serif!important}')
        res = {}
        for v in ('portal', 'aqua', 'panel', 'galeria', 'propuesta'):
            p.click(f'.tab[data-go="{v}"]'); p.wait_for_timeout(120)
            res[v] = p.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        check(f'[1] {w}px con fuente ancha sin desplazamiento horizontal', all(x <= 0 for x in res.values()), json.dumps(res))
        ctx.close()

    # Todos los botones visibles del portal abren su flujo sin errores
    ctx, p = new_page(390, 844)
    n_err = len(errors)
    starts = p.locator('#view-portal [data-start]').count()
    for i in range(starts):
        p.click('.tab[data-go="portal"]'); p.wait_for_timeout(80)
        b = p.locator('#view-portal [data-start]').nth(i)
        if not b.is_visible():
            p.click('#tab-pro'); p.wait_for_timeout(50)
        if b.is_visible():
            b.click(); p.wait_for_timeout(120)
            assert p.evaluate('document.body.dataset.view') == 'aqua'
    p.click('.tab[data-go="portal"]')
    for sel in ['#notice-filter']:
        for val in ['rioclaro', 'parque', '']:
            p.select_option(sel, val); p.wait_for_timeout(50)
    p.select_option('#notice-filter', 'parque')
    quiet = 'Sin novedades en Parque Demo' in p.locator('#notice-list').inner_text()
    p.select_option('#notice-filter', 'rioclaro')
    p.locator('#notice-list button').first.click()
    det = p.locator('#notice-list .details').first.is_visible()
    fab_hidden_top = p.evaluate("(scrollTo(0,0), new Promise(r=>setTimeout(()=>r(document.querySelector('.fab').classList.contains('away')),300)))")
    p.locator('#atencion').scroll_into_view_if_needed(); p.wait_for_timeout(300)
    p.click('.fab'); p.wait_for_timeout(100)
    check('[1] Botones del portal, filtro de avisos, detalles y botón AQUA funcionan',
          len(errors) == n_err and starts >= 9 and quiet and det and fab_hidden_top and p.evaluate('document.body.dataset.view') == 'aqua',
          f'{starts} accesos probados, sector sin novedades={quiet}, detalle={det}, flotante oculto sobre los accesos={fab_hidden_top}')
    # Formulario de contacto con opciones ficticias
    p.click('.tab[data-go="portal"]')
    before = ncases(p)
    p.click('#contact-form button[type=submit]')
    err_vis = p.locator('#cf-err').is_visible()
    p.select_option('#cf-motivo', 'pqrsd'); p.select_option('#cf-sector', 'centro'); p.select_option('#cf-msg', index=2)
    p.click('#contact-form button[type=submit]'); p.wait_for_timeout(100)
    check('[1] Formulario de contacto valida y crea caso de prueba', err_vis and ncases(p) == before + 1, p.locator('#cf-result').inner_text()[:80])
    ctx.close()

    # ---------- 2. Recorrido principal: fuga, caso prioritario, doble clic sin duplicar ----------
    ctx, p = new_page(1440, 900)
    p.click('.tab[data-go="aqua"]')
    m0, c0 = metrics(p), ncases(p)
    say(p, 'Hay una fuga frente a mi casa')
    t = last_aqua(p)
    check('[2] AQUA responde con aviso de simulación y pide sector', 'no avisa a la empresa' in t and 'canales oficiales de emergencia' in t and 'sector de ejemplo' in t, t[:120])
    chip(p, 'Mirador Demo')
    check('[2] Pregunta el punto de la fuga', '¿En qué punto se observa la fuga?' in last_aqua(p))
    chip(p, 'Entrada del conjunto')
    t = last_aqua(p)
    check('[2] Resumen de confirmación', 'Fuga en Mirador Demo, entrada del conjunto. ¿Confirmas la creación del caso de prueba?' in t, t[:120])
    p.locator('#quick .qr', has_text='Confirmar').first.dblclick(); p.wait_for_timeout(300)
    say(p, 'confirmar')  # tercer intento por texto
    m1, c1 = metrics(p), ncases(p)
    code = p.evaluate('window.__AQ.state().chat.activeCaseId')
    check('[2] Doble clic + texto «confirmar» crean un solo caso', c1 == c0 + 1, f'{c0} → {c1}, código {code}')
    check('[2] Suma un caso abierto y uno prioritario', m1['open'] == m0['open'] + 1 and m1['priorityPending'] == m0['priorityPending'] + 1, f"abiertos {m0['open']}→{m1['open']}, prioritarios {m0['priorityPending']}→{m1['priorityPending']}")
    check('[2] Mensaje de caso creado con código único', f'Caso de prueba {code} creado. Puedes consultar su estado o hablar con un asesor.' in log_text(p))
    # Transferir a asesor reutiliza el caso
    chip(p, 'Hablar con un asesor')
    c2 = ncases(p)
    chip_ok = 'no tendrás que repetir tu historia' in log_text(p)
    check('[2] Transferencia a asesor reutiliza el mismo caso', c2 == c1 and chip_ok and p.evaluate(f"window.__AQ.state().cases.find(c=>c.id==='{code}').handoff"))
    check('[2] Estado de espera visible', 'En espera de un asesor' in p.locator('#chat-status').inner_text())
    p.screenshot(path=str(SHOTS / 'flow-1-chat-caso.png'))

    # ---------- 3. Panel: tomar, nota interna, responder; usuario ve solo lo público ----------
    p.click('.tab[data-go="panel"]'); p.wait_for_timeout(100)
    p.fill('#f-q', code.split('-')[-1]); p.wait_for_timeout(100)
    items = p.locator('.case-item').count()
    p.locator('.case-item').first.click(); p.wait_for_timeout(100)
    convo = p.locator('#d-convo').inner_text()
    check('[3] Búsqueda por código y el asesor ve la conversación completa', items == 1 and 'Hay una fuga frente a mi casa' in convo and 'Entrada del conjunto' in convo)
    p.click('#act-take'); p.wait_for_timeout(100)
    check('[3] Tomar el caso lo pasa a Asignado', p.evaluate(f"window.__AQ.state().cases.find(c=>c.id==='{code}').status") == 'asignado')
    p.check('input[name=mode][value=note]', force=True); p.fill('#reply-text', 'NOTA-SECRETA revisar válvula 3'); p.click('#reply-send'); p.wait_for_timeout(100)
    p.check('input[name=mode][value=public]', force=True); p.fill('#reply-text', 'Hola, ya revisamos tu reporte y una cuadrilla de ejemplo va a verificar.'); p.click('#reply-send'); p.wait_for_timeout(100)
    st = p.evaluate(f"window.__AQ.state().cases.find(c=>c.id==='{code}').status")
    badge = p.locator('#aqua-badge').inner_text() if p.locator('#aqua-badge').is_visible() else '0'
    p.screenshot(path=str(SHOTS / 'flow-2-panel.png'), full_page=True)
    p.click('.tab[data-go="aqua"]'); p.wait_for_timeout(100)
    lt = log_text(p)
    check('[3] El usuario ve la respuesta pública y el cambio de estado', 'cuadrilla de ejemplo va a verificar' in lt and 'En gestión' in lt and st == 'en_gestion', f'insignia de no leídos={badge}')
    check('[3] La nota interna no aparece en la vista del usuario', 'NOTA-SECRETA' not in lt and 'NOTA-SECRETA' not in p.locator('#view-aqua').inner_text())
    say(p, '¿Cómo va mi caso?')
    lt = log_text(p)
    track = p.locator('#log .mcard').last.inner_text()
    check('[3] Consultar el mismo código muestra historial público', code in track and 'En gestión' in track and 'NOTA-SECRETA' not in track, track[:140].replace('\n', ' | '))
    p.screenshot(path=str(SHOTS / 'flow-3-chat-respuesta.png'))

    # ---------- 4. Resolver, reabrir, indicadores y restablecer ----------
    p.click('.tab[data-go="panel"]'); p.wait_for_timeout(100)
    m_before = metrics(p)
    p.click('#act-resolve'); p.click('#resolve-ok'); p.wait_for_timeout(80)
    req = p.locator('#resolve-err').is_visible() and p.evaluate(f"window.__AQ.state().cases.find(c=>c.id==='{code}').status") != 'resuelto'
    check('[4] Resolver exige resumen de solución', req)
    p.fill('#resolve-text', 'Se reparó la tubería de ejemplo en la entrada del conjunto.'); p.click('#resolve-ok'); p.wait_for_timeout(100)
    m_res = metrics(p)
    check('[4] Resolver actualiza indicadores', m_res['resolved'] == m_before['resolved'] + 1 and m_res['open'] == m_before['open'] - 1 and m_res['priorityPending'] == m_before['priorityPending'] - 1,
          f'{m_before} → {m_res}')
    shown = p.locator('#metrics').inner_text()
    check('[4] Métricas etiquetadas como simuladas con tamaño de muestra', shown.count('Simulado') == 4 and f"n = {m_res['n']}" in shown, shown.replace('\n', ' | ')[:200])
    p.click('#act-reopen'); p.wait_for_timeout(100)
    m_re = metrics(p)
    check('[4] Reabrir actualiza indicadores', m_re['resolved'] == m_before['resolved'] and m_re['open'] == m_before['open'])
    # Mediana: verificar cálculo y exclusiones
    med = p.evaluate('''(()=>{const A=window.__AQ;const cs=A.state().cases;const w=cs.filter(c=>c.firstHumanAt).map(c=>c.firstHumanAt-c.createdAt);return {n:w.length,m:A.median(w),noReply:cs.filter(c=>!c.firstHumanAt).length}})()''')
    check('[4] Mediana excluye casos sin respuesta humana', med['n'] == m_re['n'] and med['noReply'] > 0, json.dumps(med))
    p.click('.tab[data-go="aqua"]'); p.wait_for_timeout(50)
    check('[4] El usuario ve resolución y reapertura en el chat', 'fue resuelto' in log_text(p) and 'Resumen de la solución' in log_text(p))
    p.click('.tab[data-go="panel"]')
    p.click('#reset-demo'); p.wait_for_timeout(100)
    dlg = p.locator('#confirm-dlg').is_visible()
    p.click('#dlg-ok'); p.wait_for_timeout(150)
    st0 = p.evaluate('window.__AQ.state()')
    check('[4] Restablecer pide confirmación y vuelve al estado inicial', dlg and len(st0['cases']) == 8 and st0['billing']['DEMO-101']['balance'] == 48500 and len(st0['chat']['log']) == 1,
          f"casos={len(st0['cases'])}, mensajes={len(st0['chat']['log'])}")
    m_init = metrics(p)
    check('[4] Métricas iniciales coherentes', m_init == {'open': 6, 'priorityPending': 2, 'resolved': 2, 'median': 18 * 60000, 'n': 5}, json.dumps(m_init))
    ctx.close()

    # ---------- 5. Pago simulado y código inexistente ----------
    ctx, p = new_page(390, 844)
    p.click('.tab[data-go="aqua"]')
    say(p, 'CUANTO DEBO')
    chip(p, 'DEMO-101')
    inv = p.locator('#log .mcard').last.inner_text()
    check('[5] «¿Cuánto debo?» sin tildes muestra factura de $48.500 COP', '$48.500 COP' in inv and 'Noviembre de 2026' in inv and '20 de diciembre de 2026' in inv, inv.replace('\n', ' | ')[:160])
    say(p, 'Quiero pagar')
    chip(p, 'Confirmar pago simulado')
    bal = p.evaluate("window.__AQ.state().billing['DEMO-101'].balance")
    rc = p.locator('#log .mcard.ok').last.inner_text()
    check('[5] Pago simulado deja saldo cero y genera comprobante', bal == 0 and 'COMP-DEMO-' in rc, rc.replace('\n', ' | ')[:120])
    say(p, 'quiero pagar otra vez')
    again = p.evaluate("window.__AQ.payInvoice('DEMO-101')")
    nrec = p.evaluate("window.__AQ.state().rseq")
    check('[5] Se impide el doble pago', again.get('already') and nrec == 501 and 'ya no tiene saldo pendiente' in log_text(p))
    say(p, '¿Cómo va mi caso?')
    say(p, 'AQ-DEMO-9999')
    t1 = last_aqua(p)
    say(p, 'aq demo 0903')
    tr = p.locator('#log .mcard').last.inner_text()
    check('[5] Código inexistente permite corregir la búsqueda', 'No encontré el código AQ-DEMO-9999' in t1 and 'AQ-DEMO-0903' in tr and 'Resuelto' in tr)
    # Reglas generales del asistente
    say(p, 'asdf qwer'); say(p, 'zzz')
    two = 'no logro entenderte' in last_aqua(p) and p.locator('#quick .qr', has_text='Hablar con un asesor').count() == 1
    check('[5] Dos mensajes no entendidos ofrecen atención humana', two)
    say(p, 'Se rompió un tubo y hay peligro')
    emer = p.locator('#log .mcard.emergency').count() == 1
    say(p, 'Centro'); say(p, 'volver')
    back_ok = 'Volvamos un paso' in log_text(p) or '¿Qué necesitas hacer?' in last_aqua(p)
    say(p, 'cancelar')
    canc = 'cancelé este trámite' in log_text(p) and p.evaluate('window.__AQ.state().chat.step') == 'menu'
    check('[5] Aviso de peligro primero, volver y cancelar funcionan', emer and back_ok and canc)
    say(p, 'Necesito reconexión'); chip(p, 'DEMO-101')
    rec = last_aqua(p)
    chip(p, 'Confirmar')
    check('[5] Reconexión sin prometer plazos', 'no confirma la reconexión ni da plazos' in rec.lower() or 'no confirma la reconexión' in rec, rec[:120])
    say(p, 'Quiero poner una queja'); chip(p, 'Queja'); chip(p, 'Facturación'); chip(p, 'Confirmar')
    check('[5] PQRSD emite código de prueba sin validez oficial', 'Carece de validez oficial' in log_text(p))
    say(p, 'No tengo agua'); chip(p, 'Parque Demo')
    nw = last_aqua(p)
    check('[5] «No tengo agua» sin aviso ofrece reporte sin atribuir causa', 'No hay avisos activos para Parque Demo' in nw and 'No puedo determinar la causa' in nw)
    say(p, 'Necesito servicio para una urbanización'); chip(p, 'Acueducto'); chip(p, 'Urbanización residencial'); chip(p, 'Confirmar')
    check('[5] Caso comercial para urbanización', 'Caso comercial de prueba' in log_text(p))
    say(p, '<img src=x onerror=alert(1)>')
    check('[5] El HTML ingresado se muestra como texto', p.locator('#log img').count() == 0 and '<img src=x' in log_text(p))
    p.screenshot(path=str(SHOTS / 'flow-4-mobile-chat.png'))
    ctx.close()

    # Almacenamiento bloqueado: la sesión sigue funcionando en memoria
    ctx = browser.new_context(viewport={'width': 1000, 'height': 800})
    ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('bloqueado')}})")
    p = ctx.new_page(); p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(URL); p.wait_for_timeout(150)
    p.click('.tab[data-go="aqua"]'); say(p, 'hay una fuga'); chip(p, 'Centro Demo'); chip(p, 'Esquina del parque'); chip(p, 'Confirmar')
    check('[5] Con almacenamiento bloqueado funciona en memoria', ncases(p) == 9 and 'Almacenamiento bloqueado' in p.locator('#toasts').inner_text())
    ctx.close()

    # Persistencia con clave y versión propias
    ctx, p = new_page(1000, 800)
    p.click('.tab[data-go="aqua"]'); say(p, 'hay una fuga'); chip(p, 'Centro Demo'); chip(p, 'Esquina del parque'); chip(p, 'Confirmar')
    p.reload(); p.wait_for_timeout(150)
    keys = p.evaluate('Object.keys(localStorage)')
    check('[5] Estado persistido con clave propia y versión', ncases(p) == 9 and keys == ['acuantioquia-smart-demo'] and p.evaluate("JSON.parse(localStorage.getItem('acuantioquia-smart-demo')).v") == 6)
    ctx.close()

    # ---------- 6. Propuesta imprimible A4 y ausencia de conexiones externas ----------
    ctx, p = new_page(1280, 900)
    p.click('.tab[data-go="propuesta"]')
    p.fill('#sig-phone', ''); p.fill('#sig-email', '')
    p.evaluate("document.body.dataset.print='proposal'")
    p.emulate_media(media='print')
    over = p.evaluate('''[...document.querySelectorAll('.sheet')].map(s=>[s.scrollHeight,s.clientHeight])''')
    vis_controls = p.evaluate('''[...document.querySelectorAll('.prop-tools,.demo-bar,.strip,.fab')].filter(e=>getComputedStyle(e).display!=='none').length''')
    contact_hidden = p.evaluate("document.getElementById('sig-contact').hidden")
    pdf = SHOTS / 'propuesta.pdf'
    p.pdf(path=str(pdf), prefer_css_page_size=True, print_background=True)
    check('[6] Propuesta: cada hoja cabe en A4 sin cortes', all(a <= b + 1 for a, b in over), str(over))
    check('[6] Controles ocultos al imprimir y contacto vacío oculto', vis_controls == 0 and contact_hidden)
    p.emulate_media(media='screen'); p.evaluate("delete document.body.dataset.print")
    p.fill('#sig-phone', '300 000 0000'); p.fill('#sig-email', 'correo@ejemplo.com')
    check('[6] Firma editable muestra campos cuando se llenan', 'Teléfono: 300 000 0000' in p.locator('#sig-contact').inner_text())
    p.fill('#sig-phone', ''); p.fill('#sig-email', '')
    ctx.close()
    check('[6] Sin peticiones a servicios externos durante todas las pruebas', not external, str(external[:5]))
    check('[6] Sin errores de JavaScript en consola', not errors, str(errors[:5]))
    # ---------- 8. IA simulada visible y efectos ----------
    ctx, p = new_page(1280, 900)
    p.fill('#ask-input', 'Se rompió un tubo y hay peligro en Mirador'); p.wait_for_timeout(80)
    read = p.locator('#ask-read').inner_text()
    check('[8] La barra «Pregúntale a AQUA» lee intención, sector y riesgo en vivo', 'Reportar un daño' in read and 'Mirador Demo' in read and 'Posible riesgo' in read, read.replace('\n', ' | '))
    p.click('.ask-go'); p.wait_for_timeout(250)
    lt = log_text(p)
    check('[8] Enviar desde el encabezado abre AQUA con el mensaje, el aviso de seguridad y la lectura', p.evaluate('document.body.dataset.view') == 'aqua'
          and 'Se rompió un tubo' in lt and p.locator('#log .mcard.emergency').count() == 1 and 'Detectado: Reportar un daño' in lt)
    chip(p, 'Mirador Demo'); chip(p, 'Entrada del conjunto'); chip(p, 'Confirmar')
    code = p.evaluate('window.__AQ.state().chat.activeCaseId')
    p.click('.tab[data-go="panel"]'); p.fill('#f-q', code[-4:]); p.wait_for_timeout(80); p.locator('.case-item').first.click(); p.wait_for_timeout(120)
    cop = p.locator('#d-ai').inner_text()
    check('[8] El copiloto resume el caso y sugiere prioridad alta por riesgo', 'Copiloto del asesor' in cop and 'Tubo roto' in cop and 'Prioridad sugerida: alta' in cop and 'Simulado con reglas locales' in cop, cop.replace('\n', ' | ')[:200])
    p.click('#use-sugg'); sugg = p.input_value('#reply-text'); p.click('#reply-send'); p.wait_for_timeout(120)
    p.click('.tab[data-go="aqua"]'); p.wait_for_timeout(100)
    check('[8] La respuesta sugerida se usa con un clic y llega al usuario', len(sugg) > 30 and sugg[:40] in log_text(p))
    ctx.close()
    # Movimiento reducido: sin efectos y el titular íntegro
    ctx, p = new_page(1000, 800, {'reduced_motion': 'reduce'})
    fx = p.evaluate("document.documentElement.classList.contains('fx')")
    h1 = p.locator('.hero h1').inner_text()
    check('[8] Con movimiento reducido no se activan efectos', not fx and h1 == '¿Qué necesitas hacer hoy?', f'fx={fx}, h1={h1}')
    ctx.close()
    # Con efectos: el titular se lee completo y los accesos responden de inmediato durante la animación
    ctx, p = new_page(1000, 800)
    lab = p.evaluate("document.querySelector('.hero h1').getAttribute('aria-label')")
    p.click('.action[data-start="factura"]', timeout=1500); p.wait_for_timeout(100)
    rv_ok = p.evaluate("(scrollTo(0,0), new Promise(r=>setTimeout(()=>r([...document.querySelectorAll('.rv')].every(e=>e.classList.contains('in'))),4300)))")
    check('[8] Titular accesible completo; accesos clicables durante la entrada; red de seguridad de aparición', lab == '¿Qué necesitas hacer hoy?' and p.evaluate('document.body.dataset.view') == 'aqua' and rv_ok)
    ctx.close()

    # ---------- 9. Carrusel «Obras y proyectos» y galería interna (criterio 7) ----------
    import struct, zlib
    def png_bytes(color, w=64, h=48):
        # PNG mínimo con la biblioteca estándar (sin dependencias).
        raw = b''.join(b'\x00' + bytes(color) * w for _ in range(h))
        chunk = lambda k, d: struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d) & 0xffffffff)
        return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')
    CAR = '#car-main'
    def count(p, sel=CAR): return p.locator(sel + ' .car-count').inner_text()
    ctx, p = new_page(1280, 900)
    p.locator('#obras').scroll_into_view_if_needed(); p.wait_for_timeout(200)
    ok9 = count(p) == '1 de 9' and p.locator(CAR + ' .car-thumb').count() == 9
    p.click(CAR + ' .car-arrow.next'); p.wait_for_timeout(500)
    live = p.locator(CAR + ' > p.sr-only').inner_text()
    check('[7] Nueve imágenes: contador, miniaturas, flecha y anuncio del cambio manual', ok9 and count(p) == '2 de 9' and live.startswith('Foto 2 de 9'), live)
    p.focus(CAR + ' .car-stage'); p.keyboard.press('ArrowRight'); p.wait_for_timeout(400); k1 = count(p)
    p.keyboard.press('End'); p.wait_for_timeout(400); k2 = count(p)
    p.locator(CAR + ' .car-thumb').nth(4).click(); p.wait_for_timeout(400)
    check('[7] Teclado (flechas, Fin) y miniaturas seleccionables', k1 == '3 de 9' and k2 == '9 de 9' and count(p) == '5 de 9', f'{k1}, {k2}, {count(p)}')
    # Gesto: desplazamiento horizontal del carril (como un deslizamiento táctil) con ajuste al centro
    p.evaluate(f"(()=>{{const t=document.querySelector('{CAR} .car-track');const s=t.children[7];t.scrollTo({{left:s.offsetLeft-(t.clientWidth-s.clientWidth)/2}})}})()"); p.wait_for_timeout(600)
    vert = p.evaluate(f"getComputedStyle(document.querySelector('{CAR} .car-track')).touchAction")
    check('[7] Deslizamiento con ajuste al centro actualiza el contador sin bloquear el desplazamiento vertical', count(p) == '8 de 9' and 'pan-y' in vert, f'{count(p)}, touch-action={vert}')
    # Visor: abrir, navegar, Escape y foco de vuelta a la foto inicial
    p.locator(CAR + ' .car-slide.active .car-frame').click(); p.wait_for_timeout(200)
    opened = p.locator('#viewer').is_visible() and p.evaluate("getComputedStyle(document.getElementById('viewer-img')).objectFit") == 'contain'
    p.keyboard.press('ArrowRight'); p.wait_for_timeout(100); cap = p.locator('#viewer-cap').inner_text()
    p.keyboard.press('Escape'); p.wait_for_timeout(200)
    focus_back = p.evaluate(f"document.activeElement === document.querySelector('{CAR} .car-slide.active .car-frame')")
    check('[7] Visor a pantalla completa con original completo, navegación, Escape y retorno del foco', opened and '9 de 9' in cap and not p.locator('#viewer').is_visible() and focus_back, cap)
    # Filtros, comparador antes/después, «Ver todos»
    p.locator(CAR + ' .car-filter', has_text='Obras').click(); p.wait_for_timeout(300)
    cmp_ok = p.locator(CAR + ' .cmp').count() == 1
    rng = p.locator(CAR + ' .cmp-box input[type=range]')
    rng.focus(); p.keyboard.press('ArrowRight'); p.keyboard.press('ArrowRight')
    vt = rng.get_attribute('aria-valuetext')
    check('[7] Filtro «Obras» recalcula y muestra el comparador accesible de antes y después', count(p) == '1 de 2' and cmp_ok and vt == '52 % después' and count(p) == '1 de 2', f'{count(p)}, {vt}')
    p.locator(CAR + ' .car-filter', has_text='Comunidad').click(); p.wait_for_timeout(200)
    single = p.locator(CAR + ' .car-arrow.next').is_hidden() and p.locator(CAR + ' .car-play').is_hidden() and count(p) == '1 de 1'
    check('[7] Una sola imagen oculta navegación y reproducción', single)
    ctx.close()
    # Reproducción: manual al inicio, avanza cada 6 s, se detiene al interactuar y al abrir el visor
    ctx = browser.new_context(viewport={'width': 1280, 'height': 900}, reduced_motion='reduce'); p = ctx.new_page()
    p.clock.install(); p.goto(URL); p.clock.run_for(500)
    p.locator('#obras').scroll_into_view_if_needed()
    p.clock.run_for(7000); manual = count(p) == '1 de 9'
    p.click(CAR + ' .car-play'); pressed = p.get_attribute(CAR + ' .car-play', 'aria-pressed')
    p.clock.run_for(6100); after1 = count(p); p.clock.run_for(6100); after2 = count(p)
    p.click(CAR + ' .car-arrow.next'); p.clock.run_for(13000); stopped = count(p)
    p.click(CAR + ' .car-play'); p.clock.run_for(300); p.click(CAR + ' .car-zoom'); p.clock.run_for(13000); in_viewer = p.locator('#viewer-cap').inner_text()
    p.keyboard.press('Escape'); p.clock.run_for(300)
    check('[7] Reproducir avanza cada 6 s; se detiene al interactuar y al abrir el visor; reanuda solo a petición', manual and pressed == 'true' and after1 == '2 de 9' and after2 == '3 de 9' and stopped == '4 de 9' and count(p) == '4 de 9' and p.get_attribute(CAR + ' .car-play', 'aria-pressed') == 'false',
          f'{manual},{pressed},{after1},{after2},{stopped},{count(p)}')
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    ctx.close()

    # Galería interna: carga con validación, borradores ocultos, portada, reordenar, papelera y recuperar
    ctx, p = new_page(390, 844)
    p.evaluate("new Promise(r=>{const q=indexedDB.open('otra-app',1);q.onupgradeneeded=()=>q.result.createObjectStore('x');q.onsuccess=()=>{q.result.close();r()}})")
    p.click('.tab[data-go="galeria"]'); p.wait_for_timeout(150)
    p.set_input_files('#g-file', [
        {'name': 'tuberia-nueva.png', 'mimeType': 'image/png', 'buffer': png_bytes((0, 109, 112))},
        {'name': 'animacion.gif', 'mimeType': 'image/gif', 'buffer': b'GIF89a'},
        {'name': 'enorme.jpg', 'mimeType': 'image/jpeg', 'buffer': b'0' * (9 * 1024 * 1024)},
        {'name': 'danada.webp', 'mimeType': 'image/webp', 'buffer': b'no es una imagen'}])
    p.wait_for_timeout(800)
    msg = p.locator('#g-upload-msg').inner_text()
    items = p.evaluate('window.__AQ.gallery.items().length')
    check('[7] La carga valida formato y tamaño, explica cada error y conserva las válidas', items == 10 and '3 fotos no se cargaron' in msg and 'gif no se admite' in msg and 'máximo es 8 MB' in msg and 'no se pudo leer' in msg and '1 foto cargada' in msg,
          msg.replace('\n', ' | ')[:220])
    new_id = p.evaluate('window.__AQ.gallery.items()[9].id')
    stored = p.evaluate(f"new Promise(r=>{{const q=indexedDB.open('{p.evaluate('window.__AQ.gallery.idbName')}');q.onsuccess=()=>{{const g=q.result.transaction('files').objectStore('files').count();g.onsuccess=()=>{{r(g.result);q.result.close()}}}}}})")
    check('[7] El archivo de prueba se guarda en IndexedDB', stored == 1)
    p.click('#g-publish'); p.wait_for_timeout(200)
    check('[7] Los borradores quedan ocultos al publicar', p.evaluate('window.__AQ.gallery.published().ids.length') == 9 and new_id not in p.evaluate('window.__AQ.gallery.published().ids'))
    # Marcar lista sin texto alternativo → error explicado; luego completarlo
    p.locator(f'.g-item[data-id="{new_id}"] [data-act="ready"]').click(); p.wait_for_timeout(100)
    p.click('#g-publish'); p.wait_for_timeout(200)
    err = p.locator(f'.g-item[data-id="{new_id}"] .err').inner_text()
    p.fill(f'#g-{new_id}-alt', 'Foto de prueba de una tubería nueva color turquesa'); p.fill(f'#g-{new_id}-desc', 'Descripción de prueba conservada')
    check('[7] Publicar exige texto alternativo y explica el error', 'texto alternativo' in err, err)
    # Cambiar portada: no se refleja hasta publicar
    p.locator('.g-item[data-id="g7"] [data-act="cover"]').click(); p.wait_for_timeout(100)
    first_before = p.evaluate("window.__AQ.gallery.published().ids[0]")
    # Reordenar dos imágenes con botones
    order0 = p.evaluate('window.__AQ.gallery.items().map(i=>i.id).slice(1,3)')
    p.locator('.g-item[data-id="g3"] [data-act="up"]').click(); p.wait_for_timeout(100)
    order1 = p.evaluate('window.__AQ.gallery.items().map(i=>i.id).slice(1,3)')
    dirty = 'cambios sin publicar' in p.locator('#g-status').inner_text()
    # Vista previa en móvil y escritorio
    p.click('#g-preview'); p.wait_for_timeout(300)
    pv = p.locator('#pv-mobile .car-count').inner_text(), p.locator('#pv-desktop .car-count').inner_text(), p.locator('#pv-desktop .car-slide.active h3, #pv-desktop .car-info h3').first.inner_text()
    p.click('#preview-close'); p.wait_for_timeout(100)
    portal_unchanged = first_before == 'g1'
    p.click('#g-publish'); p.wait_for_timeout(200)
    p.click('.tab[data-go="portal"]'); p.wait_for_timeout(200)
    p.locator('#obras').scroll_into_view_if_needed(); p.wait_for_timeout(300)
    title_now = p.locator(CAR + ' .car-info h3').inner_text()
    check('[7] Cambiar la portada y reordenar se ven en la vista previa y solo llegan al portal al publicar', order0 == ['g2', 'g3'] and order1 == ['g3', 'g2'] and dirty and pv[0] == '1 de 10' and pv[2] == 'Ruta de recolección'
          and portal_unchanged and title_now == 'Ruta de recolección' and count(p) == '1 de 10', f'{order0}->{order1}, vista previa={pv}, portal={title_now} {count(p)}')
    # Vista de servicio actualizada sin recargar
    p.click('#svc-cat button[data-cat="Aseo"]'); p.wait_for_timeout(200)
    check('[7] La vista de servicio reutiliza el carrusel con su categoría', count(p, '#car-service') == '1 de 2' and p.locator('#car-service .car-info h3').inner_text() == 'Ruta de recolección')
    # Papelera y recuperar conservando descripción; retirar la portada usa la primera visible
    p.click('.tab[data-go="galeria"]'); p.wait_for_timeout(150)
    p.locator(f'.g-item[data-id="{new_id}"] [data-act="trash"]').click()
    p.locator('.g-item[data-id="g7"] [data-act="trash"]').click(); p.wait_for_timeout(100)
    p.click('#g-publish'); p.wait_for_timeout(150)
    cover_fallback = p.evaluate('window.__AQ.gallery.published().ids[0]')
    p.click('#g-tabs button[data-tab="papelera"]'); p.wait_for_timeout(100)
    p.locator(f'.g-item[data-id="{new_id}"] [data-act="recover"]').click(); p.wait_for_timeout(100)
    p.click('#g-tabs button[data-tab="activas"]'); p.wait_for_timeout(100)
    kept = p.input_value(f'#g-{new_id}-alt'), p.input_value(f'#g-{new_id}-desc')
    check('[7] Retirar la portada usa la primera foto visible; recuperar conserva textos', cover_fallback == 'g1' and kept == ('Foto de prueba de una tubería nueva color turquesa', 'Descripción de prueba conservada'), f'{cover_fallback}, {kept}')
    # Cero imágenes: todo oculto y publicado
    p.evaluate("window.__AQ.gallery.items().forEach(i=>{ if(i.state!=='papelera') i.state='oculto' }); window.__AQ.gallery.publish()")
    p.click('.tab[data-go="portal"]'); p.wait_for_timeout(200)
    zero = p.locator(CAR + ' .car-empty').inner_text()
    check('[7] Cero imágenes muestra un mensaje en lugar del carrusel', 'Aún no hay fotos publicadas' in zero and p.locator(CAR + ' .car-body').is_hidden(), zero)
    # Inventario editable y CSV
    p.click('.tab[data-go="galeria"]'); p.wait_for_timeout(100)
    p.click('#inv-add'); p.fill('#inv-9-titulo', 'Foto de red nueva'); p.select_option('#inv-9-autorizacion', 'Confirmada')
    with p.expect_download() as dl: p.click('#inv-csv')
    csv = open(dl.value.path(), encoding='utf-8-sig').read()
    check('[7] Inventario editable de la galería actual con descarga CSV', 'Foto de red nueva' in csv and 'Autorización' in csv and csv.count('\n') == 10 and 'PORTAFOLIO-ANTIOQUENA-DE-AGUAS-Y-ASEO.pdf-6' in csv, csv.splitlines()[0])
    # Restablecer borra solo los archivos propios
    p.click('.tab[data-go="panel"]'); p.click('#reset-demo'); p.click('#dlg-ok'); p.wait_for_timeout(500)
    dbs = p.evaluate('indexedDB.databases().then(l=>l.map(d=>d.name))')
    check('[7] Restablecer vuelve a las 9 ilustraciones y borra solo su propia base de archivos', p.evaluate('window.__AQ.gallery.items().length') == 9 and 'otra-app' in dbs and 'acuantioquia-smart-demo-files' not in dbs, str(dbs))
    p.screenshot(path=str(SHOTS / 'galeria-movil.png'))
    ctx.close()

    # ---------- 10. Recorrido guiado para la presentación ----------
    n_err = len(errors)
    ctx, p = new_page(1440, 900, {'reduced_motion': 'reduce'})
    n0 = ncases(p)
    p.click('#tour-open'); p.wait_for_timeout(100)
    opened = p.is_visible('#tour') and p.locator('#tour-title').inner_text() == 'Antes de empezar'
    p.click('#tour-next'); p.wait_for_timeout(80)
    steps = p.evaluate('window.__AQ.tour.steps().length')
    views = []
    for i in range(1, steps):
        p.click('#tour-run')
        for _ in range(200):  # wait_for_function usaría eval, que la CSP de la demo bloquea
            if not p.evaluate('window.__AQ.tour.busy()'): break
            p.wait_for_timeout(100)
        p.wait_for_timeout(120)
        views.append(p.evaluate('document.body.dataset.view'))
        box = p.locator('#tour').bounding_box()
        if not box or box['x'] < 0 or box['y'] < 0 or box['x'] + box['width'] > 1440 or box['y'] + box['height'] > 900:
            views.append('fuera:' + str(box))
    st = p.evaluate('window.__AQ.state()')
    c = next((x for x in st['cases'] if x['id'] == st['chat']['activeCaseId']), None)
    agent_in_chat = any(m['from'] == 'agent' for m in st['chat']['log'])
    check('[10] Recorrido guiado abre y recorre los 9 pasos', opened and steps == 9 and views == ['portal', 'aqua', 'aqua', 'panel', 'panel', 'aqua', 'panel', 'propuesta'], str(views))
    check('[10] El recorrido crea una sola fuga prioritaria, la transfiere y el usuario ve la respuesta',
          c is not None and c['type'] == 'fuga' and c['priority'] == 'alta' and c['handoff'] and c['status'] == 'en_gestion' and agent_in_chat and len(st['cases']) - n0 == 1,
          json.dumps({k: c[k] for k in ('id', 'type', 'priority', 'handoff', 'status')} if c else None))
    p.keyboard.press('Escape'); p.wait_for_timeout(80)
    check('[10] Escape cierra el recorrido y vuelve el botón flotante', p.is_hidden('#tour') and not p.evaluate("document.body.classList.contains('touring')"))
    ctx.close()
    ctx, p = new_page(360, 800)
    check('[10] En celular el botón del recorrido no ocupa la barra', p.is_hidden('#tour-open'))
    ctx.close()
    check('[10] Sin errores de JavaScript durante el recorrido', len(errors) == n_err, str(errors[n_err:n_err + 5]))

    # ---------- 7. Publicación por HTTP (como GitHub Pages): PWA sin conexión ----------
    import http.server, socketserver, threading, functools
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT.parent))
    handler.log_message = lambda *a, **k: None
    srv = socketserver.TCPServer(('127.0.0.1', 0), handler); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    ctx = browser.new_context(viewport={'width': 390, 'height': 844})
    p = ctx.new_page(); http_err = []
    p.on('pageerror', lambda e: http_err.append(str(e)))
    p.on('console', lambda m: http_err.append(m.text) if m.type == 'error' else None)
    p.on('request', lambda r: external.append(r.url) if not r.url.startswith(('file:', 'data:', 'blob:', f'http://127.0.0.1:{port}/')) else None)
    p.goto(f'http://127.0.0.1:{port}/{ROOT.name}/'); p.wait_for_timeout(300)
    p.evaluate('navigator.serviceWorker.ready'); p.wait_for_timeout(500)
    sw = p.evaluate('!!navigator.serviceWorker.controller') or (p.reload() or p.evaluate('!!navigator.serviceWorker.controller'))
    man = p.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(j=>j.name)")
    ctx.set_offline(True)
    p.reload(); p.wait_for_timeout(300)
    p.click('.tab[data-go="aqua"]'); say(p, 'Hay una fuga frente a mi casa')
    offline_ok = 'no avisa a la empresa' in last_aqua(p)
    ctx.close(); srv.shutdown()
    check('[7] Servida por HTTP: manifiesto y service worker activos', sw and man == 'Acuantioquia Smart · Demo', f'sw={sw}, manifest={man}')
    check('[7] Sin conexión, la app recarga y AQUA responde', offline_ok and not http_err, str(http_err[:3]))
    check('[6] Sin peticiones a servicios externos (incluida la prueba HTTP)', not external, str(external[:5]))
    browser.close()

# Páginas del PDF
try:
    import subprocess
    out = subprocess.run(['pdfinfo', str(pdf)], capture_output=True, text=True).stdout
    pages = int(re.search(r'Pages:\s+(\d+)', out).group(1))
    size = re.search(r'Page size:\s+(.*)', out).group(1)
    txt = subprocess.run(['pdftotext', str(pdf), '-'], capture_output=True, text=True).stdout
    check('[6] PDF de 2 hojas A4 sin texto de controles', pages == 2 and 'A4' in size and 'Guardar como PDF' not in txt and 'Teléfono:' not in txt, f'{pages} páginas, {size}')
except Exception as e:
    check('[6] PDF verificado con pdfinfo', False, str(e))

passed = sum(1 for r in results if r[1])
print(f'\n{passed}/{len(results)} verificaciones aprobadas')
(SHOTS / 'resultados.json').write_text(json.dumps([{'prueba': n, 'ok': o, 'detalle': d} for n, o, d in results], ensure_ascii=False, indent=1), encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
