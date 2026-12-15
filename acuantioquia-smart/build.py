#!/usr/bin/env python3
"""Une shell.html + styles.css + app.js (con gallery.js y tour.js) en un único HTML autocontenido."""
import pathlib
root = pathlib.Path(__file__).parent
shell = (root/'src/shell.html').read_text(encoding='utf-8')
css = (root/'src/styles.css').read_text(encoding='utf-8')
js = (root/'src/app.js').read_text(encoding='utf-8')
gal = (root/'src/gallery.js').read_text(encoding='utf-8')
tour = (root/'src/tour.js').read_text(encoding='utf-8')
assert '/*__GALLERY__*/' in js
js = js.replace('/*__GALLERY__*/', gal)
assert '/*__TOUR__*/' in js
js = js.replace('/*__TOUR__*/', tour)
assert '</script' not in js.lower()
out = shell.replace('/*__CSS__*/', css).replace('/*__JS__*/', js)
(root/'index.html').write_text(out, encoding='utf-8')
print('OK', len(out.encode()), 'bytes →', root/'index.html')
