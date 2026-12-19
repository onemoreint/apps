// Utilidades compartidas: copiar textos y recordar casillas en este teléfono.
(function () {
  const KEY = 'ig-' + location.pathname;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}

  const boxes = [...document.querySelectorAll('ul.check input[type=checkbox]')];
  boxes.forEach((b, i) => {
    b.id = b.id || 'c' + i;
    const lbl = b.nextElementSibling;
    if (lbl && lbl.tagName === 'LABEL') lbl.htmlFor = b.id;
    b.checked = !!saved[b.id];
    b.addEventListener('change', () => {
      saved[b.id] = b.checked;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
      progress();
    });
  });

  function progress() {
    const bar = document.querySelector('.bar i');
    const txt = document.getElementById('avance');
    if (!bar || !boxes.length) return;
    const done = boxes.filter(b => b.checked).length;
    const pct = Math.round((done / boxes.length) * 100);
    bar.style.width = pct + '%';
    if (txt) txt.textContent = done + ' de ' + boxes.length + ' tareas (' + pct + ' %)';
  }
  progress();

  document.querySelectorAll('.box').forEach(box => {
    const btn = document.createElement('button');
    btn.className = 'copy';
    btn.type = 'button';
    btn.textContent = 'Copiar';
    btn.addEventListener('click', async () => {
      const clone = box.cloneNode(true);
      clone.querySelectorAll('b.lbl, button').forEach(n => n.remove());
      const text = clone.innerText.trim();
      try { await navigator.clipboard.writeText(text); }
      catch (e) {
        const t = document.createElement('textarea');
        t.value = text; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); } catch (_) {}
        t.remove();
      }
      btn.textContent = '¡Copiado!'; btn.classList.add('ok');
      setTimeout(() => { btn.textContent = 'Copiar'; btn.classList.remove('ok'); }, 1600);
    });
    box.appendChild(btn);
  });
})();
