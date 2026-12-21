"""Une todo en demo.html (un solo archivo, sin conexión)."""
import base64, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
css = re.sub(r'url\((fuentes/[^)]+)\)', lambda m: 'url(data:font/woff2;base64,'+base64.b64encode((R/m[1]).read_bytes()).decode()+')', (R/'estilos.css').read_text())
js = '\n'.join((R/'js'/f).read_text() for f in ['nucleo.js','demo-motor.js','cliente.js','panel.js'])
(R/'demo.html').write_text((R/'herramientas/demo-plantilla.html').read_text().replace('/*CSS*/', css).replace('/*JS*/', js.replace('</script','<\\/script')))
