// olc_youtube.js — referans kanalın bir Short'unu tarayıcıda ölçer (tools/olc.py ile aynı formüller).
// Kullanım: YouTube'da Short'u aç, Chrome DevTools > Console'a bu dosyanın tamamını yapıştır, Enter.
// Çıktı: 10 karenin her biri için [parlaklık, karanlık %, parlak %, doygunluk, kontrast, sıcaklık, siyah %, renklilik].
// 4–5 Short ölçün, sonuçları kanallar/<kanal>/referans_olcum.json'a ortanca ve p25–p75 olarak yazın.
// Not: videonun piksellerini yalnızca okur, hiçbir şey indirmez ya da kaydetmez.
(async () => {
const v=[...document.querySelectorAll('video')].find(x=>x.videoWidth>0 && x.getBoundingClientRect().width>100);
v.muted=true; v.pause();
const W=270,H=480, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d',{willReadFrequently:true});
const out=[];
for (const k of [.06,.15,.24,.33,.42,.51,.6,.69,.78,.9]) {
  v.currentTime=v.duration*k; await new Promise(r=>{ v.onseeked=r; setTimeout(r,3000); }); await new Promise(r=>setTimeout(r,250));
  g.drawImage(v,0,0,W,H); const d=g.getImageData(0,0,W,H).data; const n=W*H;
  let sY=0,sY2=0,sh=0,hi=0,sS=0,warm=0,ink=0,rg=[],yb=[];
  for(let i=0;i<d.length;i+=4){const R=d[i],G=d[i+1],B=d[i+2];const Y=(.2126*R+.7152*G+.0722*B)/2.55;sY+=Y;sY2+=Y*Y;if(Y<30)sh++;if(Y>85)hi++;
    const mx=Math.max(R,G,B),mn=Math.min(R,G,B);const S=mx?(mx-mn)/mx:0;sS+=S;warm+=(R-B)/2.55;if(Y<14&&S<.6)ink++;rg.push(R-G);yb.push(.5*(R+G)-B);}
  const m=a=>a.reduce((x,y)=>x+y,0)/a.length, sd=a=>{const mu=m(a);return Math.sqrt(m(a.map(x=>(x-mu)**2)))};
  const col=Math.sqrt(sd(rg)**2+sd(yb)**2)+.3*Math.sqrt(m(rg)**2+m(yb)**2);
  const mY=sY/n; out.push([+mY.toFixed(1),+(100*sh/n).toFixed(1),+(100*hi/n).toFixed(1),+(100*sS/n).toFixed(1),+Math.sqrt(sY2/n-mY*mY).toFixed(1),+(warm/n).toFixed(1),+(100*ink/n).toFixed(2),+col.toFixed(1)]);
}
console.log(JSON.stringify(out)); return out;
})();
