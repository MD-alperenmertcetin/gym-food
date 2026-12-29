// Antrenman sonu özeti ve paylaşım kartı
import { renderView } from './gezinti.js';
import { ozetKopegi } from './kopek.js';
import { escapeHtml, getLocalDateKey, showAppToast } from './ortak.js';

const fmtKg = value => `${Math.round(Number(value)||0).toLocaleString('tr-TR')} kg`;

function secondsFromClock(clock){
  const p=String(clock||'00:00').split(':').map(v=>Number(v)||0);
  if(p.length===3)return p[0]*3600+p[1]*60+p[2];
  if(p.length===2)return p[0]*60+p[1];
  return p[0]||0;
}

function humanDuration(clock){
  const total=secondsFromClock(clock), mins=Math.floor(total/60), secs=total%60;
  if(mins>0)return secs?`${mins} dk ${secs} sn`:`${mins} dk`;
  return `${secs} sn`;
}

function exerciseStats(ex){
  const details=Array.isArray(ex.setDetails)?ex.setDetails:[];
  const work=details.filter(s=>s && s.type!=='W');
  const warm=details.filter(s=>s && s.type==='W');
  const sets=work.length || Math.max(0,Number(ex.sets)||0);
  const reps=work.length?work.reduce((n,s)=>n+(Number(s.r)||0),0):Math.round((Number(ex.repsAvg)||0)*sets);
  return {sets,reps,warm: warm.length,volume:Number(ex.volume)||0};
}

function downloadWorkoutShareCard(entry, prCount) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) { showAppToast('Paylaşım kartı oluşturulamadı.'); return; }
  const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
  bg.addColorStop(0, '#11151b');
  bg.addColorStop(1, '#050607');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = '#c6f432';
  ctx.fillRect(80, 120, 920, 8);
  ctx.font = '700 54px Inter, sans-serif';
  ctx.fillText('TRAK FITNESS', 82, 205);
  ctx.fillStyle = '#f3f5f8';
  ctx.font = '800 88px Arial, sans-serif';
  ctx.fillText('WORKOUT', 80, 440);
  ctx.fillText('COMPLETE', 80, 540);
  ctx.fillStyle = '#c6f432';
  ctx.font = '700 36px Arial, sans-serif';
  ctx.fillText(String(entry.dayLabel || 'Antrenman').slice(0, 32), 84, 625);
  const metrics = [
    ['TOPLAM TONAJ', `${Math.round(entry.totalVolume || 0).toLocaleString('tr-TR')} kg`],
    ['SÜRE', entry.duration || '—'],
    ['KIRILAN PR', String(prCount)],
    ['TARİH', entry.dateStr || new Date().toLocaleDateString('tr-TR')]
  ];
  metrics.forEach(([label, value], i) => {
    const y = 790 + i * 210;
    ctx.fillStyle = '#1b1f29';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(80, y, 920, 160, 24);
    else ctx.rect(80, y, 920, 160);
    ctx.fill();
    ctx.fillStyle = '#8c96a7';
    ctx.font = '600 26px Arial, sans-serif';
    ctx.fillText(label, 116, y + 52);
    ctx.fillStyle = '#f3f5f8';
    ctx.font = '700 52px Arial, sans-serif';
    ctx.fillText(String(value).slice(0, 34), 116, y + 118);
  });
  ctx.fillStyle = '#8c96a7';
  ctx.font = '500 25px Arial, sans-serif';
  ctx.fillText('Güç, emek ve istikrar.', 82, 1710);
  ctx.fillStyle = '#c6f432';
  ctx.fillRect(80, 1780, 920, 5);
  canvas.toBlob(blob => {
    if (!blob) { showAppToast('Paylaşım görseli indirilemedi.'); return; }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trak-workout-${getLocalDateKey()}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}

// Açık özet varsa kapatır; geri tuşu da bunu kullanır
export function ozetiKapat() {
  const screen = document.getElementById('workout-summary-screen');
  if (!screen || screen.style.display === 'none') return false;
  screen.style.display = 'none';
  document.getElementById('app-screen').style.display = 'block';
  return true;
}
export function showWorkoutCompletionSummary(entry, prCount) {
  if(!entry || !Array.isArray(entry.exercises))return;
  const app=document.getElementById('app-screen');
  const workout=document.getElementById('workout-mode-screen');
  if(app)app.style.display='none';
  if(workout)workout.style.display='none';
  let screen=document.getElementById('workout-summary-screen');
  if(!screen){screen=document.createElement('section');screen.id='workout-summary-screen';screen.setAttribute('aria-live','polite');document.body.appendChild(screen);}
  const rows=entry.exercises.map(ex=>({ex,stats:exerciseStats(ex)}));
  const movementCount=rows.length;
  const totalSets=rows.reduce((n,x)=>n+x.stats.sets,0);
  const totalReps=rows.reduce((n,x)=>n+x.stats.reps,0);
  const warmSets=rows.reduce((n,x)=>n+x.stats.warm,0);
  const totalVolume=Math.round(Number(entry.totalVolume)||rows.reduce((n,x)=>n+x.stats.volume,0));
  const duration=humanDuration(entry.duration);
  const list=rows.map(({ex,stats})=>`<div class="tf-summary-exercise"><div class="tf-summary-exercise-main"><b>${escapeHtml(ex.name)}${ex.isPR?'<span class="tf-summary-pr">YENİ PR</span>':''}</b><small>${stats.sets} çalışma seti · ${stats.reps} tekrar${stats.warm?` · ${stats.warm} ısınma seti`:''}${Number(ex.est1RM)>0?` · e1RM ${Number(ex.est1RM).toLocaleString('tr-TR',{maximumFractionDigits:1})} kg`:''}</small></div><span class="tf-summary-exercise-volume">${fmtKg(stats.volume)}</span></div>`).join('');
  screen.innerHTML=`<div class="tf-summary-wrap">
    <header class="tf-summary-hero"><div class="tf-summary-kicker"><i></i> TRAK FITNESS / SESSION COMPLETE</div><h1>Antrenman<br><em>tamamlandı.</em></h1><div class="tf-summary-subtitle">${escapeHtml(entry.dayLabel||'Antrenman')} · ${escapeHtml(entry.dateStr||new Date().toLocaleDateString('tr-TR'))}</div><div class="tf-summary-meta"><span>${movementCount} HAREKET</span><span>${totalSets} ÇALIŞMA SETİ</span><span>${Number(prCount)||0} PR</span></div><div class="tf-summary-status"><b>✓ Antrenman geçmişine kaydedildi</b></div></header>
    <section class="tf-summary-kpis" aria-label="Antrenman sonuçları">
      <article class="tf-summary-kpi"><small>TOPLAM SÜRE</small><strong>${escapeHtml(duration)}</strong><span>Antrenman süresi</span></article>
      <article class="tf-summary-kpi"><small>TOPLAM TONAJ</small><strong>${fmtKg(totalVolume)}</strong><span>Çalışma setlerinden</span></article>
      <article class="tf-summary-kpi"><small>HAREKET</small><strong>${movementCount}</strong><span>Tamamlanan egzersiz</span></article>
      <article class="tf-summary-kpi"><small>ÇALIŞMA SETİ</small><strong>${totalSets}</strong><span>${warmSets} ısınma seti ayrıca</span></article>
      <article class="tf-summary-kpi"><small>TOPLAM TEKRAR</small><strong>${totalReps}</strong><span>Çalışma setleri</span></article>
      <article class="tf-summary-kpi"><small>YENİ REKOR</small><strong>${Number(prCount)||0}</strong><span>Kişisel rekor</span></article>
    </section>
    <section class="tf-summary-section"><div class="tf-summary-section-head"><h2>Hareket dökümü</h2><span>${movementCount} HAREKET</span></div><div class="tf-summary-exercise-list">${list}</div></section>
    ${entry.note?`<section class="tf-summary-section"><div class="tf-summary-section-head"><h2>Antrenman notu</h2><span>SESSION NOTE</span></div><div style="color:var(--text-dim);font-size:12px;line-height:1.55;white-space:pre-wrap">${escapeHtml(entry.note)}</div></section>`:''}
    <div class="tf-summary-actions"><button type="button" class="tf-summary-return" id="tf-summary-return">Antrenman sayfasına dön <span aria-hidden="true">↗︎</span></button><button type="button" class="tf-summary-share" id="tf-summary-share">Paylaşım kartını indir</button></div>
  </div>`;
  const kopek = ozetKopegi(entry, Number(prCount) || 0);
  if (kopek) screen.querySelector('.tf-summary-hero').after(kopek);
  screen.style.display='block';
  const returnBtn=screen.querySelector('#tf-summary-return');
  returnBtn.addEventListener('click', () => { ozetiKapat(); renderView(); window.scrollTo(0, 0); showAppToast('Antrenman kaydın hazır. Güzel çalışma!'); });
  screen.querySelector('#tf-summary-share')?.addEventListener('click',()=>{
    downloadWorkoutShareCard(entry,Number(prCount)||0);
  });
  window.scrollTo(0, 0);
}
