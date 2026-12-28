// Koç ekranının üstündeki profil, hacim ve performans özeti
import { collectMovement } from './analiz.js';
import { renderView } from './gezinti.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { aggregateMuscleVolume, exList, getCoachPreferences, getExerciseHistoryStats, recentRows, saveCoachPreferences, tarihOku } from './istatistik.js';
import { escapeHtml } from './ortak.js';

const patternLabels={knee:'Diz baskın / squat',hip:'Kalça baskın / hinge',push:'Üst gövde itiş',pull:'Üst gövde çekiş',trunk:'Gövde kontrolü',carry:'Taşıma / kavrama',power:'Patlayıcı güç',conditioning:'Kondisyon',mobility:'Mobilite',accessory:'İzolasyon / aksesuar',review:'İncelenecek'};

function coachPerformance(){
  const rows=recentRows(180), names=new Set();
  rows.forEach(x=>exList(x.row).forEach(ex=>{if(ex?.name)names.add(ex.name);}));
  const result=[];
  names.forEach(name=>{
    try{
      const stats=getExerciseHistoryStats(name);
      const cutoff=Date.now()-180*86400000;
      const series=(stats.series||[]).map(p=>({...p,date:tarihOku(p.date)})).filter(p=>p.date&&p.date.getTime()>=cutoff&&Number(p.est1RM)>0).sort((a,b)=>a.date-b.date);
      if(series.length<3 || series[series.length-1].date-series[0].date<14*86400000) return;
      const first=series[0],last=series[series.length-1];
      const delta=first.est1RM?((last.est1RM/first.est1RM)-1)*100:0;
      result.push({name,last,first,delta,records:series.length,best1RM:stats.best1RM});
    }catch(_){ }
  });
  return result.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,4);
}

export function buildCoachOverview(){
  const muscle=aggregateMuscleVolume(7).sets, movement=collectMovement(30).groups;
  const muscleEntries=Object.entries(muscle).map(([key,value])=>({key,label:MUSCLE_LABELS[key]||key,sets:Number(value)||0})).filter(x=>x.sets>0).sort((a,b)=>b.sets-a.sets).slice(0,8);
  const movementEntries=Object.entries(movement).map(([key,value])=>({key,label:patternLabels[key]||key,sets:Number(value?.sets)||0,exercises:value.exerciseMap.size})).filter(x=>x.sets>0).sort((a,b)=>b.sets-a.sets).slice(0,8);
  const muscleMax=Math.max(1,...muscleEntries.map(x=>x.sets));
  const movementMax=Math.max(1,...movementEntries.map(x=>x.sets));
  const performance=coachPerformance();
  const prefs=getCoachPreferences();
  const muscleRows=muscleEntries.map(x=>`<div class="tf9-bar-row"><span class="tf9-bar-label">${escapeHtml(x.label)}</span><span class="tf9-bar-track"><i class="tf9-bar-fill" style="--bar:${Math.max(2,x.sets/muscleMax*100)}%"></i></span><b class="tf9-bar-value">${x.sets.toFixed(1)}</b></div>`).join('');
  const movementRows=movementEntries.map(x=>`<div class="tf9-bar-row"><span class="tf9-bar-label">${escapeHtml(x.label)}</span><span class="tf9-bar-track"><i class="tf9-bar-fill" style="--bar:${Math.max(2,x.sets/movementMax*100)}%"></i></span><b class="tf9-bar-value">${x.sets}</b></div>`).join('');
  const performanceRows=performance.map(x=>`<div class="tf9-performance-row"><div><b>${escapeHtml(x.name)}</b><small>Son e1RM: ${Number(x.last.est1RM).toFixed(1)} kg · en yüksek kayıt: ${Number(x.best1RM).toFixed(1)} kg · ${x.records} kayıt</small></div><span class="tf9-performance-delta ${x.delta<-1?'down':''}">${x.delta>0?'+':''}${x.delta.toFixed(1)}%</span></div>`).join('');
  const overview=document.createElement('section');overview.className='tf9-coach-overview';
  overview.innerHTML=`
    <div class="tf9-coach-profile">
      <div class="tf9-coach-profile-copy"><small>COACH PROFILE · KİŞİSELLEŞTİRME</small><b>Koçun hedefini tanısın.</b><span>Önerilerinin bağlamını belirle; değişiklikler telefonuna kaydedilir.</span></div>
      <div class="tf9-coach-prefs">
        <label>ANA HEDEF<select id="tf9-coach-goal"><option value="hypertrophy">Kas gelişimi</option><option value="strength">Kuvvet</option><option value="general">Genel kondisyon</option></select></label>
        <label>HAFTALIK GÜN<select id="tf9-coach-days">${[2,3,4,5,6,7].map(n=>`<option value="${n}">${n} gün</option>`).join('')}</select></label>
      </div>
    </div>
    <div class="tf9-coach-grid">
      <article class="tf9-coach-card">
        <div class="tf9-coach-card-head"><div><small>01 / HYPERTROPHY & VOLUME</small><h4>Kas grubu hacmi</h4></div><span class="tf9-coach-badge">SON 7 GÜN</span></div>
        ${muscleRows?`<div class="tf9-bars-list">${muscleRows}</div>`:'<div class="tf9-coach-empty">Kas hacmi grafiği için tamamlanmış çalışma setleri kaydedilmeli. Hareketlerin primer ve sekonder kas eşleşmeleri de doğru olmalı.</div>'}
        <div class="tf9-coach-foot">Primer kas katkısı 1,0; veritabanında tanımlı sekonder katkı 0,5 set olarak hesaplanır. Bunlar kayıt temelli tahmini katkılardır; fizyolojik uyarı veya toparlanma ölçümü değildir.</div>
      </article>
      <article class="tf9-coach-card">
        <div class="tf9-coach-card-head"><div><small>02 / MOVEMENT PROFILE</small><h4>Hareket ailesi dengesi</h4></div><span class="tf9-coach-badge">SON 30 GÜN</span></div>
        ${movementRows?`<div class="tf9-bars-list">${movementRows}</div>`:'<div class="tf9-coach-empty">Hareket ailesi dağılımı için son 30 günde tamamlanmış çalışma seti kaydı bulunmuyor.</div>'}
        <div class="tf9-coach-foot">Her hareket tek ana ailede sayılır. Dağılım, program amacına ve spor geçmişine göre yorumlanmalı; her ailenin eşit hacimde olması zorunlu değildir.</div>
      </article>
    </div>
    <article class="tf9-coach-card">
      <div class="tf9-coach-card-head"><div><small>03 / PERFORMANCE TREND</small><h4>Hareket bazında performans</h4></div><span class="tf9-coach-badge">SON 6 AY</span></div>
      ${performanceRows?`<div class="tf9-performance-list">${performanceRows}</div>`:'<div class="tf9-coach-empty">Hareket bazında eğilim göstermek için en az 3 geçerli e1RM kaydının en az 14 güne yayılması gerekir. Aynı hareketin benzer teknik ve tekrar standardıyla kaydedilmesi karşılaştırmayı güçlendirir.</div>'}
      <div class="tf9-coach-foot">e1RM bir tahmindir; gerçek 1RM testi değildir. Yüzdelik değişim ilk ve son geçerli kayıt arasındadır; hareket varyasyonu, teknik, tekrar ve efor farklılıkları sonucu etkileyebilir.</div>
    </article>
    <div class="tf9-coach-method"><b>Karar çerçevesi · Kanıtı kişiye uyarla</b><p>ACSM 2026 güncellemesi hedefe göre yük, set ve hacim ayarlamasını vurgular. Kas gelişimi için haftalık hacim artışı yararlı olabilir; yaklaşık 10 set/kas/hafta bir referanstır, zorunlu eşik veya herkese uygun reçete değildir. Kuvvette daha ağır yükler, güçte ise daha hızlı konsantrik niyet önem kazanır. RPE/RIR ve hazır oluş verileri yardımcı bağlamdır; tek başına karar verdirmez.</p><div class="tf9-coach-links"><a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noopener">ACSM · 2026 direnç antrenmanı ↗︎</a><a href="https://www.hevyapp.com/features/training-chart/" target="_blank" rel="noopener">Hevy · kas dağılımı analizi ↗︎</a><a href="https://www.hevyapp.com/features/exercise-performance/" target="_blank" rel="noopener">Hevy · egzersiz performansı ↗︎</a></div></div>
    <div class="tf9-coach-shortcuts"><button type="button" data-tf9-jump="tf3-muscle-map-panel">7 günlük kas haritasına git ↘︎</button><button type="button" data-tf9-jump="tf3-movement-panel">Hareket ailesi analizine git ↘︎</button><button type="button" data-tf9-jump="tf3-activity-panel">Aktivite grafiklerine git ↘︎</button></div>`;
  const goal=overview.querySelector('#tf9-coach-goal');if(goal){goal.value=prefs.goal;goal.addEventListener('change',()=>{{saveCoachPreferences({goal:goal.value});renderView();}});}
  const days=overview.querySelector('#tf9-coach-days');if(days){days.value=String(prefs.trainingDays||4);days.addEventListener('change',()=>{{saveCoachPreferences({trainingDays:Number(days.value)});renderView();}});}
  overview.querySelectorAll('[data-tf9-jump]').forEach(button=>button.addEventListener('click',()=>{const target=document.getElementById(button.dataset.tf9Jump);if(target){target.scrollIntoView({behavior:'smooth',block:'start'});target.classList.add('tf9-highlight');setTimeout(()=>target.classList.remove('tf9-highlight'),1100);}}));
  return overview;
}
