// Aktivite, hareket ailesi ve koç içgörüleri
import { kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { kasBilgisi } from './hareketler.js';
import { aggregateMuscleVolume, GUN_MS, calismaSeti, exList, gecmisListesi, getExerciseHistoryStats, rowMetrics, sayiYaz } from './istatistik.js';
import { buildTrainingHistoryProgram, renderAnalysis } from './kasharitasi.js';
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

export function collectMovement(days) {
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
  const review=data.groups.review;
  const autoCoverage=data.totalSets?Math.round((data.totalSets-review.sets)/data.totalSets*100):100;
  const selectors=AILELER.map(p=>`<option value="${p.key}">${escapeHtml(p.label)}</option>`).join('');
  panel.innerHTML=`
    <div class="tf3-heading-row"><div><div class="tf3-kicker">HAREKET DAĞILIMI</div><h3>Hareket aileleri</h3></div><span class="tf3-chip">Gerçekleşen antrenman</span></div>
    <div class="tf3-muted">Yatay/dikey yön ayrımı yerine ana hareket ailesi kullanılır. Her hareket tek bir ana aileye atanır; böylece setler çift sayılmaz. Tanınmayan hareketler kaybolmaz, “İncelenecek” grubunda kalır ve elle düzeltilebilir.</div>
    <div class="tf3-tabs" role="group" aria-label="Hareket analizi dönemi">${[[7,'7 gün'],[30,'30 gün'],[90,'90 gün']].map(([d,l])=>`<button class="feature-action ${movementPeriod===d?'active':''}" data-tf3-move-days="${d}">${l}</button>`).join('')}</div>
    <div class="tf3-kpi-grid tf3-kpi-grid-three"><div class="tf3-kpi"><small>Çalışma seti</small><strong>${sayiYaz(data.totalSets)}</strong><span>bu dönemde</span></div><div class="tf3-kpi"><small>Farklı hareket</small><strong>${data.movements}</strong><span>isim bazında</span></div><div class="tf3-kpi"><small>Otomatik tanıma</small><strong>${autoCoverage}%</strong><span>set katkısı üzerinden</span></div></div>
    <div class="tf3-pattern-list">${groups.filter(g=>g.sets>0).map(g=>{
      const items=[...g.exerciseMap.values()].sort((a,b)=>b.sets-a.sets);
      return `<details class="tf3-pattern" ${g.key==='review'?'open':''}><summary><div class="tf3-pattern-head"><div><b>${escapeHtml(g.label)}</b><small>${escapeHtml(g.desc)}</small></div><div class="tf3-pattern-value"><strong>${sayiYaz(g.sets)}</strong><small>set · ${g.days.size} gün</small></div></div><div class="tf3-pattern-track"><span style="width:${Math.max(1,g.sets/max*100)}%"></span></div></summary><div class="tf3-pattern-exercises">${items.map(item=>`<div class="tf3-pattern-exercise"><div><b>${escapeHtml(item.name)}</b><small>${sayiYaz(item.sets)} set · ${item.days.size} gün</small></div><label class="tf3-override-label">Aileyi düzelt<select class="tf3-override" data-exercise="${escapeHtml(item.name)}" data-current="${g.key}"><option value="">Otomatik sınıflandırma</option>${selectors}</select></label></div>`).join('')}</div></details>`;
    }).join('') || '<div class="tf3-empty">Bu dönemde tamamlanmış çalışma seti kaydı bulunmuyor.</div>'}</div>
    <div class="tf3-footnote">Düşük güvenli otomatik eşleşmeler kas grubuna veya hareket adına dayalı tahmindir. Hareket ailesi teknik biyomekaniğin tam analizi değildir; kayıttaki ad ve veritabanı bilgisiyle oluşturulmuş izleme sınıflandırmasıdır.</div>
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

function recentReadiness() {
  const now = Date.now();
  const records = Object.values(oturum().__meta_readiness || {}).filter(x => {
    if (!x || !x.date) return false;
    const stamp = new Date(x.date + 'T23:59:59').getTime();
    return Number.isFinite(stamp) && stamp <= now && now - stamp <= 7 * GUN_MS;
  });
  const mean = key => {
    const values = records.map(r => r[key]).filter(value => value !== '' && value != null && Number.isFinite(Number(value))).map(Number);
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  };
  return { records, fatigue: mean('fatigue'), soreness: mean('soreness'), sleep: mean('sleepHours'), motivation: mean('motivation') };
}

export function buildInsights() {
  const rows=gecmisListesi().map(row=>({row,date:dateOf(row)})).filter(x=>x.date);
  const now=Date.now(), insights=[];
  const prefs=oturum().__meta_coach_preferences||{};
  const targetDays=Math.max(1,Math.min(7,Number(prefs.trainingDays)||4));
  const goal=prefs.goal||'hypertrophy';
  const recent28=rows.filter(x=>now-x.date.getTime()<=28*GUN_MS);
  const days28=new Set(recent28.map(x=>getLocalDateKey(x.date)));
  const avgDays=days28.size/4;
  if(days28.size>=2 && avgDays<targetDays-1.25){
    insights.push({kind:'consistency',priority:1,title:'Haftalık devamlılık hedefin gerisinde',why:`Son 28 günde ${days28.size} farklı antrenman günü var; bu, haftada yaklaşık ${sayiYaz(avgDays,1)} güne karşılık geliyor. Tercih ettiğin hedef ${targetDays} gün.`,action:'Kaçırılan seansları telafi etmek için aynı güne yığmak yerine bir sonraki 7 gün için gerçekçi iki veya üç sabit zaman belirle; devamlılık oturduğunda sıklığı artır.',evidence:`${days28.size} aktif gün / 28 gün · ${recent28.length} kayıtlı seans`,confidence:'Orta · son 4 haftalık geçmiş'});
  }
  const start7=now-7*GUN_MS, prev7=now-14*GUN_MS;
  const curr=rows.filter(x=>x.date.getTime()>=start7), prev=rows.filter(x=>x.date.getTime()>=prev7 && x.date.getTime()<start7);
  const currSets=curr.reduce((s,x)=>s+rowMetrics(x.row).sets,0), prevSets=prev.reduce((s,x)=>s+rowMetrics(x.row).sets,0);
  if(prevSets>=8 && currSets>=0){
    const delta=(currSets-prevSets)/prevSets;
    if(delta>=0.3) insights.push({kind:'load',priority:0,title:'Çalışma seti yükü geçen haftaya göre yükselmiş',why:`Tamamlanan çalışma seti ${prevSets} değerinden ${currSets} değerine çıktı (${Math.round(delta*100)}% artış).`,action:'Bu artışı otomatik olarak iyi veya kötü sayma. Sonraki seanslarda tekrar kalitesi, performans ve kas ağrısı/yorgunluk seyrini izle; aynı anda hem set hem yük artışını zorunlu görme.',evidence:`Son 7 gün ${currSets} set · önceki 7 gün ${prevSets} set`,confidence:'Yüksek · tamamlanan set kayıtları'});
    else if(delta<=-0.3 && currSets>0) insights.push({kind:'load',priority:2,title:'Antrenman hacmi son haftada azalmış',why:`Çalışma seti ${prevSets} değerinden ${currSets} değerine geriledi (${Math.round(Math.abs(delta)*100)}% azalma).`,action:'Bunun planlı hafif hafta, yoğun yaşam dönemi veya eksik kayıt olup olmadığını ayırt et. Planlı değilse önce düzenli seans ritmini geri kur; kaybolan hacmi bir seansta telafi etme.',evidence:`Son 7 gün ${currSets} set · önceki 7 gün ${prevSets} set`,confidence:'Yüksek · tamamlanan set kayıtları'});
  }
  const muscle=aggregateMuscleVolume(7).sets;
  const keyMuscles=['gogus','sirt','omuz','quad','hamstring','kalca','karin','baldir'];
  const currDays=new Set(curr.map(x=>getLocalDateKey(x.date)));
  if(currDays.size>=3){
    const absent=keyMuscles.filter(k=>(muscle[k]||0)===0);
    if(absent.length){
      const labels=absent.slice(0,3).map(k=>(MUSCLE_LABELS[k])||k);
      insights.push({kind:'muscle',priority:2,title:'Son 7 günde bazı ana kas gruplarında kayıt yok',why:`En az üç farklı antrenman günü olmasına rağmen ${labels.join(', ')} için doğrudan veya veritabanında tanımlı yardımcı set katkısı görünmüyor.`,action:goal==='hypertrophy'?'Bu kaslar önceliğinse haftalık plana küçük bir doğrudan çalışma eklemeyi ve kas grubunu haftaya nasıl dağıttığını kontrol et.':'Hedefin gerektiriyorsa bu kas gruplarını planına ekle; her programda tüm bölgelerin aynı hacimde olması gerekmez.',evidence:`${currDays.size} aktif gün · son 7 gün kas katkısı`,confidence:'Orta · egzersiz-kas eşleştirmelerinin doğruluğuna bağlı'});
    }
  }
  const movement=collectMovement(30);
  const activeMovementDays=new Set(rows.filter(x=>now-x.date.getTime()<=30*GUN_MS).map(x=>getLocalDateKey(x.date)));
  const essential=['knee','hip','push','pull'];
  if(activeMovementDays.size>=5){
    const missing=essential.filter(k=>movement.groups[k].sets===0);
    const push=movement.groups.push.sets, pull=movement.groups.pull.sets;
    if(missing.length){
      insights.push({kind:'patterns',priority:3,title:'Hareket ailesi dağılımında boşluk var',why:`Son 30 günde ${activeMovementDays.size} aktif antrenman gününe rağmen ${missing.map(k=>PATTERN_BY_KEY[k].label).join(', ')} ailesinde set kaydı bulunmuyor.`,action:'Program hedefinle uyumluysa eksik aileyi bir sonraki mikro döngüde düşük hacimli bir hareketle temsil et. Ağrı, sakatlık veya spor-spesifik amaç varsa bu aileyi eklemek zorunlu değildir.',evidence:`30 günlük hareket aileleri · tamamlanan setler`,confidence:'Orta · hareket adlarının sınıflandırılmasına bağlı'});
    } else if(push>=8 && pull>=8 && (push/pull>2.2 || pull/push>2.2)){
      insights.push({kind:'patterns',priority:3,title:'İtiş ve çekiş setleri belirgin asimetrik',why:`Son 30 günde üst gövde itiş ${push} set, çekiş ${pull} set. Oran yaklaşık ${(push/pull).toFixed(1)}:1.`,action:'Bu oran tek başına yaralanma riski göstermez. Program amacını, egzersiz seçimini ve omuz konforunu kontrol et; bilinçli bir uzmanlaşma dönemi değilse iki aileyi daha dengeli dağıtmayı düşün.',evidence:`Son 30 gün · ana aile başına çalışma seti`,confidence:'Orta · isim temelli sınıflandırma'});
    }
  }
  const exerciseNames=new Map();
  rows.filter(x=>now-x.date.getTime()<=120*GUN_MS).forEach(x=>exList(x.row).forEach(ex=>{if(ex?.name) exerciseNames.set(normalizeExerciseName(ex.name),ex.name);}));
  const trends=[];
  {
    exerciseNames.forEach(name=>{
      try{
        const series=(getExerciseHistoryStats(name).series||[]).filter(p=>Number(p.est1RM)>0).slice(-4);
        if(series.length<4) return;
        const a=(Number(series[0].est1RM)+Number(series[1].est1RM))/2;
        const b=(Number(series[2].est1RM)+Number(series[3].est1RM))/2;
        if(!a || !b) return;
        const change=(b/a-1)*100;
        if(change>=3) trends.push({name,change,series,kind:'up'});
        else if(change<=-5) trends.push({name,change,series,kind:'down'});
        else if(Math.abs(change)<=1.5 && new Date(series[3].date).getTime()-new Date(series[0].date).getTime()>=21*GUN_MS) trends.push({name,change,series,kind:'flat'});
      }catch(_){}
    });
  }
  trends.sort((a,b)=>Math.abs(b.change)-Math.abs(a.change));
  if(trends.length){
    const t=trends[0], direction=t.kind==='up'?'olumlu':t.kind==='down'?'aşağı yönlü':'yatay';
    const action=t.kind==='up'?'Aynı teknik ve tekrar standardını koruyarak kademeli ilerlemeyi sürdür; sırf artış var diye her seansta yük ekleme.':t.kind==='down'?'Yük, tekrar, dinlenme, hareket açıklığı ve RPE/RIR kayıtlarını karşılaştır. Tek düşüşe dayanarak programı değiştirme; düşüş sürüyorsa yorgunluk ve toparlanma bağlamını değerlendir.':'Son dört kayıtta tahmini 1RM belirgin değişmemiş. Önce kayıtların ve tekniğin karşılaştırılabilirliğini kontrol et; sonra küçük tekrar/ yük hedefi veya egzersiz varyasyonu değişikliğini değerlendir.';
    insights.push({kind:'performance',priority:1,title:`${t.name}: performans eğilimi ${direction}`,why:`Son dört geçerli kaydın ilk iki ve son iki tahmini 1RM ortalamaları karşılaştırıldığında değişim ${t.change>0?'+':''}${sayiYaz(t.change,1)}%.`,action,evidence:`${t.series[0].dateLabel||''} → ${t.series[3].dateLabel||''} · tahmini 1RM`,confidence:'Orta · e1RM tahmini; tekrar ve teknik standardı eşit varsayılır'});
  }
  const ready=recentReadiness();
  if(ready.records.length>=2 && ((ready.fatigue||0)>=4 || (ready.soreness||0)>=4 || (ready.sleep!==null && ready.sleep<6))){
    insights.push({kind:'readiness',priority:0,title:'Hazır oluş kayıtları yük yönetiminde dikkat gerektiriyor',why:`Son 7 gün ortalaması: yorgunluk ${sayiYaz(ready.fatigue,1)}/5, kas ağrısı ${sayiYaz(ready.soreness,1)}/5${ready.sleep!==null?`, uyku ${sayiYaz(ready.sleep,1)} saat`:''}.`,action:'Bir sonraki seansta ısınma performansını ve ağrı niteliğini kontrol et. Belirgin ağrı, hastalık veya olağandışı performans düşüşü varsa yükü azaltmak ya da dinlenmek daha uygun olabilir. Öznel kayıt tek başına fizyolojik ölçüm değildir.',evidence:`${ready.records.length} günlük hazır oluş kaydı`,confidence:'Öznel izlem · tek başına karar verdirmez'});
  }
  if(!insights.length){
    if(rows.length<4) insights.push({kind:'data',priority:5,title:'Koç değerlendirmesi için kayıt derinliği artmalı',why:'Henüz eğilim analizi yapmaya yetecek sayıda ve ayrıntıda antrenman kaydı bulunmuyor.',action:'Birkaç hafta boyunca seansları ve tamamlanan setleri düzenli kaydet. Mümkün olduğunda set ayrıntılarına tekrar, ağırlık ve RPE/RIR ekle; koç böylece tek bir sayıdan çok zaman içindeki değişimi yorumlayabilir.',evidence:`${rows.length} kayıtlı seans`,confidence:'Veri yeterliliği düşük'});
    else insights.push({kind:'steady',priority:5,title:'Belirgin bir uyarı sinyali saptanmadı',why:'Mevcut antrenman kayıtlarında bu kurallara göre öncelikli bir hacim, devamlılık veya performans uyarısı oluşmadı.',action:'Aynı kayıt standardını sürdür. İlerlemeyi yalnızca tonajla değil; tekrar kalitesi, hareket standardı, efor düzeyi ve hedefe göre değerlendir.',evidence:`${rows.length} kayıtlı seans · son 120 gün hareket geçmişi`,confidence:'Otomatik tarama · kapsam dahilindeki sinyallerle sınırlı'});
  }
  return insights.sort((a,b)=>a.priority-b.priority).slice(0,5);
}

export function renderCoachPanel(panel) {
  const insights = buildInsights();
  const now = Date.now();
  const allRows = gecmisListesi().map(row => ({ row, date: dateOf(row) })).filter(item => item.date);
  const recent28 = allRows.filter(item => now - item.date.getTime() <= 28 * GUN_MS);
  const recent7 = allRows.filter(item => now - item.date.getTime() <= 7 * GUN_MS);
  const activeDays28 = new Set(recent28.map(item => getLocalDateKey(item.date))).size;
  const sets7 = recent7.reduce((sum, item) => sum + rowMetrics(item.row).sets, 0);
  const volume7 = recent7.reduce((sum, item) => sum + rowMetrics(item.row).volume, 0);
  const prefs = oturum().__meta_coach_preferences || {};
  const targetDays = Math.max(1, Math.min(7, Number(prefs.trainingDays) || 4));
  let rpeTotal = 0, rpeCovered = 0;
  recent28.forEach(item => exList(item.row).forEach(ex => {
    (Array.isArray(ex.setDetails) ? ex.setDetails : []).forEach(set => {
      if (!set || set.type === 'W') return;
      rpeTotal++;
      if ((set.rpe !== '' && set.rpe != null) || (set.rir !== '' && set.rir != null)) rpeCovered++;
    });
  }));
  const effortCoverage = rpeTotal ? Math.round(rpeCovered / rpeTotal * 100) : null;
  const ready = recentReadiness();
  const top = insights[0] || null;
  const status = top?.kind === 'readiness'
    ? { label: 'Hazır oluşu gözden geçir', tone: 'amber' }
    : top && top.priority <= 1
      ? { label: 'Öncelikli koç notu var', tone: 'lime' }
      : recent28.length < 4
        ? { label: 'Veri birikimi sürüyor', tone: 'blue' }
        : { label: 'Öncelikli uyarı yok', tone: 'lime' };
  const category = {
    consistency: 'DEVAMLILIK', load: 'ANTRENMAN YÜKÜ', muscle: 'KAS DAĞILIMI',
    patterns: 'HAREKET ÇEŞİTLİLİĞİ', performance: 'PERFORMANS',
    readiness: 'HAZIR OLUŞ', data: 'VERİ YETERLİLİĞİ', steady: 'GENEL DURUM'
  };
  const icon = { consistency: '◷', load: '↗︎', muscle: '◉', patterns: '⌘', performance: '↟', readiness: '⌁', data: '＋', steady: '✓' };
  const tone = { consistency: 'blue', load: 'amber', muscle: 'violet', patterns: 'blue', performance: 'green', readiness: 'amber', data: 'muted', steady: 'green' };
  const renderInsight = (item, index) => `
    <details class="tf4-insight" ${index === 0 ? 'open' : ''}>
      <summary>
        <span class="tf4-insight-icon ${tone[item.kind] || 'muted'}">${icon[item.kind] || '•'}</span>
        <span class="tf4-insight-heading"><small>${escapeHtml(category[item.kind] || 'KOÇ NOTU')}</small><b>${escapeHtml(item.title)}</b></span>
        <span class="tf4-insight-chevron">⌄</span>
      </summary>
      <div class="tf4-insight-content">
        <p>${escapeHtml(item.why)}</p>
        <div class="tf4-coach-action"><small>ÖNERİLEN SONRAKİ ADIM</small><span>${escapeHtml(item.action)}</span></div>
        <div class="tf4-insight-evidence"><span><b>Dayanak</b>${escapeHtml(item.evidence)}</span><span><b>Güven düzeyi</b>${escapeHtml(item.confidence)}</span></div>
      </div>
    </details>`;

  panel.innerHTML = `
    <div class="tf4-coach-hero">
      <div class="tf4-coach-orbit" aria-hidden="true"></div>
      <div class="tf4-coach-brand"><span class="tf4-coach-brand-mark">✦</span><span>TRAK <b>INTELLIGENCE</b> <i>/ TRAINING COACH</i></span></div>
      <div class="tf4-coach-hero-row">
        <div><div class="tf4-coach-eyebrow">KİŞİSEL PERFORMANS ANALİZİ</div><h3>Antrenmanının<br><em>net fotoğrafı.</em></h3></div>
        <span class="tf4-coach-status ${status.tone}"><i></i>${status.label}</span>
      </div>
      <p class="tf4-coach-intro">Kayıtlı antrenmanlarını, set hacmini, performans eğilimlerini ve kendi hazır oluş bildirimlerini birlikte yorumluyorum. Her değerlendirme dayandığı veriyle birlikte sunulur.</p>
      <div class="tf4-coach-kpis">
        <div><small>SON 28 GÜN</small><strong>${sayiYaz(recent28.length)}</strong><span>tamamlanan seans</span></div>
        <div><small>SON 7 GÜN</small><strong>${sayiYaz(sets7)}</strong><span>${sayiYaz(volume7 / 1000, 1)} t tahmini tonaj</span></div>
        <div><small>HAFTALIK SIKLIK</small><strong>${sayiYaz(activeDays28 / 4, 1)} / ${targetDays}</strong><span>ortalama gün / kişisel hedef</span></div>
        <div><small>RPE / RIR KAYDI</small><strong>${effortCoverage == null ? '—' : `${effortCoverage}%`}</strong><span>${rpeTotal ? `${rpeCovered}/${rpeTotal} sette` : 'henüz set verisi yok'}</span></div>
      </div>
    </div>

    <section class="tf4-coach-section">
      <div class="tf4-section-head"><div><small>01 / ÖNCELİKLİ DEĞERLENDİRME</small><h4>Koçun odağı</h4></div><span class="tf4-count-pill">${insights.length} içgörü</span></div>
      ${top ? `<article class="tf4-featured-insight ${tone[top.kind] || 'muted'}"><div class="tf4-featured-top"><span class="tf4-insight-icon ${tone[top.kind] || 'muted'}">${icon[top.kind] || '•'}</span><div><small>${escapeHtml(category[top.kind] || 'KOÇ NOTU')}</small><h5>${escapeHtml(top.title)}</h5></div></div><p>${escapeHtml(top.why)}</p><div class="tf4-coach-action"><small>ŞİMDİ NE YAPABİLİRSİN?</small><span>${escapeHtml(top.action)}</span></div><div class="tf4-insight-evidence"><span><b>Veri dayanağı</b>${escapeHtml(top.evidence)}</span><span><b>Güven</b>${escapeHtml(top.confidence)}</span></div></article>` : '<div class="tf4-empty">Henüz değerlendirme üretilemedi. Antrenman kayıtların geldikçe bu alan kişisel içgörülerle güncellenecek.</div>'}
    </section>

    <section class="tf4-coach-section">
      <div class="tf4-section-head"><div><small>02 / DERİN ANALİZ</small><h4>Diğer koç içgörüleri</h4></div><span class="tf4-muted-count">Açmak için dokun</span></div>
      <div class="tf4-insight-stack">${insights.length > 1 ? insights.slice(1).map((item, index) => renderInsight(item, index + 1)).join('') : '<div class="tf4-empty">Şu an başka bir öncelikli sinyal yok. Yeni kayıtlar geldikçe performans, hacim ve devamlılık eğilimleri yeniden değerlendirilir.</div>'}</div>
    </section>

    <section class="tf4-coach-section tf4-coach-context">
      <div class="tf4-section-head"><div><small>03 / BAĞLAM</small><h4>Hazır oluş ve veri kalitesi</h4></div><span class="tf4-count-pill">${ready.records.length} kayıt</span></div>
      ${ready.records.length ? `<div class="tf4-readiness-grid"><div><small>ORT. UYKU</small><b>${ready.sleep == null ? '—' : `${sayiYaz(ready.sleep, 1)} sa`}</b></div><div><small>YORGUNLUK</small><b>${ready.fatigue == null ? '—' : `${sayiYaz(ready.fatigue, 1)}/5`}</b></div><div><small>KAS AĞRISI</small><b>${ready.soreness == null ? '—' : `${sayiYaz(ready.soreness, 1)}/5`}</b></div><div><small>MOTİVASYON</small><b>${ready.motivation == null ? '—' : `${sayiYaz(ready.motivation, 1)}/5`}</b></div></div>` : '<div class="tf4-empty">Son 7 günde hazır oluş kaydı yok. Uyku, yorgunluk ve kas ağrısı bildirimleri değerlendirmeyi bağlama oturtmaya yardımcı olur.</div>'}
      <div class="tf4-coach-context-note">Hazır oluş verileri öznel kullanıcı bildirimidir; fizyolojik toparlanma, sakatlık riski veya tıbbi durum ölçümü değildir. ${effortCoverage == null ? 'RPE/RIR kaydı eklendikçe yük önerilerinin efor bağlamı güçlenir.' : `Son 28 gündeki set kayıtlarının ${effortCoverage}%'inde RPE veya RIR alanı doldurulmuş.`}</div>
      <button type="button" class="tf4-readiness-link">Bugünkü hazır oluş kaydını aç <span>↗︎</span></button>
    </section>

    <details class="tf4-methodology">
      <summary><span>Koç nasıl karar veriyor?</span><small>Bilimsel çerçeve ve kaynaklar</small></summary>
      <div class="tf4-methodology-body">
        <p><b>Hedefe göre yorumlama:</b> Kas gelişimi, kuvvet ve genel kondisyon aynı reçeteyle ele alınmaz. Haftalık set hacmi, sıklık, efor ve devamlılık birlikte değerlendirilir. Yaklaşık 10 set/hafta bir başlangıç referansıdır; herkes için zorunlu eşik değildir.</p>
        <p><b>Performans:</b> Tek seanstan kesin sonuç çıkarılmaz. Egzersiz bazında yük, tekrar, tahmini 1RM ve varsa RPE/RIR eğilimi birkaç kayıt boyunca karşılaştırılır.</p>
        <p><b>Yük yönetimi:</b> Set sayısındaki artış otomatik olarak iyi veya kötü kabul edilmez. Performans, kullanıcı bildirimleri ve önceki dönemle birlikte incelenir.</p>
        <p><b>Veri sınırlılığı:</b> Egzersiz-kas eşleşmeleri ve set ayrıntıları doğru kaydedilmelidir. Bu ekran antrenman günlüğü üzerinden kural tabanlı değerlendirme yapar; klinik karar, gerçek zamanlı biyometrik ölçüm veya insan antrenör değerlendirmesi değildir.</p>
        <div class="tf4-source-links"><a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noopener noreferrer">ACSM · 2026 direnç antrenmanı güncellemesi ↗︎</a><a href="https://help.hevyapp.com/hc/en-us/articles/33106320824727-Everything-You-Need-to-Know-About-the-Hevy-App-2026-Features-Guide" target="_blank" rel="noopener noreferrer">Hevy · egzersiz geçmişi, PR, e1RM, RPE ve antrenman raporları ↗︎</a><a href="https://www.hevyapp.com/features/training-chart/" target="_blank" rel="noopener noreferrer">Hevy · kas dağılımı ve dönemsel antrenman grafikleri ↗︎</a></div>
      </div>
    </details>
  `;
  const readinessLink = panel.querySelector('.tf4-readiness-link');
  if (readinessLink) readinessLink.onclick = () => {
    const target = document.getElementById('trak-v2-save-readiness');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.focus({ preventScroll: true });
    } else showAppToast('Hazır oluş kaydı biraz aşağıdaki kartta bulunuyor.');
  };
}

export function buildMuscleMapPanel() {
  const panel=document.createElement('section'); panel.className='feature-card tf3-panel'; panel.id='tf3-muscle-map-panel';
  panel.innerHTML=`<div class="tf3-heading-row"><div><div class="tf3-kicker">KAS KATKISI</div><h3>Kas haritası · son 7 gün</h3></div><span class="tf3-chip">7 günlük kayan pencere</span></div><div class="tf3-muted">Gerçekleşen antrenman geçmişinden hesaplanır. Doğrudan çalışan kas 1,0; veritabanında tanımlı ikincil kas 0,5 set katkısı alır. Renkler fizyolojik toparlanma veya herkes için ideal hacim ölçümü değildir.</div><div id="tf3-muscle-map-mount"></div>`;
  const mount=panel.querySelector('#tf3-muscle-map-mount');
  S.selectedAnalysisMode='volume';
  renderAnalysis(buildTrainingHistoryProgram(7),mount);
  const recovery=mount.querySelector('[data-mode="recovery"]'); if(recovery) recovery.remove();
  const volume=mount.querySelector('[data-mode="volume"]'); if(volume) volume.textContent='Son 7 gün';
  const title=mount.querySelector('.analysis-title'); if(title) title.textContent='Gerçekleşen antrenman · 7 günlük kas dağılımı';
  const legend=mount.querySelector('.volume-legend'); if(legend) legend.insertAdjacentHTML('afterend','<div class="feature-muted" style="margin:0 0 8px;font-size:11px">Set katkısı tahminidir; yardımcı kasların katılımı egzersiz veritabanındaki eşleştirmeye bağlıdır.</div>');
  return panel;
}
