const {S,W,H}=require('./scenes4.js');const fs=require('fs');const {chromium}=require('playwright');const D=require('./data4.js');
const OUT=process.argv[2]||'out';const only=process.argv[3];
const FONTS='family=Instrument+Serif:ital@0;1&family=Outfit:wght@300;400;500;600&family=Alexandria:wght@300;400;600&family=Readex+Pro:wght@300;400;600&family=Tajawal:wght@400;500;700';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const svg=(t,p)=>`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;inset:0">${S[t.scene](p)}</svg>`;
function phone(inner,w){const k=w/W;return `<div class="phone" style="width:${w+16}px;height:${H*k+16}px"><div style="width:${W}px;height:${H}px;transform:scale(${k});transform-origin:0 0;position:relative;overflow:hidden">${inner}</div></div>`}
function closed(t,p,w,labels=true){return phone(svg(t,p)+(labels?`<div class="glass top ${t.dark?'dk':''}">${PLQ[t.event]||'Famille Ben Salah'}</div><div class="glass tap ${t.dark?'dk':''}">Touchez pour ouvrir · اضغط للفتح</div>`:''),w)}
const EVT={wedding:['MARIAGE · حفل زفاف','Yasmine <i>&amp;</i> Karim','ياسمين و كريم','Samedi 18 juillet 2026 · 21h00','السبت 18 جويلية 2026','Espace Les Oliviers, Sousse',null,['Je serai là','Je ne peux pas']],
kteb:['KTEB EL KTAB · كتب الكتاب','Yasmine <i>&amp;</i> Karim','ياسمين و كريم','Vendredi 17 juillet 2026 · 20h00','الجمعة 17 جويلية 2026','Dar Ben Salah, Kairouan',null,['Je serai là','Je ne peux pas']],
khotba:['FIANÇAILLES · خطوبة','Yasmine <i>&amp;</i> Karim','ياسمين و كريم','Dimanche 12 avril 2026 · 17h00','الأحد 12 أفريل 2026','Villa Jasmin, La Marsa',null,['Je serai là','Je ne peux pas']],
henna:['SOIRÉE DU HENNÉ · ليلة الحنّة','Yasmine','ياسمين','Jeudi 16 juillet 2026 · 19h00','الخميس 16 جويلية 2026','Maison familiale, Djerba',null,['Je serai là','Je ne peux pas']],
week:['SEMAINE DE FÊTE · أسبوع العرس','Yasmine <i>&amp;</i> Karim','ياسمين و كريم','Du 16 au 20 juillet 2026','من 16 إلى 20 جويلية 2026','5 cérémonies · 1 seul lien',null,['Voir mes invitations','Répondre']],
birthday:['ANNIVERSAIRE · عيد ميلاد','Lina, 7 ans','لينا، 7 سنوات','Samedi 9 mai 2026 · 15h00','السبت 9 ماي 2026','Parc Ennahli, Ariana',null,['Je viens','Je ne peux pas']],
party:['SOIRÉE · سهرة','Les 30 ans de Sarah','سارة تحتفل بعيدها الثلاثين','Samedi 3 octobre 2026 · 21h00','السبت 3 أكتوبر 2026','Rooftop Le Phare, Gammarth',null,['Je viens','Je ne peux pas']],
baby:['NAISSANCE · مولود جديد','Bienvenue Adam','مرحبا آدم','Dimanche 14 juin 2026 · 16h00','الأحد 14 جوان 2026','Chez la famille Trabelsi, Sfax',null,['Je viens','Je ne peux pas']],
conference:['CONFÉRENCE · مؤتمر','Forum Tunisie Digitale','منتدى تونس الرقمية','Jeudi 15 octobre 2026 · 9h00','الخميس 15 أكتوبر 2026','Palais des Congrès, Tunis',[['09:00','Accueil & café'],['10:00','Keynote d\'ouverture'],['14:00','Ateliers']],['S\'inscrire','Programme']],
gala:['DÎNER DE GALA · عشاء رسمي','Les 20 ans de Medina Tech','عشرون سنة ميدينا تك','Vendredi 11 décembre 2026 · 20h00','الجمعة 11 ديسمبر 2026','Hôtel Le Belvédère, Tunis',null,['Je serai présent','Je ne peux pas']]};
const PLQ={conference:'Invitation · Mme Amira Gharbi',gala:'Invitation · M. Ahmed Trabelsi',party:'Pour toi, Ines',birthday:'Pour la famille Chaabane',baby:'Pour la famille Chaabane'};
function opened(t,p,w){const [lat,ar]=t.fonts;const e=EVT[t.event]||EVT.wedding;const fg=t.dark?'#fff':p.ink;const acc=t.dark?p.sky:p.deep;
 const long=e[1].replace(/<[^>]+>/g,'').length>17;const fs=lat=='Outfit'?(long?30:38):(long?38:50);
 const inner=svg(t,p)+`<div class="card ${t.dark?'dk':''}" style="color:${fg};${e[6]?'top:150px':''}">
 <div class="ev" style="color:${acc}">${e[0]}</div>
 <div class="nm" style="font-family:'${lat}';font-size:${fs}px">${e[1].replace('<i>','<i style="color:'+acc+'">')}</div>
 <div class="nma" style="font-family:'${ar}';font-size:${long?26:34}px">${e[2]}</div>
 <div class="ln" style="background:${acc}"></div>
 <div class="dt">${e[3]}</div><div class="dta">${e[4]}</div>
 <div class="vn">${e[5]} · <u>Voir la carte</u></div>
 ${e[6]?`<div class="ag">${e[6].map(([h,l])=>`<div><b style="color:${acc}">${h}</b><span>${l}</span></div>`).join('')}</div>`:''}
 <div class="bt"><span style="background:${t.dark?p.accent:p.deep};color:${t.dark&&t.event=='party'?'#0B0F24':'#fff'}">${e[7][0]}</span><span class="o" style="border-color:${fg}55">${e[7][1]}</span></div>
 <div class="mu" style="background:${fg}14">${['conference','gala'].includes(t.event)?'AR | FR | EN':'♪ &nbsp;❚❚ &nbsp;&nbsp; AR | FR'}</div></div>`;return phone(inner,w)}
function sw(pal){const keys=[['light','Background'],['sky','Sky'],['mid','Mid'],['deep','Deep'],['accent','Accent']];return `<div class="sw">${keys.map(([k])=>`<span style="background:${pal[k]}" title="${pal[k]}"></span>`).join('')}<b>${esc(pal.n)}</b></div>`}
const css=`*{box-sizing:border-box;margin:0}body{font-family:Outfit,sans-serif;color:#14213D;background:#F4F7FA}
.board{width:1880px;height:1000px;display:flex;gap:46px;padding:56px;align-items:center;background:linear-gradient(135deg,#F7FAFC,#EAF2F7)}
.info{width:520px;flex:none;align-self:stretch;display:flex;flex-direction:column;gap:18px}.tg{display:flex;gap:10px;align-items:center;font-size:14px;letter-spacing:3px;text-transform:uppercase;color:#3B6FB0;font-weight:500}.tg .l{background:#14213D;color:#fff;border-radius:20px;padding:4px 12px;letter-spacing:2px;font-size:12px}
h1{font-family:'Instrument Serif';font-weight:400;font-size:76px;line-height:1}.lb{font-size:12px;letter-spacing:2.5px;text-transform:uppercase;color:#7A8699;font-weight:500;margin-bottom:4px}.tx{font-size:18px;line-height:1.5;font-weight:300}
.sw{display:flex;align-items:center;gap:0;margin:6px 0}.sw span{width:34px;height:34px;border-radius:50%;margin-right:-8px;border:3px solid #fff;box-shadow:0 2px 6px #0001}.sw b{margin-left:20px;font-weight:500;font-size:15px}
.foot{margin-top:auto;font-size:13px;color:#8A94A6;line-height:1.5}
.phone{border-radius:44px;padding:8px;background:#11151C;box-shadow:0 30px 60px #14213D30;flex:none;overflow:hidden}.phone>div{border-radius:38px}
.col{display:flex;flex-direction:column;align-items:center;gap:14px}.cap{font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#7A8699;font-weight:500}
.glass{position:absolute;left:50%;transform:translateX(-50%);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.7);border-radius:30px;padding:10px 22px;font-size:15px;white-space:nowrap;color:#14213D}
.glass.top{top:54px;font-family:'Instrument Serif';font-size:20px}.glass.tap{bottom:50px;font-family:Outfit}.glass.dk{background:rgba(10,15,40,.35);border-color:rgba(255,255,255,.25);color:#fff}
.card{position:absolute;left:22px;right:22px;top:200px;border-radius:30px;backdrop-filter:blur(22px) saturate(1.2);-webkit-backdrop-filter:blur(22px);background:rgba(255,255,255,.62);border:1px solid rgba(255,255,255,.8);display:flex;flex-direction:column;align-items:center;padding:42px 20px 22px;text-align:center;box-shadow:0 20px 40px #0001}
.card.dk{background:rgba(8,12,35,.42);border-color:rgba(255,255,255,.22)}
.ev{font-size:12.5px;letter-spacing:3px;font-weight:500}.nm{font-size:50px;line-height:1.05;margin-top:26px}.nm i{font-style:italic}.nma{font-size:34px;margin-top:10px;direction:rtl}.ln{width:46px;height:2px;margin:26px 0 22px;border-radius:2px}
.dt{font-size:18px;font-weight:400}.dta{font-family:'Readex Pro';font-size:16px;margin-top:6px;opacity:.8}.vn{font-size:15px;margin-top:18px;opacity:.75;font-weight:300}
.bt{display:flex;gap:10px;margin-top:30px}.ag{width:100%;margin-top:20px;border-top:1px solid currentColor;border-color:rgba(127,127,127,.3)}.ag div{display:flex;gap:16px;padding:9px 4px;border-bottom:1px solid rgba(127,127,127,.2);font-size:15px;text-align:left}.ag b{font-weight:600;width:52px}.bt span{border-radius:30px;padding:14px 20px;font-size:15px;font-weight:500}.bt .o{border:1.5px solid}.mu{margin-top:18px;border-radius:20px;padding:8px 18px;font-size:13px}
.var{display:flex;flex-direction:column;gap:12px;align-items:center}.var .sw{margin:2px 0 8px}.var .sw b{font-size:13px}`;
const page=b=>`<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?${FONTS}&display=block" rel="stylesheet"><style>${css}</style></head><body>${b}</body></html>`;
const slug=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/'/g,'').replace(/[^A-Za-z0-9]+/g,'_');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1880,height:1000},deviceScaleFactor:1.5});fs.mkdirSync(OUT+'/_closed',{recursive:true});
 for(const t of D){if(only&&!only.split(',').includes(t.code))continue;const p=t.pal[0];
  const body=`<div class="board"><div class="info"><div class="tg">${t.themeT}${t.launch?'<span class="l">Launch</span>':''}</div><h1>${esc(t.name)}</h1>
  <div><div class="lb">The idea</div><div class="tx">${esc(t.idea)}</div></div><div><div class="lb">Opening (when the guest taps)</div><div class="tx">${esc(t.opening)}</div></div>
  <div><div class="lb">Best for</div><div class="tx">${esc(t.fit)}</div></div><div><div class="lb">Fonts</div><div class="tx">${t.fonts.join(' + ')} (free Google Fonts)</div></div>
  <div><div class="lb">3 palettes</div>${t.pal.map(sw).join('')}</div><div class="foot">Concept preview, not final artwork. Names, date and venue are examples.</div></div>
  <div class="col"><div class="cap">1 · Before opening</div>${closed(t,p,330)}</div><div class="col"><div class="cap">2 · After opening</div>${opened(t,p,330)}</div>
  <div class="var"><div class="cap">Other palettes</div>${[1,2].map(i=>closed(t,t.pal[i],160,false)+sw(t.pal[i])).join('')}</div></div>`;
  await pg.setContent(page(body),{waitUntil:'networkidle'});await pg.evaluate(()=>document.fonts.ready);
  const dir=`${OUT}/${t.theme}`;fs.mkdirSync(dir,{recursive:true});const f=`${dir}/${t.launch?'LAUNCH_':''}${t.code}_${slug(t.name)}.png`;
  await pg.locator('.board').screenshot({path:f});await pg.locator('.phone').first().screenshot({path:`${OUT}/_closed/${t.code}.png`});console.log(f)}
 await b.close()})();
