(function () {
  // Assemble the contact email at runtime so it isn't sitting in the page text for scrapers.
  var ems = document.querySelectorAll('.em');
  for (var i = 0; i < ems.length; i++) {
    var r = function (s) { return s.split('').reverse().join(''); };
    var a = r(ems[i].getAttribute('data-u')) + '@' + r(ems[i].getAttribute('data-d'));
    if (ems[i].tagName === 'A') ems[i].setAttribute('href', 'mailto:' + a);
    else ems[i].textContent = a;
  }
  var f = document.getElementById('wl');
  if (!f) return;
  var em = document.getElementById('em'), hp = document.getElementById('hp'), go = document.getElementById('go'), msg = document.getElementById('msg');
  var share = document.getElementById('share'), pos = document.getElementById('pos'), sl = document.getElementById('sl'), cp = document.getElementById('cp');
  function say(t, c) { msg.textContent = t; msg.className = 'note ' + (c || ''); }
  // Where this visitor came from (?from=tiktok) and who invited them (?ref=code). Both are optional and
  // cleaned here; the server checks them again.
  var q = new URLSearchParams(window.location.search);
  var src = (q.get('from') || document.body.getAttribute('data-source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || null;
  var ref = (q.get('ref') || '').toLowerCase().replace(/[^a-f0-9]/g, '');
  if (ref.length !== 8) ref = null;
  // After joining: their place in the queue and a personal link. Only shown when the server sends a code.
  function showShare(d) {
    if (!d || !d.code || !share) return;
    var link = window.location.origin + '/?ref=' + d.code + '&from=friend';
    pos.textContent = (d.position && d.total ? 'You’re number ' + d.position + ' of ' + d.total + '. ' : '') + 'Invite friends and move up 5 places for each one who joins.';
    sl.value = link;
    share.hidden = false;
  }
  if (cp) cp.addEventListener('click', function () {
    var done = function () { cp.textContent = 'Copied ✓'; setTimeout(function () { cp.textContent = 'Copy link'; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(sl.value).then(done, function () { sl.select(); });
    else { sl.select(); try { document.execCommand('copy'); done(); } catch (e) {} }
  });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = em.value.trim().toLowerCase();
    if (v.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { say('Please enter a valid email address.', 'err'); return; }
    go.disabled = true; say('Adding you…');
    fetch('https://hlfuvnuicaoxpupukkrh.supabase.co/functions/v1/join-waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhsZnV2bnVpY2FveHB1cHVra3JoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ1NzM1ODUsImV4cCI6MjExMDE0OTU4NX0.PwUUyZPlAK2e0sAFz60TBy79t2a76aF2f9rj4HXq0Ws', 'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhsZnV2bnVpY2FveHB1cHVra3JoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ1NzM1ODUsImV4cCI6MjExMDE0OTU4NX0.PwUUyZPlAK2e0sAFz60TBy79t2a76aF2f9rj4HXq0Ws' },
      body: JSON.stringify({ email: v, website: hp.value, source: src, ref: ref })
    }).then(function (r) {
      if (r.ok) {
        if (window.lwTrack) window.lwTrack('waitlist_signup', { source: document.body.getAttribute('data-source') || 'site' });
        var dl = document.getElementById('dl');
        if (dl && document.body.getAttribute('data-download')) { say('Done! Your plan is ready below. You’re on the waitlist too.', 'ok'); dl.hidden = false; f.hidden = true; }
        else say('You’re on the list. We’ll email you when Levelwell launches.', 'ok');
        f.reset(); return r.json().then(showShare, function () {});
      }
      else if (r.status === 429) say('Too many attempts. Please try again in an hour.', 'err');
      else if (r.status === 400) say('Please enter a valid email address.', 'err');
      else say('Something went wrong. Please try again later.', 'err');
    }).catch(function () { say('Something went wrong. Please try again later.', 'err'); }).then(function () { go.disabled = false; });
  });
})();
