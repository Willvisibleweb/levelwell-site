/* Levelwell cookie banner + Google tag (site and web app, levelwell.co.uk).
 *
 * Nothing from Google loads until the visitor presses "Accept". "Reject" is just as easy, and the choice
 * can be changed any time from a "Cookie settings" link (any element with data-cookie-settings).
 *
 * Fill in CONFIG once Google Ads (and optionally Google Analytics) are set up:
 *   ads:    Google Ads tag ID, e.g. 'AW-123456789'  (Google Ads → Goals → Conversions → tag setup)
 *   ga4:    Google Analytics 4 measurement ID, e.g. 'G-ABC123' (optional)
 *   labels: each conversion action's label from Google Ads (the part after the slash in send_to)
 * With both IDs empty the banner still asks, but nothing is loaded or sent.
 *
 * Conversions: window.lwTrack('waitlist_signup' | 'sign_up' | 'start_trial' | 'purchase', params)
 */
(function () {
  var CONFIG = {
    ads: '',
    ga4: '',
    labels: { waitlist_signup: '', sign_up: '', start_trial: '', purchase: '' },
  };
  var KEY = 'lw-consent-v1';
  var queue = [];
  var loaded = false;

  function choice() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function remember(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function loadGoogle() {
    var id = CONFIG.ads || CONFIG.ga4;
    if (loaded || !id) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
    window.gtag('js', new Date());
    if (CONFIG.ads) window.gtag('config', CONFIG.ads);
    if (CONFIG.ga4) window.gtag('config', CONFIG.ga4);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
    queue.splice(0).forEach(function (q) { send(q[0], q[1]); });
  }

  function send(event, params) {
    if (!window.gtag) return;
    var p = params || {};
    var label = CONFIG.labels[event];
    if (CONFIG.ads && label) {
      var conv = { send_to: CONFIG.ads + '/' + label };
      for (var k in p) conv[k] = p[k];
      window.gtag('event', 'conversion', conv);
    }
    if (CONFIG.ga4) window.gtag('event', event, p);
  }

  /** Remove Google's cookies after someone changes their mind. */
  function clearGoogleCookies() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (/^(_ga|_gid|_gat|_gcl_)/.test(name)) {
        ['', '; domain=.levelwell.co.uk', '; domain=levelwell.co.uk'].forEach(function (d) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      }
    });
  }

  window.lwTrack = function (event, params) {
    if (choice() !== 'yes') return;
    if (loaded) send(event, params); else queue.push([event, params]);
  };

  var bar = null;
  function hide() { if (bar) { bar.remove(); bar = null; } }
  function decide(v) {
    var before = choice();
    remember(v);
    hide();
    if (v === 'yes') loadGoogle();
    else if (before === 'yes') { clearGoogleCookies(); location.reload(); }
  }

  function show() {
    if (bar) return;
    bar = document.createElement('div');
    bar.className = 'lwc';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Cookie choices');
    var p = document.createElement('p');
    p.appendChild(document.createTextNode('We’d like to use cookies to see which of our ads bring people to Levelwell. Nothing is set unless you accept. '));
    var a = document.createElement('a');
    a.href = '/privacy.html#cookies';
    a.textContent = 'Privacy';
    p.appendChild(a);
    var row = document.createElement('div');
    row.className = 'lwc-row';
    [['Reject', 'no'], ['Accept', 'yes']].forEach(function (b) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b[0];
      btn.className = 'lwc-' + b[1];
      btn.addEventListener('click', function () { decide(b[1]); });
      row.appendChild(btn);
    });
    bar.appendChild(p);
    bar.appendChild(row);
    document.body.appendChild(bar);
  }

  window.lwConsent = { open: show, choice: choice };

  function start() {
    var c = choice();
    if (c === 'yes') loadGoogle();
    else if (c !== 'no') show();
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest && e.target.closest('[data-cookie-settings]');
      if (t) { e.preventDefault(); show(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
