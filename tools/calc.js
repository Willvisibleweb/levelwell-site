(function () {
  // Levelwell calculators. Everything runs in the browser; nothing is sent or stored.
  function $(id) { return document.getElementById(id); }
  function num(id) { var el = $(id); if (!el) return NaN; var v = parseFloat(String(el.value).replace(',', '.')); return isNaN(v) ? NaN : v; }
  function round(n, to) { return Math.round(n / to) * to; }
  function fmt(n) { return Math.round(n).toLocaleString('en-GB'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function setupUnits(form, p) {
    var radios = form.querySelectorAll('input[name="' + p + '-u"]');
    function apply() {
      var imp = form.querySelector('input[name="' + p + '-u"]:checked').value === 'i';
      var ms = form.querySelectorAll('.field.m'), is = form.querySelectorAll('.field.i');
      for (var i = 0; i < ms.length; i++) ms[i].hidden = imp;
      for (var j = 0; j < is.length; j++) is[j].hidden = !imp;
    }
    for (var k = 0; k < radios.length; k++) radios[k].addEventListener('change', apply);
    apply();
    return function () { return form.querySelector('input[name="' + p + '-u"]:checked').value === 'i'; };
  }
  function weightKg(imperial, kgId, stId, lbId) {
    if (!imperial) return num(kgId);
    var st = num(stId), lb = num(lbId);
    if (isNaN(st) && isNaN(lb)) return NaN;
    return ((isNaN(st) ? 0 : st) * 14 + (isNaN(lb) ? 0 : lb)) * 0.45359237;
  }
  function stLb(kg) { var lb = Math.round(kg / 0.45359237); return Math.floor(lb / 14) + ' st ' + (lb % 14) + ' lb'; }
  function show(out, html) { out.innerHTML = html; out.hidden = false; out.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }

  // Protein calculator
  var pc = $('pc');
  if (pc) {
    var pcImp = setupUnits(pc, 'pc');
    pc.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = $('pc-err'), out = $('pc-out');
      var kg = weightKg(pcImp(), 'pc-kg', 'pc-st', 'pc-lb');
      if (isNaN(kg) || kg < 30 || kg > 300) { err.textContent = 'Enter a weight between 30 and 300 kg (about 4 st 10 lb to 47 st).'; out.hidden = true; return; }
      err.textContent = '';
      var strength = pc.querySelector('input[name="pc-s"]:checked').value === '1';
      var target = round(kg * 1.2, 5);
      var lo = round(kg * (strength ? 1.2 : 1.0), 5), hi = round(kg * (strength ? 1.6 : 1.2), 5);
      var meal = round(target / 3, 5);
      var html = '<p class="big">About <b>' + target + ' g</b> of protein a day</p>' +
        '<p>That is roughly <b>' + meal + ' g at each of three meals</b>.</p>' +
        '<p>A common range for you: <b>' + lo + ' to ' + hi + ' g</b> a day' + (strength ? ', because you do strength training.' : '. Starting strength training would raise the top of your range.') + '</p>' +
        '<p class="small">For ' + esc(fmt(kg)) + ' kg (' + stLb(kg) + '). The UK minimum for adults (the Reference Nutrient Intake) would be about ' + round(kg * 0.75, 5) + ' g.</p>';
      if (kg > 110) html += '<p class="small">At higher weights, dietitians often base protein on a lower adjusted weight, so your real target may be lower than this. Ask yours if you can.</p>';
      html += '<p><a class="navbtn" href="/app/">Track it free in Levelwell</a></p>';
      show(out, html);
    });
  }

  // Maintenance calorie calculator
  var mc = $('mc');
  if (mc) {
    var mcImp = setupUnits(mc, 'mc');
    mc.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = $('mc-err'), out = $('mc-out'), imp = mcImp();
      var age = num('mc-age');
      var cm = imp ? ((isNaN(num('mc-ft')) ? NaN : num('mc-ft') * 12 + (isNaN(num('mc-in')) ? 0 : num('mc-in'))) * 2.54) : num('mc-cm');
      var kg = weightKg(imp, 'mc-kg', 'mc-st', 'mc-lb');
      var kg0 = weightKg(imp, 'mc-kg0', 'mc-st0', 'mc-lb0');
      var msg = '';
      if (isNaN(age) || age < 18 || age > 100) msg = 'This calculator is for adults: enter an age between 18 and 100.';
      else if (isNaN(cm) || cm < 120 || cm > 230) msg = 'Enter a height between 120 and 230 cm (about 3 ft 11 in to 7 ft 6 in).';
      else if (isNaN(kg) || kg < 30 || kg > 300) msg = 'Enter a weight between 30 and 300 kg (about 4 st 10 lb to 47 st).';
      if (msg) { err.textContent = msg; out.hidden = true; return; }
      err.textContent = '';
      var male = mc.querySelector('input[name="mc-sex"]:checked').value === 'm';
      var act = parseFloat($('mc-act').value);
      function tdee(w) { return (10 * w + 6.25 * cm - 5 * age + (male ? 5 : -161)) * act; }
      var now = tdee(kg);
      var html = '<p class="big">About <b>' + fmt(round(now, 10)) + ' kcal</b> a day to stay at your current weight</p>' +
        '<p>Most people’s real figure falls between <b>' + fmt(round(now * 0.9, 50)) + ' and ' + fmt(round(now * 1.1, 50)) + ' kcal</b>.</p>';
      if (!isNaN(kg0) && kg0 > kg + 1 && kg0 <= 350) {
        var before = tdee(kg0), gap = before - now;
        html += '<p>At your old weight, your estimate would have been about <b>' + fmt(round(before, 10)) + ' kcal</b>. ' +
          'So your body now needs roughly <b>' + fmt(round(gap, 10)) + ' fewer calories a day</b> to stay where it is. ' +
          'That gap is why going back to old portion sizes tends to bring weight back.</p>';
      }
      html += '<p class="small">Some research suggests the body can use a little less energy than formulas predict after weight loss. If your weekly trend creeps up, trim slightly or move a little more.</p>' +
        '<p><a class="navbtn" href="/app/">Set a weight guardrail in Levelwell</a></p>';
      show(out, html);
    });
  }
})();
