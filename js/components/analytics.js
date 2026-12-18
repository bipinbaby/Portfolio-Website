// ============================================================
//  GOOGLE ANALYTICS 4 + COOKIE BANNER
//
//  GA sets cookies, so UK law (PECR / ICO) says ask first.
//  Nothing from Google loads until the visitor clicks "Accept".
//  The choice is saved in localStorage ("ga-consent") so the
//  banner only shows once. "Cookie settings" in the footer
//  re-opens it.
//
//  Set the ID in js/config.js → ANALYTICS.gaId
//  Time on site: GA4 → Reports → Engagement → Pages and screens
//  ("Average engagement time").
// ============================================================

import { ANALYTICS } from '../config.js';

const KEY = 'ga-consent';      // 'granted' | 'denied'
let loaded = false;

function shouldTrack() {
  if (!ANALYTICS.gaId) return false;
  // ?ga in the URL lets you test on localhost / Vercel previews
  if (new URLSearchParams(location.search).has('ga')) return true;
  return ANALYTICS.hosts.includes(location.hostname);
}

function loadGA() {
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ANALYTICS.gaId, { anonymize_ip: true });

  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ANALYTICS.gaId)}`;
  document.head.appendChild(s);
}

function clearGACookies() {
  // Remove _ga / _ga_XXXX cookies when someone switches to Decline
  const domains = ['', location.hostname, '.' + location.hostname.replace(/^www\./, '')];
  document.cookie.split(';').forEach(c => {
    const name = c.split('=')[0].trim();
    if (!name.startsWith('_ga')) return;
    domains.forEach(d => {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? '; domain=' + d : ''}`;
    });
  });
}

function save(choice) {
  try { localStorage.setItem(KEY, choice); } catch { /* private mode */ }
}
function saved() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

function showBanner() {
  if (document.querySelector('.consent')) return;

  const el = document.createElement('div');
  el.className = 'consent';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-label', 'Cookie choice');
  el.innerHTML = `
    <p class="consent__text">
      Can I use Google Analytics cookies to see how people use this site?
      No ads, no selling data — just visit stats.
    </p>
    <div class="consent__actions">
      <button type="button" class="consent__btn consent__btn--yes" data-choice="granted">Accept</button>
      <button type="button" class="consent__btn consent__btn--no"  data-choice="denied">Decline</button>
    </div>
  `;

  el.addEventListener('click', e => {
    const btn = e.target.closest('[data-choice]');
    if (!btn) return;
    const choice = btn.dataset.choice;
    const was = saved();
    save(choice);
    if (choice === 'granted') {
      loadGA();
    } else {
      clearGACookies();
      // GA's script is already running if they accepted earlier — a reload stops it
      if (was === 'granted' && loaded) location.reload();
    }
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 400);
  });

  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
}

export function initAnalytics() {
  if (!shouldTrack()) return;

  const choice = saved();
  if (choice === 'granted') loadGA();
  else if (choice !== 'denied') showBanner();

  // Footer link (added by initFooter) re-opens the banner
  document.addEventListener('click', e => {
    if (e.target.closest('[data-cookie-settings]')) {
      e.preventDefault();
      showBanner();
    }
  });
  document.documentElement.classList.add('has-analytics');
}
