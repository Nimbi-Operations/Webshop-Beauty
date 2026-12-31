// Is een productfoto vrijstaand (wit om het product heen) of een sfeerfoto met een eigen achtergrond? Een vrijstaand product
// krijgt ruimte om zich heen, een sfeerfoto vult het vak: anders oogt hij als een foto in een lijst. Dat staat niet in de
// gegevens, dus kijken we bij het laden naar de hoeken. Lukt dat niet (foto van een ander domein), dan staat er "onbekend" en
// blijft hij zoals hij was, behalve in een thema dat producten altijd heel laat zien.

/** onLoad van een foto: zet op het vak eromheen data-foto="sfeer" als geen hoek wit of doorzichtig is, "los" als ze dat alle vier zijn en anders "deels". */
export function fotoSoort(e) {
  const img = e.currentTarget; const vak = img.parentElement;
  if (!vak || !img.naturalWidth) return;
  try {
    const n = 12; const doek = document.createElement('canvas'); doek.width = n; doek.height = n;
    const c = doek.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0, n, n);
    const wit = (x, y) => { const [r, g, b, a] = c.getImageData(x, y, 1, 1).data; return a < 40 || Math.min(r, g, b) > 238; };
    const witte = [[0, 0], [n - 1, 0], [0, n - 1], [n - 1, n - 1]].filter(([x, y]) => wit(x, y)).length;
    vak.setAttribute('data-foto', !witte ? 'sfeer' : witte === 4 ? 'los' : 'deels');
  } catch { vak.setAttribute('data-foto', 'onbekend'); }
}
