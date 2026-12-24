(function () {
  'use strict';

  const API_BASE = 'https://aitokenmet-api.tokenhero-api.workers.dev';
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];

  function captureUtm() {
    let stored = {};
    try {
      const raw = sessionStorage.getItem('aitokenmet_utm');
      if (raw) stored = JSON.parse(raw) || {};
    } catch (_) {}
    try {
      const params = new URLSearchParams(window.location.search);
      UTM_KEYS.forEach(k => {
        const v = params.get(k);
        if (v && v.trim()) stored[k] = v.trim().slice(0, 120);
      });
      sessionStorage.setItem('aitokenmet_utm', JSON.stringify(stored));
    } catch (_) {}
    return stored;
  }

  function trackEvent(eventName, planId, metadata) {
    const utm = captureUtm();
    const body = JSON.stringify({
      eventName,
      planId: planId ? String(planId).slice(0, 80) : '',
      pagePath: window.location.pathname || '/',
      utm_source: utm.utm_source || '',
      utm_medium: utm.utm_medium || '',
      utm_campaign: utm.utm_campaign || '',
      utm_content: utm.utm_content || '',
      metadata: metadata || {}
    });
    const url = API_BASE + '/api/event';
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: 'application/json' });
        if (navigator.sendBeacon(url, blob)) return;
      }
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  function propagateUtmAndLang(lang) {
    const utm = captureUtm();
    document.querySelectorAll('a[href^="./"]').forEach(a => {
      try {
        const rawHref = a.getAttribute('href');
        const u = new URL(rawHref, window.location.href);
        if (lang && lang !== 'zh-HK') u.searchParams.set('lang', lang);
        else u.searchParams.delete('lang');
        UTM_KEYS.forEach(k => {
          if (utm[k]) u.searchParams.set(k, utm[k]);
        });
        a.setAttribute('href', '.' + u.pathname.replace(/^.*\/([^/]+)$/, '/$1') + u.search + u.hash);
      } catch (_) {}
    });
  }

  function applySubpageLang(lang) {
    const I18N = window.AITOKENMET_I18N;
    if (!I18N) return;
    const norm = I18N.normalizeLang(lang);
    try { localStorage.setItem('aitokenmet_lang', norm); } catch (_) {}
    const t = I18N.getUI(norm);
    document.documentElement.lang = t.htmlLang;

    const brandSub = document.querySelector('.brand-sub');
    if (brandSub) brandSub.textContent = t.brandSub;
    const backBtn = document.querySelector('.topbar-inner a.btn');
    if (backBtn) backBtn.textContent = t.backHome;

    document.querySelectorAll('[data-zh-hk]').forEach(el => {
      if (!el.dataset.zhHk) el.dataset.zhHk = el.textContent;
      if (norm === 'en' && el.dataset.en) el.textContent = el.dataset.en;
      else if (norm === 'zh-CN') el.textContent = I18N.toZhCN(el.dataset.zhHk);
      else el.textContent = el.dataset.zhHk;
    });

    if (norm === 'zh-CN' && document.body.dataset.autoCn !== 'done') {
      const main = document.querySelector('main');
      if (main) {
        const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          if (node.parentElement && ['SCRIPT', 'STYLE', 'CODE'].includes(node.parentElement.tagName)) continue;
          if (!node._origText) node._origText = node.nodeValue;
          node.nodeValue = I18N.toZhCN(node._origText);
        }
      }
      document.title = I18N.toZhCN(document.body.dataset.titleZh || document.title);
      document.body.dataset.autoCn = 'done';
    } else if (norm === 'zh-HK') {
      const main = document.querySelector('main');
      if (main) {
        const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          if (node._origText) node.nodeValue = node._origText;
        }
      }
      if (document.body.dataset.titleZh) document.title = document.body.dataset.titleZh;
      document.body.dataset.autoCn = '';
    } else if (norm === 'en' && document.body.dataset.titleEn) {
      document.title = document.body.dataset.titleEn;
    }

    ['zh-HK', 'zh-CN', 'en'].forEach(l => {
      const b = document.getElementById('lang-' + l.toLowerCase());
      if (b) b.classList.toggle('active', l === norm);
    });
    propagateUtmAndLang(norm);
  }

  function initSubpage() {
    document.body.dataset.titleZh = document.title;
    const params = new URLSearchParams(window.location.search);
    let stored = 'zh-HK';
    try { stored = localStorage.getItem('aitokenmet_lang') || 'zh-HK'; } catch (_) {}
    const initial = (window.AITOKENMET_I18N ? window.AITOKENMET_I18N.normalizeLang(params.get('lang') || stored) : 'zh-HK');

    ['zh-HK', 'zh-CN', 'en'].forEach(l => {
      const btn = document.getElementById('lang-' + l.toLowerCase());
      if (btn) {
        btn.addEventListener('click', () => {
          const u = new URL(window.location.href);
          if (l === 'zh-HK') u.searchParams.delete('lang');
          else u.searchParams.set('lang', l);
          window.history.replaceState(null, '', u.pathname + u.search + u.hash);
          applySubpageLang(l);
        });
      }
    });

    document.querySelectorAll('a[data-track-event]').forEach(a => {
      a.addEventListener('click', () => {
        trackEvent(a.dataset.trackEvent, a.dataset.trackPlan || '', { label: a.textContent.trim().slice(0, 60) });
      });
    });

    applySubpageLang(initial);

    if (navigator.doNotTrack !== '1') {
      let referrerHost = '';
      try { if (document.referrer) referrerHost = new URL(document.referrer).hostname; } catch (_) {}
      trackEvent('page_view', '', { referrerHost, lang: initial });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSubpage);
  } else {
    initSubpage();
  }
})();
