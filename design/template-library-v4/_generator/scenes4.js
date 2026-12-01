const {S,W,H}=require('./scenes3.js');
let u=5000;const id=n=>n+(++u);
function rng(seed){let s=seed>>>0||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const lg=(i,stops,x2=0,y2=1)=>`<linearGradient id="${i}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const blur=(i,s)=>`<filter id="${i}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
const spark=(x,y,r,c,o=1)=>`<path d="M${x} ${y-r} Q${x} ${y} ${x+r} ${y} Q${x} ${y} ${x} ${y+r} Q${x} ${y} ${x-r} ${y} Q${x} ${y} ${x} ${y-r}Z" fill="${c}" opacity="${o}"/>`;
const dust=(n,y0,y1,c,seed)=>{const r=rng(seed);let s='';for(let i=0;i<n;i++){const x=r()*W,y=y0+r()*(y1-y0),k=r();s+=k>.85?spark(x,y,4+r()*6,c,.9):`<circle cx="${x}" cy="${y}" r="${r()*1.6+.4}" fill="${c}" opacity="${.35+r()*.6}"/>`}return s};
// eucalyptus branches on ivory
const branch=(x,y,len,ang,c,seed,k=1)=>{const r=rng(seed);let s=`<g transform="translate(${x} ${y}) rotate(${ang}) scale(${k})"><path d="M0 0 Q${len*.15} ${-len*.5} 0 ${-len}" stroke="${c}" stroke-width="2" fill="none"/>`;
 for(let t=.08;t<1;t+=.1){const yy=-len*t,xx=len*.15*4*t*(1-t)*.5;[-1,1].forEach(sd=>{const rr=10+r()*7;s+=`<ellipse cx="${xx+sd*(rr+2)}" cy="${yy}" rx="${rr}" ry="${rr*.8}" fill="${c}" opacity="${.55+r()*.35}" transform="rotate(${sd*20} ${xx+sd*(rr+2)} ${yy})"/>`})}return s+'</g>'};
S.eucalyptus=p=>{const g=id('g');let s=`<defs>${lg(g,[[0,p.light],[1,p.sky]])}</defs><rect width="${W}" height="${H}" fill="url(#${g})"/>`;
 s+=branch(-10,330,300,40,p.mid,3)+branch(30,280,240,70,p.deep,4,.9)+branch(400,620,320,-140,p.mid,5)+branch(380,700,260,-110,p.deep,6,.9)+branch(-20,860,220,30,p.mid,7,.8);
 s+=`<rect x="34" y="34" width="${W-68}" height="${H-68}" rx="2" fill="none" stroke="${p.accent}" stroke-width="1.2"/>`+dust(20,60,800,p.accent,13);return s};
// sheer curtains
S.voile=p=>{const g=id('g'),b=id('b'),c=id('g');let s=`<defs>${lg(g,[[0,p.sky],[1,p.light]])}${lg(c,[[0,p.mid,.55],[.5,'#fff',.9],[1,p.mid,.35]],1,0)}${blur(b,3)}</defs><rect width="${W}" height="${H}" fill="url(#${g})"/>`;
 s+=`<circle cx="195" cy="380" r="120" fill="${p.accent}" opacity=".18" filter="url(#${b})"/>`;
 const side=(dir)=>{let t='';for(let i=0;i<6;i++){const x0=dir<0?i*22:W-i*22;const x1=dir<0?60+i*14:W-60-i*14;t+=`<path d="M${x0} 0 C ${x0+dir*-30} 200, ${x1} 330, ${x1-dir*-4} 430 C ${x1} 560, ${x0+dir*-10} 700, ${x0} ${H} L ${dir<0?0:W} ${H} L ${dir<0?0:W} 0Z" fill="url(#${c})" opacity=".6" stroke="${p.deep}" stroke-opacity=".3" stroke-width=".8" filter="url(#${b})"/>`}
  const tx=dir<0?92:W-92;t+=`<path d="M${tx-22} 430 q22 12 44 0" stroke="${p.deep}" stroke-width="3" fill="none"/><circle cx="${tx}" cy="438" r="5" fill="${p.deep}"/>`;return t};
 s+=side(-1)+side(1)+`<rect x="0" y="0" width="${W}" height="14" fill="${p.deep}" opacity=".7"/>`+dust(18,80,700,p.deep,21);return s};
// light summit
S.summitLight=p=>{const g=id('g'),b=id('b');return `<defs>${lg(g,[[0,p.light],[1,p.sky]],1,1)}${blur(b,60)}</defs><rect width="${W}" height="${H}" fill="url(#${g})"/><circle cx="330" cy="180" r="170" fill="${p.mid}" opacity=".35" filter="url(#${b})"/><circle cx="40" cy="620" r="180" fill="${p.accent}" opacity=".3" filter="url(#${b})"/><circle cx="195" cy="420" r="150" fill="none" stroke="${p.deep}" stroke-opacity=".25"/><circle cx="195" cy="420" r="110" fill="none" stroke="${p.deep}" stroke-opacity=".15"/><text x="40" y="690" font-family="Outfit" font-weight="600" font-size="64" fill="${p.ink}" letter-spacing="-1">SUMMIT</text><rect x="42" y="706" width="70" height="5" fill="${p.accent}"/><text x="42" y="740" font-family="Outfit" font-size="16" letter-spacing="6" fill="${p.ink}" opacity=".7">TUNIS · 2026</text>`};
// light tech
S.techLight=p=>{const b=id('b');let s=`<defs>${blur(b,50)}</defs><rect width="${W}" height="${H}" fill="${p.light}"/><circle cx="300" cy="300" r="160" fill="${p.mid}" opacity=".28" filter="url(#${b})"/><circle cx="90" cy="560" r="140" fill="${p.accent}" opacity=".25" filter="url(#${b})"/>`;
 for(let y=20;y<H;y+=26)for(let x=13;x<W;x+=26)s+=`<circle cx="${x}" cy="${y}" r="1.2" fill="${p.ink}" opacity=".16"/>`;
 s+=`<path d="M40 700 h80 l30 -30 h120 l30 30 h50" stroke="${p.deep}" stroke-width="2" fill="none"/><circle cx="150" cy="670" r="5" fill="${p.accent}"/><circle cx="300" cy="700" r="5" fill="${p.accent}"/><path d="M60 200 l40 -40 h100" stroke="${p.deep}" stroke-width="2" fill="none" opacity=".7"/><text x="40" y="620" font-family="Outfit" font-weight="600" font-size="40" fill="${p.ink}">&lt;/&gt; DevDays</text>`;return s};
S.kairouanLight=p=>{const g=id('g'),b=id('b');let s=`<defs>${lg(g,[[0,p.light],[.7,p.sky]])}${blur(b,30)}</defs><rect width="${W}" height="${H}" fill="url(#${g})"/>`+dust(30,40,420,p.deep,17);
 s+=`<circle cx="290" cy="190" r="70" fill="${p.accent}" opacity=".45" filter="url(#${b})"/><circle cx="290" cy="190" r="30" fill="${p.accent}"/>`;
 const c=p.mid;s+=`<g fill="${c}"><rect x="60" y="330" width="90" height="330"/><rect x="72" y="270" width="66" height="62"/><rect x="84" y="225" width="42" height="46"/><path d="M84 225 a21 21 0 0 1 42 0Z"/>`;
 for(let x=150;x<W;x+=60)s+=`<path d="M${x} 660 V540 a30 30 0 0 1 60 0 V660Z"/>`;s+=`<rect x="0" y="520" width="${W}" height="16"/><path d="M230 520 a48 48 0 0 1 96 0Z"/><rect x="0" y="660" width="${W}" height="184"/></g>`;
 for(let x=150;x<W;x+=60)s+=`<path d="M${x+12} 660 V548 a18 18 0 0 1 36 0 V660Z" fill="${p.light}" opacity=".7"/>`;s+=`<rect x="95" y="360" width="20" height="34" rx="10" fill="${p.light}" opacity=".8"/><line x1="0" y1="660" x2="${W}" y2="660" stroke="${p.deep}" stroke-width="1.5"/>`;return s};
S.guirlandesLight=p=>{const g=id('g'),b=id('b');let s=`<defs>${lg(g,[[0,p.sky],[1,p.light]])}${blur(b,6)}</defs><rect width="${W}" height="${H}" fill="url(#${g})"/>`;
 [[120,60],[230,90],[340,70]].forEach(([y,sag])=>{const d=`M-10 ${y} Q195 ${y+sag*2} 400 ${y}`;s+=`<path d="${d}" stroke="${p.mid}" stroke-width="1.4" fill="none"/>`;for(let t=0.04;t<1;t+=0.07){const x=-10+410*t,yy=(1-t)*(1-t)*y+2*(1-t)*t*(y+sag*2)+t*t*y;s+=`<line x1="${x}" y1="${yy}" x2="${x}" y2="${yy+4}" stroke="${p.mid}" stroke-width="1.4"/><circle cx="${x}" cy="${yy+8}" r="13" fill="${p.accent}" opacity=".55" filter="url(#${b})"/><circle cx="${x}" cy="${yy+8}" r="5" fill="${p.accent}"/><circle cx="${x-1.5}" cy="${yy+6.5}" r="1.8" fill="#fff"/>`}});
 s+=`<path d="M0 844 V700 Q40 640 70 690 Q110 600 150 680 Q190 630 220 700 Q270 610 310 690 Q350 640 390 680 V844Z" fill="${p.deep}"/>`;return s};
module.exports={S,W,H};
