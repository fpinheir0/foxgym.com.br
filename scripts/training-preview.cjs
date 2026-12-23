// Standalone review file with synthetic screenshots and locally rendered exercises.
const fs = require('node:fs')
const moves = require('../apps/mobile/lib/moves.json')
const screens = {
  criar: 'Criar ficha',
  modelos: 'Fichas prontas',
  personalizar: 'Preferências',
  editar: 'Editor',
  agachamento: 'Movimento no editor',
  supino: 'Supino reto',
  coach: 'Coach',
  conclusao: 'Conclusão',
  puxada:'Puxada frontal',
  legenda:'Legendas para o feed',
}
const data = (path, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path).toString('base64')
const items = [
  ...Object.entries(screens).map(([id, title]) => ({
    title,
    src: data('docs/screenshots/treinos/' + id + '-390.png', 'image/png'),
  })),
  ...Object.entries(moves).map(([title, id]) => ({
    title,
    src: data('apps/web/movements/' + id + '.mp4', 'video/mp4'),
    video: true,
  })),
]
fs.writeFileSync(
  'docs/treinos-local.html',
  `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TreinoLiga • Prévia local</title>
<style>*{box-sizing:border-box}body{background:#0a0a0a;color:white;font:16px system-ui;margin:0}main{max-width:1000px;margin:auto;padding:20px}header,nav{display:flex;gap:12px;align-items:center;justify-content:space-between}header{padding-bottom:20px}strong{font-size:25px;font-style:italic}span,small{color:#ff7900}section{display:grid;grid-template-columns:300px 1fr;gap:24px}article{align-self:start}button,select{background:#1c1c1e;border:1px solid #434343;color:white;padding:12px;border-radius:14px;font:inherit;cursor:pointer}select{width:100%;margin:8px 0 16px}button:hover,button[aria-pressed=true]{background:#ff7900;color:#0a0a0a}button{flex:1}p{color:#a1a1aa;line-height:1.5}figure{margin:0;text-align:center}video,img{max-width:100%;max-height:79vh;border-radius:20px;border:1px solid #303030}video{width:100%}h1{font-size:32px;line-height:1.08}@media(max-width:700px){section{display:block}p{font-size:14px}h1{font-size:24px}nav{margin-bottom:16px}main{padding:12px}img{max-height:unset}}</style>
<main><header><strong><span>Treino</span>Liga</strong><small>by StartFox</small></header><section><article><nav><button id="screens">${Object.keys(screens).length} telas</button><button id="videos">${Object.keys(moves).length} vídeos</button></nav><h1 id="title"></h1><label>Prévia local<select id="picker"></select></label><nav><button id="before">← Anterior</button><button id="after">Próximo →</button></nav><p id="note"></p></article><figure></figure></section></main>
<script>const all=${JSON.stringify(items)},get=id=>document.getElementById(id),picker=get('picker');let list=[]
function display(i){const index=(i+list.length)%list.length;picker.selectedIndex=index;const item=list[index];get('title').textContent=item.title;const media=document.createElement(item.video?'video':'img');media.src=item.src;media.alt=item.title;media.setAttribute('aria-label',item.title);media.controls=true;media.loop=true;media.playsInline=true;document.querySelector('figure').replaceChildren(media)}
function browse(v){list=all.filter(item=>!!item.video===v);if(v)list.sort((a,b)=>a.title.localeCompare(b.title,'pt-BR'));picker.replaceChildren(...list.map(item=>new Option(item.title)));get('screens').setAttribute('aria-pressed',!v);get('videos').setAttribute('aria-pressed',v);get('note').textContent=v?'Animações ilustrativas em revisão profissional. Use os controles para reproduzir.':'Capturas do aplicativo em 390 px com dados de teste. Os botões das capturas são ilustrativos.';display(0)}
get('screens').onclick=()=>browse(false);get('videos').onclick=()=>browse(true);get('before').onclick=()=>display(picker.selectedIndex-1);get('after').onclick=()=>display(picker.selectedIndex+1);picker.onchange=()=>display(picker.selectedIndex);browse(location.hash==='#videos')</script></html>`,
)
