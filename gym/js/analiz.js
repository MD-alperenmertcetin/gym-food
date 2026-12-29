// Aktivite, hareket ailesi ve koç içgörüleri
import { kaydetSonra } from './depo.js';
import { oturum } from './durum.js';
import { kasBilgisi } from './hareketler.js';
import { GUN_MS, calismaSeti, exList, gecmisListesi, rowMetrics, sayiYaz } from './istatistik.js';
import { escapeHtml, getLocalDateKey, normalizeExerciseName, showAppToast } from './ortak.js';

const AILELER = [
  { key: 'knee', label: 'Diz baskın / squat', desc: 'Squat, lunge, split squat, step-up ve diz ekstansiyonu ağırlıklı hareketler.', re: /squat|leg press|hack press|lunge|split squat|bulgarian|step.?up|sissy|leg extension|wall sit|pistol squat|pendulum squat|belt squat|v.?squat/i },
  { key: 'hip', label: 'Kalça baskın / hinge', desc: 'Deadlift, kalça menteşesi, hip thrust ve kalça ekstansiyonu ağırlıklı hareketler.', re: /deadlift|romanian|\brdl\b|stiff.?leg|good morning|hip hinge|back extension|hyperextension|hip thrust|glute bridge|pull.?through|kettlebell swing|reverse hyper|cable pull through/i },
  { key: 'push', label: 'Üst gövde itiş', desc: 'Göğüs, omuz ve triceps odaklı yatay/dikey itişler tek ailede gruplanır.', re: /bench press|chest press|push.?up|pushup|dip\b|overhead press|shoulder press|arnold press|military press|push press|pike push|handstand push|floor press|landmine press|machine press|incline press|decline press|svend press|hex press/i },
  { key: 'pull', label: 'Üst gövde çekiş', desc: 'Row, pulldown, pull-up ve skapular çekiş varyasyonları tek ailede gruplanır.', re: /\brow\b|rowing|pull.?up|chin.?up|lat pulldown|pulldown|face pull|inverted row|seal row|meadows row|t.?bar row|straight.?arm pull|rear delt row/i },
  { key: 'trunk', label: 'Gövde kontrolü', desc: 'Anti-ekstansiyon, anti-rotasyon, anti-lateral fleksiyon, fleksiyon ve rotasyon çalışmaları.', re: /plank|pallof|dead bug|bird dog|ab wheel|roll.?out|crunch|sit.?up|leg raise|knee raise|russian twist|wood.?chop|woodchopper|v.?up|toes.?to.?bar|dragon flag|hollow hold|side bend|side plank|copenhagen|stir the pot|anti.?rotation|back extension hold/i },
  { key: 'carry', label: 'Taşıma ve kavrama', desc: 'Yük taşıma, statik tutuş, asılı kalma ve kavrama kapasitesi.', re: /farmer|suitcase carry|waiter.?s carry|overhead carry|rack carry|front rack walk|loaded carry|dead hang|plate pinch|grip|wrist roller|towel hang/i },
  { key: 'power', label: 'Patlayıcı / balistik güç', desc: 'Sıçrama, atış, sprint ve olimpik kaldırış türevleri.', re: /power clean|hang clean|clean and jerk|\bsnatch\b|jerk\b|box jump|broad jump|vertical jump|jump squat|jump lunge|depth jump|bounding|medicine ball|med ball|slam|sprint|high pull|push jerk|power jerk/i },
  { key: 'conditioning', label: 'Kondisyon ve lokomosyon', desc: 'Koşu, bisiklet, kürek ergometresi, merdiven, ip ve sürekli hareket temelli çalışmalar.', re: /treadmill|running|\brun\b|walking|\bwalk\b|cycling|\bbike\b|stationary cycle|rowing machine|rowing\b|rower|ergometer|ski.?erg|elliptical|stairmaster|stepmill|jump rope|battle rope|sled push|sled pull|prowler|assault bike|air bike|swimming|swim|burpee|mountain climber|jumping jack|bear crawl|shadow boxing/i },
  { key: 'mobility', label: 'Mobilite ve aktivasyon', desc: 'Eklem hareketliliği, rotator manşet, bant aktivasyonu ve kontrollü hazırlık çalışmaları.', re: /mobility|stretch|foam roll|band pull.?apart|external rotation|internal rotation|clamshell|monster walk|shoulder dislocate|world.?s greatest|thoracic rotation|ankle mobility|hip opener|scapular wall slide|y.?t.?w raise/i },
  { key: 'accessory', label: 'İzolasyon ve aksesuar', desc: 'Curl, extension, raise, fly, calf, leg curl, abdüksiyon/adduksiyon ve tek eklemli çalışmalar.', re: /curl|extension|lateral raise|front raise|rear delt fly|reverse fly|fly\b|pec deck|crossover|cable raise|shrug|leg curl|hamstring curl|calf raise|tibialis|abduction|adduction|kickback|wrist curl|wrist extension|preacher|concentration|triceps pushdown|pressdown|skull crusher|pullover|glute kickback|donkey kick/i },
  { key: 'review', label: 'İncelenecek / otomatik tanınmayan', desc: 'Hareket adı veritabanı ve anahtar kelimelerle güvenle eşleşmedi; elle sınıflandırılabilir.', re: null }
];

const PATTERN_BY_KEY = Object.fromEntries(AILELER.map(p => [p.key, p]));

let activityPeriod = '6m';

let activityMetric = 'sessions';

let movementPeriod = 30;

function dateOf(row) {
  const d = new Date(row?.created_at || row?.date || 0);
  return Number.isFinite(d.getTime()) ? d : null;
}

function rowsBetween(start, end) {
  return gecmisListesi().map(row => ({ row, date: dateOf(row) })).filter(x => x.date && x.date.getTime() >= start && x.date.getTime() < end);
}

function sumMetrics(items) {
  return items.reduce((a, x) => {
    const m = rowMetrics(x.row || x);
    a.sessions += m.sessions; a.sets += m.sets; a.volume += m.volume;
    a.days.add(getLocalDateKey(x.date || dateOf(x.row || x)));
    return a;
  }, { sessions: 0, sets: 0, volume: 0, days: new Set() });
}

function pctChange(now, before) {
  if (!before) return now > 0 ? 'Yeni kayıt' : 'Karşılaştırma yok';
  const diff = (now - before) / before * 100;
  return `${diff > 0 ? '+' : ''}${Math.round(diff)}% önceki döneme göre`;
}

function movementOverrides() {
  const s = oturum();
  s.__meta_movement_overrides ||= {};
  return s.__meta_movement_overrides;
}

function classifyMovement(ex) {
  const name = String(ex?.name || '');
  const override = movementOverrides()[normalizeExerciseName(name)];
  if (override && PATTERN_BY_KEY[override]) return { key: override, source: 'manual', confidence: 'Kullanıcı sınıflandırması' };
  if (ex?.movementPattern && PATTERN_BY_KEY[ex.movementPattern]) return { key: ex.movementPattern, source: 'metadata', confidence: 'Hareket verisi' };
  const classifierOrder = ['power','conditioning','mobility','carry','trunk','accessory','hip','knee','push','pull'];
  const found = classifierOrder.map(key => PATTERN_BY_KEY[key]).find(p => p && p.re && p.re.test(name));
  if (found) return { key: found.key, source: 'name', confidence: 'İsim eşleşmesi' };
  const info = kasBilgisi(ex);
  const key = info.muscleKey;
  const type = String(info.type).toLowerCase();
  if (type.includes('izol') || type.includes('isolation')) return { key: 'accessory', source: 'muscle-fallback', confidence: 'Kas grubu/tür tahmini' };
  if (key === 'karin') return { key: 'trunk', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (key === 'gogus') return { key: 'push', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (key === 'sirt') return { key: 'pull', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (key === 'quad') return { key: 'knee', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (key === 'hamstring' || key === 'kalca') return { key: 'hip', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (['omuz','biceps','triceps','onkol','baldir'].includes(key)) return { key: 'accessory', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  return { key: 'review', source: 'unmatched', confidence: 'Elle kontrol önerilir' };
}

function periodConfig(period) {
  const today = new Date(); today.setHours(0,0,0,0);
  let start, days;
  if (period === '1y') {
    // Twelve calendar months, rather than 13 partial monthly buckets.
    start = new Date(today.getFullYear(), today.getMonth() - 11, 1);
    days = Math.floor((today.getTime() - start.getTime()) / GUN_MS) + 1;
  } else {
    days = period === '1m' ? 30 : 183;
    start = new Date(today); start.setDate(start.getDate() - days + 1);
  }
  const bucketMode = period === '1m' ? 'day' : period === '6m' ? 'week' : 'month';
  return { today, start, days, bucketMode };
}

function makeBuckets(period) {
  const cfg = periodConfig(period);
  const buckets = [];
  if (cfg.bucketMode === 'day') {
    for (let i=0; i<30; i++) {
      const d = new Date(cfg.start); d.setDate(d.getDate()+i);
      buckets.push({ key: getLocalDateKey(d), start: d, label: `${d.getDate()}`, longLabel: d.toLocaleDateString('tr-TR',{day:'2-digit',month:'long',year:'numeric'}), sessions:0, sets:0, volume:0 });
    }
  } else if (cfg.bucketMode === 'week') {
    const d = new Date(cfg.start);
    d.setDate(d.getDate() - ((d.getDay()+6)%7));
    while (d <= cfg.today) {
      const end = new Date(d); end.setDate(end.getDate()+6);
      buckets.push({ key: getLocalDateKey(d), start: new Date(d), label: d.toLocaleDateString('tr-TR',{day:'2-digit',month:'short'}), longLabel: `${d.toLocaleDateString('tr-TR',{day:'2-digit',month:'short'})} – ${end.toLocaleDateString('tr-TR',{day:'2-digit',month:'short'})}`, sessions:0, sets:0, volume:0 });
      d.setDate(d.getDate()+7);
    }
  } else {
    const d = new Date(cfg.start.getFullYear(), cfg.start.getMonth(), 1);
    while (d <= cfg.today) {
      buckets.push({ key: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`, start: new Date(d), label: d.toLocaleDateString('tr-TR',{month:'short'}), longLabel: d.toLocaleDateString('tr-TR',{month:'long',year:'numeric'}), sessions:0, sets:0, volume:0 });
      d.setMonth(d.getMonth()+1);
    }
  }
  const index = new Map(buckets.map((b,i)=>[b.key,i]));
  const endExclusive = new Date(cfg.today); endExclusive.setDate(endExclusive.getDate()+1);
  rowsBetween(cfg.start.getTime(), endExclusive.getTime()).forEach(item => {
    let key;
    if (cfg.bucketMode === 'day') key = getLocalDateKey(item.date);
    else if (cfg.bucketMode === 'week') {
      const monday = new Date(item.date); monday.setHours(0,0,0,0); monday.setDate(monday.getDate()-((monday.getDay()+6)%7)); key = getLocalDateKey(monday);
    } else key = `${item.date.getFullYear()}-${String(item.date.getMonth()+1).padStart(2,'0')}`;
    const i = index.get(key); if (i === undefined) return;
    const m = rowMetrics(item.row); buckets[i].sessions += m.sessions; buckets[i].sets += m.sets; buckets[i].volume += m.volume;
  });
  const current = sumMetrics(rowsBetween(cfg.start.getTime(), endExclusive.getTime()));
  const previous = sumMetrics(rowsBetween(cfg.start.getTime()-cfg.days*GUN_MS, cfg.start.getTime()));
  return { buckets, current, previous, cfg };
}

function metricValue(bucket, metric) { return metric === 'sets' ? bucket.sets : metric === 'volume' ? bucket.volume : bucket.sessions; }

function chartNumber(value, metric) {
  if (metric === 'volume') return value >= 1000 ? `${sayiYaz(value/1000,1)}k` : sayiYaz(value);
  return sayiYaz(value);
}

function buildActivitySVG(buckets, metric) {
  const W=330, H=210, L=30, R=6, T=12, B=28, PW=W-L-R, PH=H-T-B;
  const values = buckets.map(b=>metricValue(b,metric));
  const max = Math.max(1, ...values);
  const cap = max * 1.12;
  const n = Math.max(1,buckets.length);
  const slot = PW/n;
  const bw = Math.min(20, Math.max(4, slot*0.66));
  const grid = [0,0.25,0.5,0.75,1].map(f=>{
    const y=T+PH*(1-f), val=cap*f;
    return `<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" stroke="var(--line)" stroke-width="1"/><text x="${L-7}" y="${y+3}" text-anchor="end" fill="var(--text-dim)" font-size="11">${escapeHtml(chartNumber(val,metric))}</text>`;
  }).join('');
  const bars = buckets.map((b,i)=>{
    const val=values[i], h=val/cap*PH, x=L+i*slot+(slot-bw)/2, y=T+PH-h;
    const title=`${b.longLabel}: ${chartNumber(val,metric)} ${metric==='sessions'?'seans':metric==='sets'?'çalışma seti':'kg tonaj'}`;
    return `<g><title>${escapeHtml(title)}</title><rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${bw.toFixed(2)}" height="${Math.max(0,h).toFixed(2)}" rx="${Math.min(5,bw/3)}" fill="url(#tf3ActivityGradient)" opacity="${val?0.96:0.2}"/></g>`;
  }).join('');
  const smoothWindow = metric === 'volume' ? 3 : metric === 'sets' ? 3 : 2;
  const avgVals = values.map((_,i)=>{
    const from=Math.max(0,i-smoothWindow+1), list=values.slice(from,i+1);
    return list.reduce((a,b)=>a+b,0)/list.length;
  });
  const points=avgVals.map((v,i)=>`${(L+i*slot+slot/2).toFixed(2)},${(T+PH-(v/cap*PH)).toFixed(2)}`);
  const trend=points.length>1?`<polyline points="${points.join(' ')}" fill="none" stroke="var(--sky)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.95"/>`:'';
  // En çok beş etiket sığar; aylık görünümde ay adının ilk harfleri yeter
  const labelEvery = Math.ceil(buckets.length/(buckets.length>12 ? 5 : 6));
  const labels = buckets.map((b,i)=>{
    if (i%labelEvery!==0 || L+i*slot+slot/2>W-20) return '';
    return `<text x="${(L+i*slot+slot/2).toFixed(2)}" y="${H-9}" text-anchor="middle" fill="var(--text-dim)" font-size="11">${escapeHtml(b.label)}</text>`;
  }).join('');
  return `<svg class="tf3-svg-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Antrenman aktivitesi grafiği"><defs><linearGradient id="tf3ActivityGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="var(--accent)"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0.22"/></linearGradient></defs>${grid}${bars}${trend}${labels}</svg>`;
}

export function renderActivityPanel(panel) {
  const data=makeBuckets(activityPeriod);
  const current=data.current, previous=data.previous;
  const value=activityMetric==='sessions'?current.sessions:activityMetric==='sets'?current.sets:current.volume;
  const unit=activityMetric==='sessions'?'seans':activityMetric==='sets'?'çalışma seti':'kg';
  const best=data.buckets.reduce((a,b)=>metricValue(a,activityMetric)>=metricValue(b,activityMetric)?a:b,data.buckets[0]||{sessions:0,sets:0,volume:0,label:'—'});
  const labels={ '1m':'1 ay','6m':'6 ay','1y':'1 yıl' };
  const metricTitle={sessions:'Antrenman seansı',sets:'Tamamlanan çalışma seti',volume:'Toplam tonaj'}[activityMetric];
  const comparison=activityMetric==='sessions'?pctChange(current.sessions,previous.sessions):activityMetric==='sets'?pctChange(current.sets,previous.sets):pctChange(current.volume,previous.volume);
  panel.innerHTML=`
    <div class="tf3-heading-row"><div><div class="tf3-kicker">ANTRENMAN GEÇMİŞİ</div><h3>Antrenman aktivitesi</h3></div><span class="tf3-chip">${labels[activityPeriod]}</span></div>
    <div class="tf3-tabs" role="group" aria-label="Aktivite zaman aralığı">${[['1m','1 Ay'],['6m','6 Ay'],['1y','1 Yıl']].map(([k,l])=>`<button class="feature-action ${activityPeriod===k?'active':''}" data-tf3-period="${k}">${l}</button>`).join('')}</div>
    <div class="tf3-tabs tf3-metric-tabs" role="group" aria-label="Grafik metriği">${[['sessions','Seans'],['sets','Çalışma seti'],['volume','Tonaj']].map(([k,l])=>`<button class="feature-action ${activityMetric===k?'active':''}" data-tf3-metric="${k}">${l}</button>`).join('')}</div>
    <div class="tf3-kpi-grid"><div class="tf3-kpi"><small>${metricTitle}</small><strong>${sayiYaz(value,activityMetric==='volume'?0:0)}</strong><span>${unit} · ${comparison}</span></div><div class="tf3-kpi"><small>Antrenman günü</small><strong>${current.days.size}</strong><span>${labels[activityPeriod]} içinde aktif gün</span></div><div class="tf3-kpi"><small>Çalışma seti</small><strong>${sayiYaz(current.sets)}</strong><span>tamamlanmış set kaydı</span></div><div class="tf3-kpi"><small>Tonaj</small><strong>${sayiYaz(current.volume/1000,1)} t</strong><span>kayıtlı / hesaplanmış yük</span></div></div>
    <div class="tf3-chart-frame"><div class="tf3-chart-title"><b>${metricTitle}</b><span>${activityPeriod==='1m'?'Günlük':activityPeriod==='6m'?'Haftalık':'Aylık'} dağılım</span></div>${buildActivitySVG(data.buckets,activityMetric)}<div class="tf3-chart-legend"><span><i class="tf3-legend-bar"></i> Dönem toplamı</span><span><i class="tf3-legend-line"></i> Kısa hareketli ortalama</span></div></div>
    <div class="tf3-footnote">En yoğun ${activityPeriod==='1m'?'gün':activityPeriod==='6m'?'hafta':'ay'}: <b>${escapeHtml(best?.longLabel||'—')}</b> · ${sayiYaz(metricValue(best||{},activityMetric))} ${unit}. Karşılaştırma, önceki aynı uzunluktaki dönemle yapılır. Tonaj; set ayrıntısı yoksa kayıtlı egzersiz ağırlığı ve ortalama tekrar üzerinden yaklaşık hesaplanabilir.</div>
  `;
  panel.querySelectorAll('[data-tf3-period]').forEach(btn=>btn.onclick=()=>{activityPeriod=btn.dataset.tf3Period;renderActivityPanel(panel);});
  panel.querySelectorAll('[data-tf3-metric]').forEach(btn=>btn.onclick=()=>{activityMetric=btn.dataset.tf3Metric;renderActivityPanel(panel);});
}

function collectMovement(days) {
  const cutoff=Date.now()-days*GUN_MS;
  const groups=Object.fromEntries(AILELER.map(p=>[p.key,{...p,sets:0,exerciseMap:new Map(),days:new Set()}]));
  let totalSets=0;
  gecmisListesi().forEach(row=>{
    const date=dateOf(row); if(!date || date.getTime()<cutoff) return;
    const day=getLocalDateKey(date);
    exList(row).forEach(ex=>{
      const sets=calismaSeti(ex); if(!sets) return;
      const result=classifyMovement(ex), group=groups[result.key]||groups.review;
      group.sets+=sets; totalSets+=sets; group.days.add(day);
      const exKey=normalizeExerciseName(ex.name);
      const item=group.exerciseMap.get(exKey)||{name:ex.name||'İsimsiz hareket',sets:0,days:new Set(),source:result.source};
      item.sets+=sets; item.days.add(day); item.source=result.source;
      group.exerciseMap.set(exKey,item);
    });
  });
  return { groups, totalSets, movements:[...Object.values(groups)].reduce((n,g)=>n+g.exerciseMap.size,0) };
}

export function renderMovementPanel(panel) {
  const data=collectMovement(movementPeriod);
  const groups=Object.values(data.groups).sort((a,b)=>b.sets-a.sets);
  const max=Math.max(1,...groups.map(g=>g.sets));
  const selectors=AILELER.map(p=>`<option value="${p.key}">${escapeHtml(p.label)}</option>`).join('');
  panel.innerHTML=`
    <div class="tf3-tabs" role="group" aria-label="Hareket analizi dönemi">${[[7,'7 gün'],[30,'30 gün'],[90,'90 gün']].map(([d,l])=>`<button class="feature-action ${movementPeriod===d?'active':''}" data-tf3-move-days="${d}">${l}</button>`).join('')}</div>
    <div class="tf3-pattern-list">${groups.filter(g=>g.sets>0).map(g=>{
      const items=[...g.exerciseMap.values()].sort((a,b)=>b.sets-a.sets);
      return `<details class="tf3-pattern" ${g.key==='review'?'open':''}><summary><div class="tf3-pattern-head"><div><b>${escapeHtml(g.label)}</b><small>${escapeHtml(g.desc)}</small></div><div class="tf3-pattern-value"><strong>${sayiYaz(g.sets)}</strong><small>set · ${g.days.size} gün</small></div></div><div class="tf3-pattern-track"><span style="width:${Math.max(1,g.sets/max*100)}%"></span></div></summary><div class="tf3-pattern-exercises">${items.map(item=>`<div class="tf3-pattern-exercise"><div><b>${escapeHtml(item.name)}</b><small>${sayiYaz(item.sets)} set · ${item.days.size} gün</small></div><label class="tf3-override-label">Aileyi düzelt<select class="tf3-override" data-exercise="${escapeHtml(item.name)}" data-current="${g.key}"><option value="">Otomatik sınıflandırma</option>${selectors}</select></label></div>`).join('')}</div></details>`;
    }).join('') || '<div class="tf3-empty">Bu dönemde tamamlanmış çalışma seti kaydı bulunmuyor.</div>'}</div>
  `;
  panel.querySelectorAll('[data-tf3-move-days]').forEach(btn=>btn.onclick=()=>{movementPeriod=Number(btn.dataset.tf3MoveDays);renderMovementPanel(panel);});
  panel.querySelectorAll('.tf3-override').forEach(select=>{
    const currentOverride=movementOverrides()[normalizeExerciseName(select.dataset.exercise)] || '';
    select.value=currentOverride;
    select.onchange=()=>{
      const name=select.dataset.exercise, key=select.value;
      if(!key) delete movementOverrides()[normalizeExerciseName(name)];
      else movementOverrides()[normalizeExerciseName(name)]=key;
      kaydetSonra();
      showAppToast(key?'Hareket ailesi kaydedildi.':'Otomatik sınıflandırmaya dönüldü.');
      renderMovementPanel(panel);
    };
  });
}

