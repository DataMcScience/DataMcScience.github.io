const $ = s => document.querySelector(s);
const el = (t, p = {}, ...k) => { const e = document.createElement(t); Object.assign(e, p); k.flat().forEach(c => e.append(c)); return e; };
const toast = t => { const x = $('#toast'); x.textContent = t; x.style.display = 'block'; setTimeout(() => x.style.display = 'none', 2500); };
// Fonds : déposer sapin.jpg, laponie.jpg, montagne.jpg, aurore.jpg dans le dossier fonds/ (sinon dégradé de secours)
const BG = {
  sapin: ['Sapin et cadeaux', 'linear-gradient(#0b3d2e,#7a1f1f)'],
  laponie: ['Laponie sous la neige', 'linear-gradient(#cfe3f1,#5f86a8)'],
  montagne: ['Montagne et fondue', 'linear-gradient(#5b4636,#c98f3b)'],
  aurore: ['Nuit et aurore boréale', 'linear-gradient(#050a24,#0f6b5a)'],
  renne:['Renne & neige', 'linear-gradient(#0b3d2e,#7a1f1f)']
};
const bgCss = k => `url(fonds/${k}.jpg) center/cover, ${(BG[k] || BG.sapin)[1]}`;
const filled = c => !!c && !!((c.type === 'text' && c.message) || (c.type === 'video' && c.url) || (c.type === 'photo' && c.photo));
// Dernière case ouvrable : décembre = jour du mois, janvier = tout, autres mois = rien.
// Aperçu : ajouter ?jour=5 à l'adresse pour simuler le 5 décembre.
const today = () => {
  const q = +new URLSearchParams(location.search).get('jour');
  if (q >= 1 && q <= 24) return q;
  const d = new Date(), m = d.getMonth();
  return m === 11 ? Math.min(24, d.getDate()) : m === 0 ? 24 : 0;
};
const shrink = f => new Promise(ok => {
  const i = new Image();
  i.onload = () => { const k = Math.min(1, 1000 / Math.max(i.width, i.height)), c = el('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .7)); };
  i.src = URL.createObjectURL(f);
});
function embed(u) {
  try {
    const x = new URL(u); let id;
    if (x.hostname.includes('youtu.be')) id = x.pathname.slice(1);
    else if (x.hostname.includes('youtube.com')) id = x.searchParams.get('v') || (x.pathname.match(/\/(embed|shorts)\/([^/?]+)/) || [])[2];
    if (id) return 'https://www.youtube.com/embed/' + id + '?autoplay=1';
    if (x.hostname.includes('vimeo.com')) { const m = x.pathname.match(/(\d+)/); if (m) return 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1'; }
    return u;
  } catch { return u; }
}
