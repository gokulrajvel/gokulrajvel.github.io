(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  function press(buttons, active) {
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === active)); });
  }

  // Reveal content as it is reached; items arriving together are staggered.
  var reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
        e.target.style.setProperty('--d', Math.min(i, 4) * 0.09 + 's');
        e.target.classList.add('in');
        seen.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { seen.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  // Scroll: progress bar, header, current section, timeline line.
  var bar = $('#progress'), header = $('#navbar'), mark = $('#navMark'), timeline = $('#timeline');
  var links = $$('#nav a');
  var targets = links.map(function (a) { return $(a.getAttribute('href')); });
  var current = -2, queued = false;

  function moveMark() {
    var a = links[current];
    mark.style.opacity = a ? 1 : 0;
    if (a) mark.style.transform = 'translateX(' + a.offsetLeft + 'px) scaleX(' + a.offsetWidth + ')';
  }
  function onScroll() {
    queued = false;
    var y = scrollY, vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    header.classList.toggle('scrolled', y > 30);

    var now = -1;
    targets.forEach(function (t, i) { if (t.getBoundingClientRect().top < vh * 0.4) now = i; });
    if (y >= max - 4) now = links.length - 1;
    if (now !== current) {
      current = now;
      links.forEach(function (a, i) {
        if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      moveMark();
    }
    var r = timeline.getBoundingClientRect();
    timeline.style.setProperty('--drawn', Math.max(0, Math.min(1, (vh * 0.7 - r.top) / r.height)).toFixed(3));
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () { moveMark(); queue(); });
  if (document.fonts) document.fonts.ready.then(moveMark);
  onScroll();

  // Mobile menu
  var nav = $('#nav'), toggle = $('#navToggle');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  links.forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });

  // GMart request trace. Outcomes mirror SecurityConfig and TransactionService in the GMart repo.
  var trace = $('#trace'), path = $('.trace-path', trace), text = $('#traceText');
  var stops = $$('[data-stop]', trace), picks = $$('[data-run]', trace), timers = [];
  var RUNS = {
    ok: { end: 4, pass: true, text: 'Accepted. Stock drops from 20 to 15 and the movement is saved.' },
    stock: { end: 2, pass: false, text: 'Refused by the service: “Insufficient stock for OUTWARD transaction”.' },
    token: { end: 0, pass: false, text: '401 Unauthorized. The request never reaches the controller.' }
  };
  function run(name) {
    var r = RUNS[name], step = calm.matches ? 0 : 620;
    timers.forEach(clearTimeout); timers = [];
    press(picks, $('[data-run=' + name + ']', trace));
    stops.forEach(function (s) { s.className = ''; });
    path.style.setProperty('--at', 0);
    trace.dataset.state = 'running';
    text.textContent = 'On its way…';
    for (var i = 0; i <= r.end; i++) (function (i) {
      timers.push(setTimeout(function () {
        path.style.setProperty('--at', i);
        if (i < r.end || r.pass) stops[i].className = 'passed';
      }, 250 + i * step));
    })(i);
    timers.push(setTimeout(function () {
      if (!r.pass) stops[r.end].className = 'blocked';
      trace.dataset.state = r.pass ? 'ok' : 'stop';
      text.textContent = r.text;
    }, 250 + r.end * step + (calm.matches ? 0 : 520)));
  }
  picks.forEach(function (b) { b.addEventListener('click', function () { run(b.dataset.run); }); });
  if ('IntersectionObserver' in window) {
    var first = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      first.disconnect();
      if (!trace.dataset.state) run('ok');
    }, { threshold: 0.6 });
    first.observe(path);
  }

  // Project filters
  var filters = $$('[data-filter]'), projects = $$('.project');
  filters.forEach(function (b) {
    b.addEventListener('click', function () {
      function apply() {
        projects.forEach(function (p) {
          p.hidden = b.dataset.filter !== 'all' && p.dataset.cat !== b.dataset.filter;
          p.classList.add('in');
        });
      }
      press(filters, b);
      if (document.startViewTransition && !calm.matches) document.startViewTransition(apply); else apply();
    });
  });

  // Dialogs
  $$('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () { document.getElementById(b.dataset.open).showModal(); });
  });
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      var r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
    });
  });

  // Copy buttons. The toast moves into an open dialog so it is not hidden behind it.
  var toast = $('#toast'), toastTimer;
  function say(msg) {
    ($('dialog[open]') || document.body).appendChild(toast);
    toast.textContent = msg;
    void toast.offsetWidth;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2400);
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var fail = function () { say('Couldn’t copy. Select the text and copy it instead.'); };
      if (!navigator.clipboard) return fail();
      navigator.clipboard.writeText(b.dataset.copy).then(function () { say(b.dataset.copied); }, fail);
    });
  });

  // Email starter
  $('#inquiry').addEventListener('submit', function (e) {
    e.preventDefault();
    var company = $('#inqCompany').value.trim(), note = $('#inqNote').value.trim();
    var at = company ? ' at ' + company : '';
    var m = {
      interview: ['Interview invitation' + at, 'We would like to invite you to an interview' + at + '.'],
      java_role: ['Java backend role' + at, 'We have an open Java backend role' + at + '.'],
      fullstack_role: ['Full stack role' + at, 'We have an open full stack role' + at + '.'],
      android_role: ['Android role' + at, 'We have an open Android role' + at + '.'],
      freelance: ['Freelance project' + (company ? ' for ' + company : ''), 'I would like to discuss a freelance project.']
    }[$('#inqTopic').value];
    var body = 'Hi Gokulraj,\n\n' + m[1] + '\n\n' + (note ? note + '\n\n' : '') + 'Best regards,\n';
    location.href = 'mailto:vgokulraj360@gmail.com?subject=' + encodeURIComponent(m[0]) + '&body=' + encodeURIComponent(body);
  });
})();
