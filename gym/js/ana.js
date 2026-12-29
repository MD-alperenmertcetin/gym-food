// Gym ana ekranı
import { buildInsights } from './analiz.js';
import { S } from './durum.js';
import { openCoachingMenu, openSettingsMenu, openSpecificProgram, openWorkoutListsMenu, sayfayaGit } from './gezinti.js';
import { exList, getCoachPreferences, getDashboardStats, getScheduledWorkout, gorunenAd, recentRows, rowMetrics, tarihOku } from './istatistik.js';
import { anaKopek } from './kopek.js';
import { openWorkoutMode } from './odak.js';
import { getProgramList } from './olusturucu.js';
import { escapeHtml, getLocalDateKey } from './ortak.js';

export function renderHomeMenu() {
  const main = document.getElementById('main');
  main.innerHTML = '';

  const programs = getProgramList();
  const stats = getDashboardStats();
  const dayLabels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 11 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
  const dateLabel = now.toLocaleDateString('tr-TR', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
  const tonnageStr = stats.totalTonnage >= 1000
    ? `${(stats.totalTonnage / 1000).toFixed(1)} t`
    : `${stats.totalTonnage.toLocaleString('tr-TR')} kg`;

  // Sıradaki antrenman ve koç kartları
  const scheduled = getScheduledWorkout(), insight = buildInsights()[0] || null;
  let workoutTitle='Sıradaki seansını planla';
  let workoutText='Haftalık takvimine kayıtlı program günlerini ata; antrenmanına tek dokunuşla başla.';
  let workoutMeta='HAFTALIK PLAN';
  let workoutButton='Planını oluştur';
  if(scheduled){
    const dayName=scheduled.day.name || scheduled.day.title || `Gün ${scheduled.weekday+1}`;
    workoutTitle=dayName;
    workoutText=scheduled.offset===0 ? `${scheduled.program.name} · Bugünkü planın hazır. Hareketlerini sırayla tamamla.` : `${scheduled.program.name} · Sıradaki planlı seansın ${scheduled.offset} gün sonra.`;
    workoutMeta=scheduled.offset===0 ? 'BUGÜNÜN ANTRENMANI' : 'SIRADAKİ ANTRENMAN';
    workoutButton=scheduled.offset===0 ? 'Antrenmanı başlat' : 'Programı görüntüle';
  }

  // Son 7 gün özeti
  const recent=recentRows(7), rows=S.gecmis;
  const sessions=recent.length, sets=recent.reduce((n,x)=>n+rowMetrics(x.row).sets,0), volume=recent.reduce((n,x)=>n+rowMetrics(x.row).volume,0);
  const activeDays=new Set(recent.map(x=>getLocalDateKey(x.date))).size;
  const dayMap=Array(7).fill(0);
  recent.forEach(x=>{const idx=(x.date.getDay()+6)%7;dayMap[idx]++;});
  const max=Math.max(1,...dayMap);
  const bars=dayLabels.map((label,i)=>`<div class="tf9-home-bar-day ${dayMap[i]?'is-active':''} ${i===(new Date().getDay()+6)%7?'is-today':''}" title="${label}: ${dayMap[i]} seans"><span class="tf9-home-bar" style="--bar-height:${Math.max(6,dayMap[i]/max*100)}%"></span><small>${label}</small></div>`).join('');
  const last=rows.length?{row:rows[0],date:tarihOku(rows[0].created_at)}:null;
  const lastData=last?.row?.workout_data || {};
  const lastName=lastData.dayLabel || 'Son antrenman';
  const lastExercises=exList(last?.row||{}).length;
  const lastSets=last?rowMetrics(last.row).sets:0;
  const lastVolume=last?rowMetrics(last.row).volume:0;
  const lastDate=last?.date ? last.date.toLocaleDateString('tr-TR',{day:'numeric',month:'long'}) : 'Henüz kayıt yok';
  const prefs=getCoachPreferences();
  const goalText={hypertrophy:'Kas gelişimi',strength:'Kuvvet',general:'Genel kondisyon'}[prefs.goal]||'Kişisel hedef';

  const dashboard = document.createElement('div');
  dashboard.className = 'tf-home-dashboard';
  dashboard.innerHTML = `
    <section class="tf-home-hero" aria-labelledby="tf-home-title">
      <div class="tf-home-hero-glow" aria-hidden="true"></div>
      <div class="tf-home-hero-top">
        <div class="tf-home-date"><span class="tf-home-live-dot"></span>${escapeHtml(dateLabel)}</div>
        <div class="tf-home-brand-tag">TRAK <b>PERFORMANCE</b></div>
      </div>
      <div class="tf-home-hero-copy">
        <div class="tf-home-kicker">${greeting}, ${gorunenAd()}</div>
        <h2 id="tf-home-title">Bugün kendin için<br><span>bir adım daha.</span></h2>
        <p>${programs.length > 0
          ? `${programs.length} kayıtlı programın hazır. İlerlemeni takip et ve sıradaki antrenmanına odaklan.`
          : 'İlk programını oluştur, antrenmanlarını kaydet ve gelişimini verilerle takip et.'}</p>
      </div>
      <div class="tf-home-hero-actions">
        <button class="tf-home-primary-btn" type="button" data-home-action="workouts">
          <span>${programs.length > 0 ? 'Antrenmanlarıma git' : 'İlk programımı oluştur'}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </button>
        <button class="tf-home-ghost-btn" type="button" data-home-action="coach">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>
          <span>Gelişimimi incele</span>
        </button>
      </div>
      <div class="tf-home-hero-foot">
        <span><b>${stats.totalWorkouts}</b> tamamlanan seans</span>
        <span class="tf-home-foot-separator"></span>
        <span><b>${tonnageStr}</b> toplam tonaj</span>
      </div>
    </section>

    <section class="tf-home-overview" aria-label="Antrenman özeti">
      <div class="tf-home-section-heading">
        <div><span class="tf-home-section-kicker">GENEL BAKIŞ</span><h3>İlerlemen</h3></div>
        <span class="tf-home-period">Tüm zamanlar / bu hafta</span>
      </div>
      <div class="tf-home-stat-grid">
        <article class="tf-home-stat tf-home-stat-featured">
          <div class="tf-home-stat-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></div>
          <div class="tf-home-stat-value">${stats.weekWorkouts}</div>
          <div class="tf-home-stat-label">Bu hafta</div>
          <div class="tf-home-stat-note">tamamlanan seans</div>
        </article>
        <article class="tf-home-stat">
          <div class="tf-home-stat-icon tf-home-stat-icon-warm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c4.4 0 8-3.2 8-7.4 0-2.7-1.4-4.8-3.3-6.4.1 2-1.1 3.2-2.2 3.6C14.8 7.2 12.8 3.8 9 2c.7 4.6-4 6.7-4 12.4C5 18.7 8.1 22 12 22Z"/></svg></div>
          <div class="tf-home-stat-value">${stats.streakWeeks}<small> hf</small></div>
          <div class="tf-home-stat-label">Haftalık seri</div>
          <div class="tf-home-stat-note">üst üste aktif hafta</div>
        </article>
        <article class="tf-home-stat">
          <div class="tf-home-stat-icon tf-home-stat-icon-blue"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12M6 20h12M8 4v4a4 4 0 0 0 8 0V4M8 20v-4a4 4 0 0 1 8 0v4"/></svg></div>
          <div class="tf-home-stat-value">${programs.length}</div>
          <div class="tf-home-stat-label">Program</div>
          <div class="tf-home-stat-note">kayıtlı antrenman planı</div>
        </article>
      </div>
    </section>

    <section class="tf-home-command-grid">
      <article class="tf-home-command-card primary">
      <div class="tf-home-command-top"><span class="tf-home-command-kicker">${workoutMeta}</span><span class="tf-home-command-chip">${scheduled ? `${scheduled.day.exercises?.length || 0} hareket` : 'KİŞİSEL PLAN'}</span></div>
      <h3>${escapeHtml(workoutTitle)}</h3>
      <p>${escapeHtml(workoutText)}</p>
      <div class="tf-home-command-meta"><span><b>${scheduled ? escapeHtml(scheduled.program.name || 'Program') : 'Planlama'}</b></span></div>
      <button type="button" class="tf-home-command-btn" data-home-v8-workout><span>${workoutButton}</span><span>↗︎</span></button>
    </article>
    <article class="tf-home-command-card coach">
      <div class="tf-home-command-top"><span class="tf-home-command-kicker">TRAK INTELLIGENCE</span><span class="tf-home-command-chip">KOÇ NOTU</span></div>
      <h3>${insight ? 'Koçun bugünkü odağı' : 'Gelişimini keşfet'}</h3>
      <p>${insight ? escapeHtml(String(insight.title).slice(0, 150)) : 'Kas dağılımı, performans eğilimleri ve antrenman devamlılığı tek yerde.'}</p>
      <div class="tf-home-command-meta"><span><b>${insight ? (insight.kind||'analiz').toLocaleUpperCase('tr-TR') : 'KİŞİSEL ANALİZ'}</b></span></div>
      <button type="button" class="tf-home-command-btn" data-home-v8-coach><span>Koç değerlendirmesini aç</span><span>↗︎</span></button>
    </article>
    </section>

    <section class="tf-home-weekly" aria-label="Haftalık antrenman aktivitesi">
      <div class="tf-home-section-heading tf-home-week-heading">
        <div><span class="tf-home-section-kicker">RİTİMİNİ KORU</span><h3>Bu haftaki aktivite</h3></div>
        <div class="tf-home-week-count"><b>${stats.weekWorkouts}</b><span>seans</span></div>
      </div>
      <div class="tf-home-week-days">
        ${dayLabels.map((label, index) => `
          <div class="tf-home-week-day ${index === stats.todayIdx ? 'is-today' : ''} ${stats.weekDaysActive[index] ? 'is-active' : ''}">
            <div class="tf-home-week-bar-wrap"><span class="tf-home-week-bar"></span></div>
            <span class="tf-home-week-label">${label}</span>
            ${index === stats.todayIdx ? '<span class="tf-home-today-dot"></span>' : '<span class="tf-home-today-spacer"></span>'}
          </div>
        `).join('')}
      </div>
      <div class="tf-home-week-legend"><span><i></i> Antrenman yapılan gün</span><span>Hafta başlangıcı: Pazartesi</span></div>
    </section>

    <section class="tf-home-shortcuts" aria-label="Uygulama bölümleri">
      <div class="tf-home-section-heading">
        <div><span class="tf-home-section-kicker">ÇALIŞMA ALANIN</span><h3>Hızlı erişim</h3></div>
      </div>
      <div class="tf-home-shortcut-grid"></div>
    </section>

    <section class="tf9-home-pulse">
      <div class="tf9-home-head"><div><div class="tf9-home-kicker">SON 7 GÜN · ANTRENMAN ÖZETİ</div><h3>Geçtiğimiz 7 günün özeti.</h3></div><span class="tf9-live-tag"><i></i> KAYITLARINDAN</span></div>
    <div class="tf9-home-grid">
      <article class="tf9-home-card">
        <div class="tf9-home-card-head"><b>HAFTALIK YÜK</b><span>${activeDays} aktif gün</span></div>
        <div class="tf9-home-metrics">
          <div class="tf9-home-metric"><strong>${sessions}</strong><small>Seans</small></div>
          <div class="tf9-home-metric"><strong>${sets}</strong><small>Çalışma seti</small></div>
          <div class="tf9-home-metric"><strong>${volume>=1000?(volume/1000).toFixed(1)+'t':Math.round(volume)+'kg'}</strong><small>Tahmini tonaj</small></div>
        </div>
        <div class="tf9-home-bars">${bars}</div>
      </article>
      <article class="tf9-home-card tf9-home-last">
        <div class="tf9-home-card-head"><b>SON ANTRENMAN</b><span>${lastDate}</span></div>
        <div class="tf9-home-last-date">${last?'SON KAYITLI SEANS':'ANTRENMAN GÜNLÜĞÜ'}</div>
        <h4>${last?escapeHtml(lastName):'İlk seansını kaydet'}</h4>
        <p>${last?`${lastExercises} hareket ile tamamlanan seans. Sonraki seansında aynı hareketleri karşılaştırabilir, kayıtlarını geliştirebilirsin.`:'Antrenmanlarını kaydettikçe son seansın, hacmin ve hareket performansın burada görünecek.'}</p>
        <div class="tf9-home-last-stats">${last?`<span>${lastSets} set</span><span>${lastVolume>=1000?(lastVolume/1000).toFixed(1)+' t':Math.round(lastVolume)+' kg'} tonaj</span>`:`<span>${rows.length} kayıtlı seans</span>`}<span>${escapeHtml(goalText)}</span></div>
        <button type="button" class="tf9-home-action" data-tf9-home-history><span>${last?'Antrenman geçmişini incele':'Programlarına git'}</span><span>↗︎</span></button>
      </article>
    </div>
    <div class="tf9-home-note"><span><b>Hedefin:</b> ${escapeHtml(goalText)} · haftada ${Number(prefs.trainingDays)||4} gün</span><span>Tonaj tek başına performans göstergesi değildir.</span></div>
    </section>
  `;
  const kopek = anaKopek(renderHomeMenu);
  if (kopek) dashboard.prepend(kopek);
  main.appendChild(dashboard);

  const actions = {
    workouts: () => programs.length > 0 ? openWorkoutListsMenu() : sayfayaGit(3),
    builder: () => sayfayaGit(3),
    history: () => { S.historySubTab = 'list'; sayfayaGit(2); },
    coach: () => openCoachingMenu(),
    measurements: () => sayfayaGit(5),
    share: () => sayfayaGit(4),
    settings: () => openSettingsMenu()
  };

  dashboard.querySelector('[data-home-action="workouts"]').addEventListener('click', actions.workouts);
  dashboard.querySelector('[data-home-action="coach"]').addEventListener('click', actions.coach);

  dashboard.querySelector('[data-home-v8-workout]').onclick = () => {
    if (scheduled?.offset === 0) openWorkoutMode(scheduled.day);
    else if (scheduled) openSpecificProgram(scheduled.program.id);
    else openCoachingMenu();
  };
  dashboard.querySelector('[data-home-v8-coach]').onclick = actions.coach;
  dashboard.querySelector('[data-tf9-home-history]').onclick = () => (last ? actions.history() : openWorkoutListsMenu());

  const shortcuts = [
    {
      title: 'Antrenmanlarım',
      desc: programs.length > 0 ? `${programs.length} program · set ve PR takibi` : 'Kayıtlı programlarını görüntüle',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/><path d="m17 16 2 2 3-4"/></svg>',
      tone: 'lime', action: actions.workouts, featured: true
    },
    {
      title: 'Program oluştur', desc: 'Kendi antrenman planını tasarla',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
      tone: 'cyan', action: actions.builder
    },
    {
      title: 'Geçmiş & gelişim', desc: 'Kayıtlar, grafikler ve kişisel rekorlar',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/></svg>',
      tone: 'amber', action: actions.history
    },
    {
      title: 'Akıllı koç', desc: 'Kas dağılımı ve antrenman analizleri',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
      tone: 'cyan', action: actions.coach
    },
    {
      title: 'Vücut ölçümleri', desc: 'Kilo ve çevre ölçümlerini izle',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="9"/></svg>',
      tone: 'violet', action: actions.measurements
    },
    {
      title: 'Program paylaş', desc: 'Arkadaşına gönder ya da ondan al',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1"/></svg>',
      tone: 'blue', action: actions.share
    },
    {
      title: 'Ayarlar & yedekleme', desc: 'Tema, sayaç ve veri güvenliği',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6L6.3 16l1.4-1.1a8 8 0 0 1 0-1.8L6.3 12l1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8H14l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 1.9Z"/></svg>',
      tone: 'neutral', action: actions.settings
    }
  ];

  const shortcutGrid = dashboard.querySelector('.tf-home-shortcut-grid');
  shortcuts.forEach(item => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `tf-home-shortcut tf-home-shortcut-${item.tone}${item.featured ? ' is-featured' : ''}`;
    card.innerHTML = `
      <span class="tf-home-shortcut-icon">${item.icon}</span>
      <span class="tf-home-shortcut-copy"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.desc)}</small></span>
      <span class="tf-home-shortcut-arrow" aria-hidden="true">↗︎</span>
    `;
    card.addEventListener('click', item.action);
    shortcutGrid.appendChild(card);
  });
}
