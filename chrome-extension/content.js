(function () {
  'use strict';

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

  const SITE_DEFS = {
    youtube_feed: {
      mode: 'feed',
      matchHost: (h) => h === 'youtube.com' || h.endsWith('.youtube.com'),
      matchPath: (p) =>
        p === '/' || p === '/feed/subscriptions' || p === '/feed/explore' || p === '/feed/trending',
      itemSelectors: [
        'ytd-rich-item-renderer',
        'ytm-rich-item-renderer',
        'ytm-video-with-context-renderer',
        'ytd-grid-video-renderer',
      ],
      sentinelSelectors: [
        'ytd-continuation-item-renderer',
        'ytm-continuation-item-renderer',
        'c3-next-continuation',
      ],
      feedContainerSelectors: [
        'ytd-rich-grid-renderer #contents',
        'ytm-rich-grid-renderer .rich-grid-renderer-contents',
        'ytm-section-list-renderer',
        'ytd-browse[page-subtype="home"] #primary',
        'ytd-browse[page-subtype="subscriptions"] #primary',
      ],
    },
    youtube_related: {
      mode: 'feed',
      matchHost: (h) => h === 'youtube.com' || h.endsWith('.youtube.com'),
      matchPath: (p) => p === '/watch',
      itemSelectors: [
        '#related ytd-compact-video-renderer',
        '#related ytd-compact-playlist-renderer',
        '#related ytd-compact-radio-renderer',
        '#related yt-lockup-view-model',
        '#related ytd-reel-shelf-renderer',
        'ytm-item-section-renderer[section-identifier="related-items"] ytm-video-with-context-renderer',
        'ytm-item-section-renderer[section-identifier="related-items"] ytm-compact-video-renderer',
        'ytm-item-section-renderer[section-identifier="related-items"] ytm-rich-item-renderer',
        'ytm-item-section-renderer[section-identifier="related-items"] ytm-reel-shelf-renderer',
        'ytm-single-column-watch-next-results-renderer ytm-video-with-context-renderer',
        'ytm-single-column-watch-next-results-renderer ytm-compact-video-renderer',
        'ytm-watch-next-secondary-results-renderer ytm-video-with-context-renderer',
      ],
      sentinelSelectors: [
        '#related ytd-continuation-item-renderer',
        'ytm-item-section-renderer[section-identifier="related-items"] ytm-continuation-item-renderer',
        'ytm-item-section-renderer[section-identifier="related-items"] c3-next-continuation',
        'ytm-single-column-watch-next-results-renderer ytm-continuation-item-renderer',
      ],
      feedContainerSelectors: [
        '#related #items',
        'ytd-watch-next-secondary-results-renderer #items',
        '#related',
        'ytm-item-section-renderer[section-identifier="related-items"]',
        'ytm-watch-next-secondary-results-renderer',
        'ytm-single-column-watch-next-results-renderer',
      ],
    },
    youtube_shorts: {
      mode: 'reel',
      reelTrackBy: 'url',
      matchHost: (h) => h === 'youtube.com' || h.endsWith('.youtube.com'),
      matchPath: (p) => p.startsWith('/shorts'),
      itemSelectors: [],
      sentinelSelectors: [],
      feedContainerSelectors: ['ytd-shorts', 'ytm-shorts', '#shorts-container'],
    },
    instagram_feed: {
      mode: 'feed',
      matchHost: (h) => h === 'instagram.com' || h.endsWith('.instagram.com'),
      matchPath: (p) => p === '/' || p.startsWith('/explore'),
      itemSelectors: ['main article', 'article[role="presentation"]'],
      sentinelSelectors: ['main [data-visualcompletion="loading-state"]'],
      feedContainerSelectors: ['main section', 'main'],
    },
    instagram_reels: {
      mode: 'reel',
      reelTrackBy: 'url',
      matchHost: (h) => h === 'instagram.com' || h.endsWith('.instagram.com'),
      matchPath: (p) => p.startsWith('/reels') || p.startsWith('/reel/'),
      itemSelectors: [],
      sentinelSelectors: [],
      feedContainerSelectors: ['main'],
    },
    facebook_feed: {
      mode: 'feed',
      matchHost: (h) => h === 'facebook.com' || h.endsWith('.facebook.com'),
      matchPath: (p) =>
        p === '/' || p === '/home.php' || p.startsWith('/watch') || p.startsWith('/feeds'),
      itemSelectors: [
        'div[role="main"] div[aria-posinset]',
        'div[role="feed"] > div[data-pagelet^="FeedUnit"]',
        'div[data-tracking-duration-id]',
        'article[data-ft]',
      ],
      sentinelSelectors: [
        'div[role="feed"] [role="progressbar"]',
        'div[role="main"] [data-visualcompletion="loading-state"]',
      ],
      feedContainerSelectors: ['div[role="feed"]', 'div[role="main"]', '#screen-root'],
    },
    facebook_reels: {
      mode: 'reel',
      reelTrackBy: 'url',
      matchHost: (h) => h === 'facebook.com' || h.endsWith('.facebook.com'),
      matchPath: (p) => p.startsWith('/reel/') || p.startsWith('/reels'),
      itemSelectors: [],
      sentinelSelectors: [],
      feedContainerSelectors: ['div[role="main"]', 'body'],
    },
    x_feed: {
      mode: 'feed',
      matchHost: (h) =>
        h === 'x.com' || h.endsWith('.x.com') || h === 'twitter.com' || h.endsWith('.twitter.com'),
      matchPath: (p) => p === '/' || p === '/home' || p.startsWith('/explore'),
      itemSelectors: [
        'div[data-testid="cellInnerDiv"]:has(article[data-testid="tweet"])',
        'article[data-testid="tweet"]',
      ],
      sentinelSelectors: ['div[data-testid="cellInnerDiv"]:has([role="progressbar"])'],
      feedContainerSelectors: [
        'div[aria-label*="Timeline"]',
        'div[aria-label*="Cronología"]',
        'main section',
        'main',
      ],
    },
    reddit_feed: {
      mode: 'feed',
      matchHost: (h) => h === 'reddit.com' || h.endsWith('.reddit.com'),
      matchPath: (p) => {
        if (p.includes('/comments/')) return false;
        if (p.startsWith('/message') || p.startsWith('/chat') || p.startsWith('/search') || p.startsWith('/settings') || p.startsWith('/submit')) return false;
        return p === '/' || p.startsWith('/r/') || p.startsWith('/best') || p.startsWith('/hot') || p.startsWith('/new') || p.startsWith('/top') || p.startsWith('/popular');
      },
      itemSelectors: [
        'shreddit-post',
        'article.w-full',
        'div[data-testid="post-container"]',
        '#siteTable .thing.link',
      ],
      sentinelSelectors: ['faceplate-partial[loading="lazy"]', 'shreddit-feed-page-marker'],
      feedContainerSelectors: ['shreddit-feed', 'main', '#siteTable'],
    },
    tiktok_feed: {
      mode: 'reel',
      reelTrackBy: 'dom',
      matchHost: (h) => h === 'tiktok.com' || h.endsWith('.tiktok.com'),
      matchPath: (p) =>
        p === '/' || p.startsWith('/foryou') || p.startsWith('/following') || p.startsWith('/explore'),
      itemSelectors: [
        'div[data-e2e="recommend-list-item-container"]',
        'article[data-scroll-index]',
        'div[class*="DivItemContainer"]',
      ],
      sentinelSelectors: [],
      feedContainerSelectors: ['#main-content-homepage_hot', 'main'],
    },
    threads_feed: {
      mode: 'feed',
      matchHost: (h) =>
        h === 'threads.net' || h.endsWith('.threads.net') || h === 'threads.com' || h.endsWith('.threads.com'),
      matchPath: (p) => p === '/' || p.startsWith('/following'),
      itemSelectors: ['div[data-pressable-container="true"]'],
      sentinelSelectors: [],
      feedContainerSelectors: ['main', 'body'],
    },
  };

  let config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  let stateCache = { perSite: {}, sharedCooldownUntil: 0 };
  let activeSiteId = null;
  let intersectionObserver = null;
  let mutationObserver = null;
  let scrollHandler = null;
  let pendingTimers = new WeakMap();
  let observedElements = new WeakSet();
  let lastUrl = location.href;
  let lastReelPath = '';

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

  function saveConfig(cfg) {
    config = cfg;
    try {
      chrome.storage.local.set({ [STORAGE_CONFIG_KEY]: cfg });
    } catch (_) {}
  }

  function saveState(st) {
    stateCache = st;
    try {
      chrome.storage.local.set({ [STORAGE_STATE_KEY]: st });
    } catch (_) {}
  }

  function getSiteState(state, siteId) {
    if (!state.perSite) state.perSite = {};
    if (!state.perSite[siteId]) {
      state.perSite[siteId] = { count: 0, cooldownUntil: 0, seenKeys: [] };
    }
    return state.perSite[siteId];
  }

  function injectStyles() {
    if (document.getElementById('ff-styles')) return;
    const style = document.createElement('style');
    style.id = 'ff-styles';
    style.textContent = `
      .ff-hidden-item { display: none !important; visibility: hidden !important; height: 0 !important; overflow: hidden !important; }
      #ff-badge {
        position: fixed; right: 16px; bottom: 24px; z-index: 2147483640;
        background: rgba(18, 20, 26, 0.9); color: #f3f4f6;
        border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 999px;
        padding: 6px 12px; font: 600 13px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        display: flex; align-items: center; gap: 6px; cursor: pointer;
        backdrop-filter: blur(8px); box-shadow: 0 4px 16px rgba(0,0,0,0.35); user-select: none;
      }
      #ff-badge.ff-cooldown { background: rgba(127, 29, 29, 0.92); border-color: rgba(248, 113, 113, 0.45); }
      .ff-end-card {
        margin: 24px auto; max-width: 520px; width: calc(100% - 28px);
        background: #14171f; color: #f3f4f6; border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 16px; padding: 24px 20px; text-align: center;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-shadow: 0 10px 30px rgba(0,0,0,0.35); box-sizing: border-box; position: relative; z-index: 1000;
      }
      .ff-end-card h2 { margin: 0 0 8px 0; font-size: 19px; font-weight: 700; color: #fff; }
      .ff-end-card p { margin: 6px 0; font-size: 14px; line-height: 1.45; color: #cbd5e1; }
      .ff-countdown {
        display: inline-block; margin: 12px 0; padding: 8px 18px; border-radius: 999px;
        background: rgba(59, 130, 246, 0.16); border: 1px solid rgba(96, 165, 250, 0.35);
        color: #93c5fd; font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums;
      }
      .ff-btn-row { margin-top: 14px; display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
      .ff-btn {
        background: #2563eb; color: #fff; border: none; border-radius: 10px;
        padding: 9px 15px; font-size: 13px; font-weight: 600; cursor: pointer;
      }
      .ff-btn.ff-btn-secondary { background: rgba(255,255,255,0.1); color: #e5e7eb; }
      #ff-reel-overlay {
        position: fixed; inset: 0; z-index: 2147483635; background: rgba(10, 12, 18, 0.94);
        backdrop-filter: blur(10px); display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      #ff-modal-backdrop {
        position: fixed; inset: 0; z-index: 2147483646; background: rgba(0,0,0,0.72);
        backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 14px;
      }
      #ff-modal {
        background: #14171f; color: #f3f4f6; border: 1px solid rgba(255,255,255,0.16);
        border-radius: 16px; width: 100%; max-width: 480px; max-height: 88vh; overflow-y: auto;
        padding: 20px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-sizing: border-box; box-shadow: 0 20px 50px rgba(0,0,0,0.55);
      }
      #ff-modal h3 { margin: 0 0 14px 0; font-size: 18px; display: flex; justify-content: space-between; align-items: center; }
      .ff-field { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 9px 0; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 14px; }
      .ff-field input[type="number"], .ff-site-row input[type="number"] {
        width: 72px; padding: 6px 8px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.22);
        background: #0b0d13; color: #fff; font-size: 14px; text-align: center;
      }
      .ff-site-row { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.07); font-size: 13px; }
      .ff-site-sub { font-size: 11px; color: #94a3b8; margin-top: 2px; }
      #ff-modal input[type="checkbox"] { width: 18px; height: 18px; accent-color: #3b82f6; }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function detectActiveSiteId() {
    const host = location.hostname.toLowerCase();
    const path = location.pathname.toLowerCase();
    for (const [id, def] of Object.entries(SITE_DEFS)) {
      if (def.matchHost(host) && def.matchPath(path)) return id;
    }
    return null;
  }

  function formatRemaining(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function getItemKey(el, siteId) {
    if (el.dataset.ffKey) return el.dataset.ffKey;
    const attrKey =
      el.getAttribute('id') ||
      el.getAttribute('permalink') ||
      el.getAttribute('data-tracking-duration-id') ||
      el.getAttribute('data-scroll-index');
    if (attrKey && attrKey.length > 2) {
      el.dataset.ffKey = `${siteId}:${attrKey}`;
      return el.dataset.ffKey;
    }
    const link = el.querySelector(
      'a[href*="/watch?v="], a[href*="/shorts/"], a[href*="/status/"], a[href*="/p/"], a[href*="/reel/"], a[href*="/comments/"], a[href*="/posts/"], a[href*="/video/"], a[href*="/videos/"], a[href*="/permalink/"], a[href*="story_fbid"], a[href*="fbid="], a[href*="/photo"]'
    );
    if (link && link.getAttribute('href')) {
      const h = link.getAttribute('href');
      let cleanHref = h.split('&')[0].split('?')[0];
      const q = h.includes('?') ? h.split('?')[1] : '';
      const idMatch = q.match(/(?:^|&)(v|fbid|story_fbid)=([^&]+)/);
      if (idMatch) cleanHref += `?${idMatch[1]}=${idMatch[2]}`;
      if (cleanHref && cleanHref !== '/' && cleanHref !== '#') {
        el.dataset.ffKey = `${siteId}:${cleanHref}`;
        return el.dataset.ffKey;
      }
    }
    const pos = el.getAttribute('aria-posinset');
    const snippet = (el.innerText || '').trim().slice(0, 110).replace(/\s+/g, ' ');
    const imgSrc = el.querySelector('img[src*="scontent"], img[src*="fbcdn"]')?.getAttribute('src')?.split('?')[0]?.slice(-40) || '';
    el.dataset.ffKey = `${siteId}:${pos ? 'p' + pos + ':' : ''}${snippet || imgSrc || Math.random().toString(36).slice(2)}`;
    return el.dataset.ffKey;
  }

  function getEffectiveCooldownUntil(state, siteId) {
    const sState = getSiteState(state, siteId);
    return Math.max(sState.cooldownUntil || 0, config.sharedCooldown ? (state.sharedCooldownUntil || 0) : 0);
  }

  function maybeExpireCooldown(state, siteId) {
    const now = Date.now();
    const sState = getSiteState(state, siteId);
    let changed = false;
    if (sState.cooldownUntil && now >= sState.cooldownUntil) {
      sState.cooldownUntil = 0;
      sState.count = 0;
      sState.seenKeys = [];
      changed = true;
    }
    if (config.sharedCooldown && state.sharedCooldownUntil && now >= state.sharedCooldownUntil) {
      state.sharedCooldownUntil = 0;
      for (const k of Object.keys(state.perSite || {})) {
        state.perSite[k].cooldownUntil = 0;
        state.perSite[k].count = 0;
        state.perSite[k].seenKeys = [];
      }
      changed = true;
    }
    if (changed) saveState(state);
    return changed;
  }

  function isInCooldown(siteId) {
    maybeExpireCooldown(stateCache, siteId);
    return getEffectiveCooldownUntil(stateCache, siteId) > Date.now();
  }

  function triggerCooldown(siteId) {
    const until = Date.now() + config.cooldownMinutes * 60 * 1000;
    const sState = getSiteState(stateCache, siteId);
    sState.cooldownUntil = until;
    if (config.sharedCooldown) stateCache.sharedCooldownUntil = until;
    saveState(stateCache);
  }

  function recordViewedKey(siteId, key, el) {
    if (!config.sites[siteId]?.enabled) return;
    maybeExpireCooldown(stateCache, siteId);
    if (getEffectiveCooldownUntil(stateCache, siteId) > Date.now()) {
      enforceCooldownUI(siteId);
      return;
    }
    const sState = getSiteState(stateCache, siteId);
    const limit = config.sites[siteId].limit;
    if (!Array.isArray(sState.seenKeys)) sState.seenKeys = [];
    if (sState.seenKeys.includes(key)) {
      if (el) el.dataset.ffAllowed = '1';
      return;
    }
    if (sState.count >= limit) {
      triggerCooldown(siteId);
      enforceCooldownUI(siteId);
      return;
    }
    sState.seenKeys.push(key);
    if (sState.seenKeys.length > 300) sState.seenKeys = sState.seenKeys.slice(-200);
    sState.count += 1;
    if (el) el.dataset.ffAllowed = '1';
    if (sState.count >= limit) {
      triggerCooldown(siteId);
    } else {
      saveState(stateCache);
    }
    updateBadge(siteId);
    if (sState.count >= limit) enforceCooldownUI(siteId);
  }

  function queryFacebookPosts() {
    const main = document.querySelector('div[role="main"]') || document.body;
    if (!main) return [];
    const isCommentOrDialog = (el) =>
      Boolean(
        el.closest('[role="dialog"]') ||
        el.closest('[aria-label*="Comentario"]') ||
        el.closest('[aria-label*="Comment"]')
      );

    // 1. Atributos explícitos de publicaciones (Comet / móvil)
    const explicit = Array.from(
      main.querySelectorAll(
        'div[aria-posinset], div[role="feed"] > div[data-pagelet^="FeedUnit"], div[data-tracking-duration-id], article[data-ft]'
      )
    ).filter((el) => !isCommentOrDialog(el) && el.offsetHeight >= 100);
    if (explicit.length > 0) {
      return explicit.filter((el) => !explicit.some((o) => o !== el && o.contains(el)));
    }

    // 2. Hijos directos de div[role="feed"] con contenido real de publicación
    const feedEl = main.querySelector('div[role="feed"]');
    if (feedEl) {
      const kids = Array.from(feedEl.children).filter(
        (el) =>
          el.tagName === 'DIV' &&
          el.offsetHeight >= 140 &&
          !el.dataset.ffEndCard &&
          Boolean(
            el.querySelector(
              '[data-ad-rendering-role], [data-ad-comet-preview], [aria-label="Me gusta"], [aria-label="Like"], [aria-label="Comentar"], [aria-label="Comment"], [aria-label="Dejar un comentario"], [role="article"]'
            )
          )
      );
      if (kids.length > 0) return kids;
    }

    // 3. Detección estructural para el layout moderno de Facebook sin role="feed":
    //    subir desde botones de reacción/comentario hasta el hijo directo del contenedor repetitivo
    const anchors = Array.from(
      main.querySelectorAll(
        '[data-ad-rendering-role="like_button"], [data-ad-rendering-role="comment_button"], [aria-label="Me gusta"], [aria-label="Like"], [aria-label="Comentar"], [aria-label="Comment"], [aria-label="Dejar un comentario"]'
      )
    ).filter((a) => !isCommentOrDialog(a));

    if (anchors.length === 0) return [];

    // Contar qué contenedor padre agrupa a la mayor cantidad de tarjetas con anclas
    const parentBuckets = new Map();
    for (const anchor of anchors) {
      let cur = anchor.parentElement;
      while (cur && cur !== main && cur !== document.body) {
        const parent = cur.parentElement;
        if (parent && cur.tagName === 'DIV' && cur.offsetHeight >= 140 && cur.offsetHeight < 5000) {
          if (!parentBuckets.has(parent)) parentBuckets.set(parent, new Set());
          parentBuckets.get(parent).add(cur);
        }
        cur = parent;
      }
    }

    let bestCards = [];
    for (const [parent, cardSet] of parentBuckets.entries()) {
      if (parent === document.body || parent === document.documentElement) continue;
      if (cardSet.size > bestCards.length) {
        bestCards = Array.from(cardSet);
      }
    }
    if (bestCards.length > 0) {
      return bestCards.filter((el) => !bestCards.some((o) => o !== el && o.contains(el)));
    }
    return [];
  }

  function queryFeedItems(siteId) {
    if (siteId === 'facebook_feed') {
      return queryFacebookPosts();
    }
    const def = SITE_DEFS[siteId];
    if (!def || !def.itemSelectors.length) return [];
    let nodes = [];
    try {
      nodes = Array.from(document.querySelectorAll(def.itemSelectors.join(', ')));
    } catch (_) {
      for (const sel of def.itemSelectors) {
        if (sel.includes(':has(')) continue;
        try { nodes.push(...document.querySelectorAll(sel)); } catch (__) {}
      }
    }
    return nodes.filter((el) => !nodes.some((other) => other !== el && other.contains(el)));
  }

  function findFeedContainer(siteId) {
    const def = SITE_DEFS[siteId];
    if (!def) return null;
    for (const sel of def.feedContainerSelectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return document.querySelector('main') || document.body;
  }

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'className') el.className = v;
        else if (k === 'style' && typeof v === 'string') el.style.cssText = v;
        else if (k === 'checked') el.checked = Boolean(v);
        else if (k === 'value') el.value = String(v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else el.setAttribute(k, String(v));
      }
    }
    for (const c of children) {
      if (c === null || c === undefined || c === false) continue;
      if (typeof c === 'string' || typeof c === 'number') el.appendChild(document.createTextNode(String(c)));
      else el.appendChild(c);
    }
    return el;
  }

  function createEndCard(siteId, isOverlay) {
    const until = getEffectiveCooldownUntil(stateCache, siteId);
    const remaining = formatRemaining(until - Date.now());
    const siteCfg = config.sites[siteId];
    const btnRow = h('div', { className: 'ff-btn-row' });
    if (isOverlay) {
      btnRow.appendChild(
        h('button', {
          className: 'ff-btn ff-btn-secondary',
          type: 'button',
          onClick: () => {
            if (history.length > 1) history.back();
            else location.href = '/';
          },
        }, '← Volver atrás')
      );
    }
    btnRow.appendChild(
      h('button', {
        className: 'ff-btn ff-btn-secondary',
        type: 'button',
        onClick: openSettingsModal,
      }, '⚙️ Configurar')
    );

    return h(
      'div',
      { className: 'ff-end-card', 'data-ff-end-card': siteId },
      h('h2', null, 'Llegaste al límite de esta sesión'),
      h(
        'p',
        null,
        'Viste ',
        h('strong', null, String(siteCfg.limit)),
        ' publicaciones/videos en ',
        h('strong', null, siteCfg.name),
        '.'
      ),
      h('div', { className: 'ff-countdown', 'data-ff-countdown': '1' }, remaining),
      h(
        'p',
        { style: 'font-size:12.5px; color:#94a3b8;' },
        'El scroll infinito está pausado hasta que termine la espera.',
        h('br'),
        'Mensajes, búsquedas y perfiles siguen funcionando normal.'
      ),
      btnRow
    );
  }

  function removeEndCards() {
    document.querySelectorAll('[data-ff-end-card]').forEach((el) => el.remove());
    document.getElementById('ff-reel-overlay')?.remove();
    document.querySelectorAll('.ff-hidden-item').forEach((el) => el.classList.remove('ff-hidden-item'));
  }

  function enforceCooldownUI(siteId) {
    const def = SITE_DEFS[siteId];
    if (!def) return;
    const sState = getSiteState(stateCache, siteId);
    const seenSet = new Set(sState.seenKeys || []);

    if (def.mode === 'reel') {
      document.querySelectorAll('video').forEach((v) => { try { if (!v.paused) v.pause(); } catch (_) {} });
      if (!document.getElementById('ff-reel-overlay')) {
        const overlay = document.createElement('div');
        overlay.id = 'ff-reel-overlay';
        overlay.appendChild(createEndCard(siteId, true));
        document.body.appendChild(overlay);
      }
      updateBadge(siteId);
      return;
    }

    const items = queryFeedItems(siteId);
    let lastAllowedEl = null;
    for (const el of items) {
      const key = getItemKey(el, siteId);
      const allowed = el.dataset.ffAllowed === '1' || seenSet.has(key);
      if (allowed) {
        el.dataset.ffAllowed = '1';
        el.classList.remove('ff-hidden-item');
        lastAllowedEl = el;
      } else {
        el.classList.add('ff-hidden-item');
      }
    }
    for (const sel of def.sentinelSelectors || []) {
      document.querySelectorAll(sel).forEach((s) => s.classList.add('ff-hidden-item'));
    }
    let card = document.querySelector(`[data-ff-end-card="${siteId}"]`);
    if (!card) {
      card = createEndCard(siteId, false);
      if (lastAllowedEl && lastAllowedEl.parentElement) lastAllowedEl.insertAdjacentElement('afterend', card);
      else {
        const container = findFeedContainer(siteId);
        if (container) container.prepend(card);
      }
    }
    updateBadge(siteId);
  }

  function updateBadge(siteId) {
    let badge = document.getElementById('ff-badge');
    if (!siteId || !config.sites[siteId]?.enabled || !config.showFloatingBadge) {
      badge?.remove();
      return;
    }
    maybeExpireCooldown(stateCache, siteId);
    const sState = getSiteState(stateCache, siteId);
    const limit = config.sites[siteId].limit;
    const until = getEffectiveCooldownUntil(stateCache, siteId);
    const inCd = until > Date.now();
    if (!badge) {
      badge = document.createElement('button');
      badge.type = 'button';
      badge.id = 'ff-badge';
      badge.title = 'Configurar Feed Finito';
      badge.style.touchAction = 'manipulation';
      badge.style.pointerEvents = 'auto';
      badge.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSettingsModal();
      }, true);
      document.body.appendChild(badge);
    }
    if (inCd) {
      badge.classList.add('ff-cooldown');
      badge.textContent = `⏸ ${formatRemaining(until - Date.now())}`;
    } else {
      badge.classList.remove('ff-cooldown');
      badge.textContent = `📜 ${sState.count}/${limit}`;
    }
  }

  function openSettingsModal() {
    injectStyles();
    document.getElementById('ff-modal-backdrop')?.remove();
    const close = () => backdrop.remove();

    const cdInput = h('input', { id: 'ff-cfg-cd', type: 'number', min: '1', max: '1440', value: config.cooldownMinutes });
    const badgeInput = h('input', { id: 'ff-cfg-badge', type: 'checkbox', checked: config.showFloatingBadge });
    const sharedInput = h('input', { id: 'ff-cfg-shared', type: 'checkbox', checked: config.sharedCooldown });

    const siteControls = {};
    const sitesContainer = h('div');
    for (const [id, sc] of Object.entries(config.sites)) {
      const st = getSiteState(stateCache, id);
      const until = getEffectiveCooldownUntil(stateCache, id);
      const statusTxt =
        until > Date.now()
          ? `En espera: ${formatRemaining(until - Date.now())}`
          : `Vistas en sesión: ${st.count}/${sc.limit}`;
      const enInput = h('input', { type: 'checkbox', checked: sc.enabled });
      const limInput = h('input', { type: 'number', min: '1', max: '500', value: sc.limit });
      siteControls[id] = { enInput, limInput };
      sitesContainer.appendChild(
        h(
          'div',
          { className: 'ff-site-row' },
          enInput,
          h('div', null, h('div', null, sc.name), h('div', { className: 'ff-site-sub' }, statusTxt)),
          limInput
        )
      );
    }

    const modal = h(
      'div',
      { id: 'ff-modal' },
      h(
        'h3',
        null,
        h('span', null, '⚙️ Feed Finito'),
        h('button', { className: 'ff-btn ff-btn-secondary', type: 'button', style: 'padding:4px 10px;', onClick: close }, '✕')
      ),
      h('div', { className: 'ff-field' }, h('label', { for: 'ff-cfg-cd' }, 'Tiempo de espera (minutos)'), cdInput),
      h('div', { className: 'ff-field' }, h('label', { for: 'ff-cfg-badge' }, 'Mostrar contador flotante (ej. 7/15)'), badgeInput),
      h('div', { className: 'ff-field' }, h('label', { for: 'ff-cfg-shared' }, 'Enfriamiento compartido entre redes'), sharedInput),
      h(
        'div',
        { style: 'margin-top:14px; font-size:12px; font-weight:700; text-transform:uppercase; color:#94a3b8;' },
        'Redes vigiladas y límite por sesión'
      ),
      sitesContainer,
      h(
        'div',
        { className: 'ff-btn-row', style: 'margin-top:18px; justify-content:space-between;' },
        h(
          'div',
          { style: 'display:flex; gap:8px;' },
          h('button', {
            className: 'ff-btn ff-btn-secondary',
            type: 'button',
            onClick: () => {
              const json = JSON.stringify(config, null, 2);
              navigator.clipboard?.writeText(json).then(
                () => alert('Configuración copiada al portapapeles.'),
                () => prompt('Copia esta configuración:', json)
              );
            },
          }, 'Exportar'),
          h('button', {
            className: 'ff-btn ff-btn-secondary',
            type: 'button',
            onClick: () => {
              const raw = prompt('Pega aquí la configuración JSON exportada:');
              if (!raw) return;
              try {
                saveConfig(mergeConfig(JSON.parse(raw)));
                close();
                restartWatcher();
                alert('Configuración importada.');
              } catch (err) { alert('JSON inválido: ' + err.message); }
            },
          }, 'Importar')
        ),
        h('button', {
          className: 'ff-btn',
          type: 'button',
          onClick: () => {
            const newCfg = JSON.parse(JSON.stringify(config));
            const cdVal = parseInt(cdInput.value, 10);
            if (!isNaN(cdVal) && cdVal >= 1) newCfg.cooldownMinutes = cdVal;
            newCfg.showFloatingBadge = badgeInput.checked;
            newCfg.sharedCooldown = sharedInput.checked;
            for (const id of Object.keys(newCfg.sites)) {
              const ctrl = siteControls[id];
              if (!ctrl) continue;
              newCfg.sites[id].enabled = ctrl.enInput.checked;
              const v = parseInt(ctrl.limInput.value, 10);
              if (!isNaN(v) && v >= 1) newCfg.sites[id].limit = v;
            }
            saveConfig(newCfg);
            close();
            restartWatcher();
          },
        }, 'Guardar')
      )
    );

    const backdrop = h('div', { id: 'ff-modal-backdrop' }, modal);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    document.body.appendChild(backdrop);
  }

  function scanAndObserve(siteId) {
    if (!siteId || !config.sites[siteId]?.enabled) return;
    if (isInCooldown(siteId)) {
      enforceCooldownUI(siteId);
      return;
    }
    const def = SITE_DEFS[siteId];
    if (def.mode === 'reel' && def.reelTrackBy === 'url') {
      const cleanPath = location.pathname.replace(/\/+$/, '');
      if (cleanPath !== lastReelPath) {
        lastReelPath = cleanPath;
        const segments = cleanPath.split('/').filter(Boolean);
        if (segments.length >= 2) recordViewedKey(siteId, `${siteId}:path:${cleanPath}`, null);
      }
      return;
    }
    const items = queryFeedItems(siteId);
    for (const el of items) {
      if (observedElements.has(el)) continue;
      observedElements.add(el);
      if (intersectionObserver) intersectionObserver.observe(el);
    }
  }

  function stopWatcher() {
    if (intersectionObserver) { intersectionObserver.disconnect(); intersectionObserver = null; }
    if (mutationObserver) { mutationObserver.disconnect(); mutationObserver = null; }
    if (scrollHandler) { window.removeEventListener('scroll', scrollHandler); scrollHandler = null; }
    observedElements = new WeakSet();
    pendingTimers = new WeakMap();
    removeEndCards();
    document.getElementById('ff-badge')?.remove();
  }

  function startWatcher(siteId) {
    stopWatcher();
    activeSiteId = siteId;
    if (!siteId || !config.sites[siteId]?.enabled) return;
    injectStyles();
    lastReelPath = '';

    intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (!activeSiteId || !config.sites[activeSiteId]?.enabled) return;
        for (const entry of entries) {
          const el = entry.target;
          const visibleEnough =
            entry.isIntersecting &&
            (entry.intersectionRatio >= 0.3 || entry.intersectionRect.height >= 180);
          if (visibleEnough) {
            if (!pendingTimers.has(el)) {
              const t = setTimeout(() => {
                pendingTimers.delete(el);
                if (!activeSiteId) return;
                recordViewedKey(activeSiteId, getItemKey(el, activeSiteId), el);
              }, config.minViewMs);
              pendingTimers.set(el, t);
            }
          } else if (pendingTimers.has(el)) {
            clearTimeout(pendingTimers.get(el));
            pendingTimers.delete(el);
          }
        }
      },
      { threshold: [0.05, 0.2, 0.35] }
    );

    let scanScheduled = false;
    const scheduleScan = () => {
      if (scanScheduled) return;
      scanScheduled = true;
      setTimeout(() => {
        scanScheduled = false;
        if (activeSiteId) scanAndObserve(activeSiteId);
      }, 250);
    };
    mutationObserver = new MutationObserver(scheduleScan);
    mutationObserver.observe(document.body || document.documentElement, { childList: true, subtree: true });
    scrollHandler = scheduleScan;
    window.addEventListener('scroll', scrollHandler, { passive: true });

    scanAndObserve(siteId);
    updateBadge(siteId);
  }

  function restartWatcher() {
    startWatcher(detectActiveSiteId());
  }

  function onUrlChange() {
    const newSiteId = detectActiveSiteId();
    if (newSiteId !== activeSiteId) startWatcher(newSiteId);
    else if (newSiteId) scanAndObserve(newSiteId);
  }

  function hookHistory() {
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function () { const r = origPush.apply(this, arguments); setTimeout(onUrlChange, 150); return r; };
    history.replaceState = function () { const r = origReplace.apply(this, arguments); setTimeout(onUrlChange, 150); return r; };
    window.addEventListener('popstate', () => setTimeout(onUrlChange, 150));

    setInterval(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        onUrlChange();
      }
      if (!activeSiteId || !config.sites[activeSiteId]?.enabled) return;
      if (maybeExpireCooldown(stateCache, activeSiteId)) {
        removeEndCards();
        startWatcher(activeSiteId);
        return;
      }
      const until = getEffectiveCooldownUntil(stateCache, activeSiteId);
      if (until > Date.now()) {
        const remText = formatRemaining(until - Date.now());
        document.querySelectorAll('[data-ff-countdown="1"]').forEach((el) => { el.textContent = remText; });
        if (SITE_DEFS[activeSiteId]?.mode === 'reel') {
          document.querySelectorAll('video').forEach((v) => { try { if (!v.paused) v.pause(); } catch (_) {} });
        }
      }
      updateBadge(activeSiteId);
    }, 1000);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[STORAGE_CONFIG_KEY]) {
      config = mergeConfig(changes[STORAGE_CONFIG_KEY].newValue);
      restartWatcher();
    }
    if (changes[STORAGE_STATE_KEY] && changes[STORAGE_STATE_KEY].newValue) {
      stateCache = changes[STORAGE_STATE_KEY].newValue;
      if (activeSiteId) updateBadge(activeSiteId);
    }
  });

  chrome.storage.local.get([STORAGE_CONFIG_KEY, STORAGE_STATE_KEY], (data) => {
    config = mergeConfig(data[STORAGE_CONFIG_KEY]);
    if (data[STORAGE_STATE_KEY] && typeof data[STORAGE_STATE_KEY] === 'object') {
      stateCache = data[STORAGE_STATE_KEY];
    }
    injectStyles();
    hookHistory();
    startWatcher(detectActiveSiteId());
  });
})();
