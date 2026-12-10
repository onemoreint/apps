"""Prueba de punta a punta del Cotizador Drywall en un navegador real.

Uso:  python3 -m http.server 8765  (desde cotizador-drywall/)
      python3 tests/e2e.py [carpeta_capturas]
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = 'http://localhost:8765/'
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/cotizador-capturas')
OUT.mkdir(parents=True, exist_ok=True)
errores = []

with sync_playwright() as p:
    nav = p.chromium.launch()
    pag = nav.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    pag.on('console', lambda m: m.type == 'error' and errores.append(m.text))
    pag.on('pageerror', lambda e: errores.append(str(e)))
    pag.goto(URL)
    pag.wait_for_selector('.partida')

    # Mi negocio
    pag.click('[data-ir="ajustes"]')
    pag.fill('#a-negocio', 'Drywall y Acabados Pérez')
    pag.fill('#a-responsable', 'Carlos Pérez')
    pag.fill('#a-tel', '300 555 1234')
    pag.screenshot(path=OUT / '4-mi-negocio.png', full_page=True)

    # Cotización: ciudad intermedia, nivel alto, muro 20 m² (ejemplo de la guía)
    pag.click('[data-ir="cotizar"]')
    pag.fill('#c-nombre', 'María Gómez')
    pag.fill('#c-tel', '3001234567')
    pag.fill('#c-obra', 'Apto 302, división de alcoba')
    pag.select_option('#ciudad', 'intermedia')
    pag.click('[data-nivel="1"]')
    pag.fill('.partida [data-campo="cantidad"]', '20')
    pag.select_option('.partida [data-campo="pinturaId"]', 'pintura-vinilo')
    pag.select_option('.partida [data-campo="pinturaCaras"]', '1')
    pag.fill('.partida [data-campo="pinturaPrecioManual"]', '10.000')
    expect(pag.locator('#total')).to_have_text('$750.000')

    # Cielo por medidas + cenefa + factor altura + otro cargo
    pag.click('[data-agregar="cielo"]')
    cielo = pag.locator('.partida').nth(1)
    cielo.locator('[data-campo="medidas"]').check()
    cielo = pag.locator('.partida').nth(1)
    cielo.locator('[data-campo="largo"]').fill('4')
    cielo.locator('[data-campo="alto"]').fill('3')
    expect(cielo.locator('[data-campo="cantidad"]')).to_have_value('12')
    pag.click('[data-agregar="especial"]')
    pag.locator('.partida').nth(2).locator('[data-campo="cantidad"]').fill('14')
    pag.locator('[data-factor="altura"] [data-f="on"]').check()
    pag.click('[data-accion="agregar-otro"]')
    pag.fill('[data-o="concepto"]', 'Transporte')
    pag.fill('[data-o="valor"]', '40.000')
    total = pag.inner_text('#total')
    print('Total con 3 partidas:', total)
    pag.screenshot(path=OUT / '1-cotizar.png', full_page=True)

    # Ver cotización (asigna número y guarda)
    pag.click('[data-accion="ver"]')
    expect(pag.locator('.doc-num strong')).to_have_text('COT-0001')
    expect(pag.locator('.doc-totales .gran .num')).to_have_text(total)
    pag.screenshot(path=OUT / '2-vista-movil.png', full_page=True)
    pag.set_viewport_size({'width': 1100, 'height': 900})
    pag.screenshot(path=OUT / '2-vista-escritorio.png', full_page=True)
    pag.emulate_media(media='print')
    pag.pdf(path=str(OUT / 'cotizacion-ejemplo.pdf'), format='Letter', print_background=True)
    pag.emulate_media(media='screen')
    pag.set_viewport_size({'width': 390, 'height': 844})

    # Guardadas: sigue ahí tras recargar
    pag.reload()
    pag.click('[data-ir="historial"]')
    expect(pag.locator('.guardada')).to_have_count(1)
    pag.screenshot(path=OUT / '3-guardadas.png', full_page=True)
    pag.click('[data-g-acc="duplicar"]')
    expect(pag.locator('#num-cot')).to_have_text('Nueva')
    expect(pag.locator('#total')).to_have_text(total)

    nav.close()

print('Errores de consola:', errores or 'ninguno')
sys.exit(1 if errores else 0)
