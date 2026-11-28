const STORAGE_CONFIG_KEY = 'feed_finito_config_v1';
const STORAGE_STATE_KEY = 'feed_finito_state_v1';

const DEFAULT_CONFIG = {
  cooldownMinutes: 30,
  showFloatingBadge: true,
  sharedCooldown: false,
  minViewMs: 600,
  sites: {
    youtube_feed: { name: 'YouTube (Inicio / Suscripciones)', enabled: true, limit: 12 },
    youtube_related: { name: 'YouTube (Videos sugeridos)', enabled: true, limit: 10 },
    youtube_shorts: { name: 'YouTube Shorts', enabled: true, limit: 8 },
    instagram_feed: { name: 'Instagram (Inicio / Explorar)', enabled: true, limit: 15 },
    instagram_reels: { name: 'Instagram Reels', enabled: true, limit: 8 },
    facebook_feed: { name: 'Facebook (Inicio / Watch)', enabled: true, limit: 15 },
    facebook_reels: { name: 'Facebook Reels', enabled: true, limit: 8 },
    x_feed: { name: 'X / Twitter (Inicio / Explorar)', enabled: true, limit: 20 },
    reddit_feed: { name: 'Reddit (Inicio / Subreddits)', enabled: true, limit: 15 },
    tiktok_feed: { name: 'TikTok (Para ti / Siguiendo)', enabled: true, limit: 10 },
    threads_feed: { name: 'Threads (Inicio)', enabled: true, limit: 15 },
  },
};

function mergeConfig(saved) {
  const cfg = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  if (!saved || typeof saved !== 'object') return cfg;
  if (typeof saved.cooldownMinutes === 'number' && saved.cooldownMinutes >= 1) cfg.cooldownMinutes = saved.cooldownMinutes;
  if (typeof saved.showFloatingBadge === 'boolean') cfg.showFloatingBadge = saved.showFloatingBadge;
  if (typeof saved.sharedCooldown === 'boolean') cfg.sharedCooldown = saved.sharedCooldown;
  if (typeof saved.minViewMs === 'number' && saved.minViewMs >= 100) cfg.minViewMs = saved.minViewMs;
  if (saved.sites && typeof saved.sites === 'object') {
    for (const id of Object.keys(cfg.sites)) {
      if (saved.sites[id]) {
        if (typeof saved.sites[id].enabled === 'boolean') cfg.sites[id].enabled = saved.sites[id].enabled;
        if (typeof saved.sites[id].limit === 'number' && saved.sites[id].limit >= 1) {
          cfg.sites[id].limit = Math.floor(saved.sites[id].limit);
        }
      }
    }
  }
  return cfg;
}

function fmt(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function showMsg(txt) {
  const el = document.getElementById('msg');
  el.textContent = txt;
  setTimeout(() => { if (el.textContent === txt) el.textContent = ''; }, 2500);
}

async function render() {
  const data = await chrome.storage.local.get([STORAGE_CONFIG_KEY, STORAGE_STATE_KEY]);
  const cfg = mergeConfig(data[STORAGE_CONFIG_KEY]);
  const st = data[STORAGE_STATE_KEY] || { perSite: {}, sharedCooldownUntil: 0 };

  document.getElementById('cd').value = cfg.cooldownMinutes;
  document.getElementById('badge').checked = cfg.showFloatingBadge;
  document.getElementById('shared').checked = cfg.sharedCooldown;

  const container = document.getElementById('sites');
  container.innerHTML = '';

  for (const [id, sc] of Object.entries(cfg.sites)) {
    const s = (st.perSite && st.perSite[id]) || { count: 0, cooldownUntil: 0 };
    const until = Math.max(s.cooldownUntil || 0, cfg.sharedCooldown ? (st.sharedCooldownUntil || 0) : 0);
    const inCd = until > Date.now();
    const row = document.createElement('div');
    row.className = 'site-row';
    row.innerHTML = `
      <input type="checkbox" data-en="${id}" ${sc.enabled ? 'checked' : ''} />
      <div>
        <div>${sc.name}</div>
        <div class="site-sub ${inCd ? 'cd' : ''}">
          ${inCd ? `En pausa: ${fmt(until - Date.now())}` : `Sesión actual: ${s.count}/${sc.limit}`}
        </div>
      </div>
      <input type="number" min="1" max="500" data-lim="${id}" value="${sc.limit}" />
    `;
    container.appendChild(row);
  }
}

document.getElementById('save').addEventListener('click', async () => {
  const data = await chrome.storage.local.get([STORAGE_CONFIG_KEY]);
  const cfg = mergeConfig(data[STORAGE_CONFIG_KEY]);
  const cd = parseInt(document.getElementById('cd').value, 10);
  if (!isNaN(cd) && cd >= 1) cfg.cooldownMinutes = cd;
  cfg.showFloatingBadge = document.getElementById('badge').checked;
  cfg.sharedCooldown = document.getElementById('shared').checked;

  for (const id of Object.keys(cfg.sites)) {
    const en = document.querySelector(`[data-en="${id}"]`);
    const lim = document.querySelector(`[data-lim="${id}"]`);
    if (en) cfg.sites[id].enabled = en.checked;
    if (lim) {
      const v = parseInt(lim.value, 10);
      if (!isNaN(v) && v >= 1) cfg.sites[id].limit = v;
    }
  }
  await chrome.storage.local.set({ [STORAGE_CONFIG_KEY]: cfg });
  showMsg('✓ Guardado y aplicado');
  render();
});

document.getElementById('export').addEventListener('click', async () => {
  const data = await chrome.storage.local.get([STORAGE_CONFIG_KEY]);
  const cfg = mergeConfig(data[STORAGE_CONFIG_KEY]);
  await navigator.clipboard.writeText(JSON.stringify(cfg, null, 2));
  showMsg('✓ JSON copiado al portapapeles');
});

document.getElementById('import').addEventListener('click', async () => {
  const raw = prompt('Pega aquí la configuración JSON exportada:');
  if (!raw) return;
  try {
    const parsed = mergeConfig(JSON.parse(raw));
    await chrome.storage.local.set({ [STORAGE_CONFIG_KEY]: parsed });
    showMsg('✓ Configuración importada');
    render();
  } catch (e) {
    alert('JSON inválido: ' + e.message);
  }
});

render();
