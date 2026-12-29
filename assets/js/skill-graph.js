// 3D map of projects and skills. Three.js loads only when the section is close.
(function () {
'use strict';
var frameEl = document.getElementById('graphFrame');
var hud = document.getElementById('hudtxt');
var toggle = document.getElementById('toggleRotateBtn');
var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function unavailable() {
  hud.textContent = 'The 3D map couldn’t load. The skill list has everything it shows.';
  toggle.hidden = true;
}
function load() {
  var s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  s.onerror = unavailable;
  s.onload = function () {
    var fonts = document.fonts ? document.fonts.load("600 56px 'Anek Latin'") : Promise.resolve();
    fonts.catch(function () {}).then(function () {
      try { start(); } catch (e) { console.error(e); unavailable(); }
    });
  };
  document.head.appendChild(s);
}
if ('IntersectionObserver' in window) {
  var near = new IntersectionObserver(function (e) {
    if (e[0].isIntersecting) { near.disconnect(); load(); }
  }, { rootMargin: '600px' });
  near.observe(frameEl);
} else load();

function start() {
var cv = document.getElementById('gl');
var renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
var scene = new THREE.Scene();
var cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
scene.add(new THREE.AmbientLight(0xffffff, 0.8));
var pl = new THREE.PointLight(0xffffff, 1.4, 50);
pl.position.set(0, 8, 8);
scene.add(pl);

var g = new THREE.Group();
scene.add(g);

var COL = {
  Backend: 0xffb13d, Frontend: 0xb9a2ff, Android: 0xf893b8, Data: 0x55d6ca,
  DevOps: 0x74b6ff, Security: 0xff8a8a, Testing: 0x8fe28f, Core: 0xe8e16d
};

var GR = [
  ['Backend', ['Java', 'Spring Boot', 'JPA', 'Spring Security', 'Hibernate', 'JDBC', 'Maven', 'REST APIs']],
  ['Frontend', ['JavaScript', 'HTML5', 'CSS3', 'Fetch API']],
  ['Android', ['Kotlin', 'Android SDK', 'Compose', 'Gemini API', 'Room']],
  ['Data', ['MySQL', 'Redis', 'SQL']],
  ['DevOps', ['Docker', 'Podman', 'Ansible', 'Linux', 'Bash', 'Python', 'Git']],
  ['Security', ['JWT', 'RBAC', 'BCrypt']],
  ['Testing', ['JUnit 5', 'Mockito']],
  ['Core', ['DSA', 'OOP', 'MVC and MVP']]
];

var REPOS = [
  ['GMart', ['Java', 'Spring Boot', 'JPA', 'Hibernate', 'Spring Security', 'REST APIs', 'MySQL', 'SQL', 'JavaScript', 'HTML5', 'CSS3', 'Fetch API', 'RBAC', 'JWT', 'BCrypt', 'Maven', 'Docker', 'JUnit 5', 'Mockito']],
  ['Redis cluster', ['Redis', 'Docker', 'Podman', 'Ansible', 'Python', 'Bash', 'Linux']],
  ['Saravana site', ['HTML5', 'CSS3', 'JavaScript']],
  ['Yosan', ['Kotlin', 'Android SDK', 'Compose', 'Room', 'Docker', 'Git']],
  ['Finance OS', ['Kotlin', 'Android SDK', 'Gemini API', 'Room']],
  ['GMart mobile', ['Kotlin', 'Android SDK', 'Gemini API', 'Room']],
  ['SIET placement', ['Java', 'MySQL', 'SQL', 'JDBC', 'MVC and MVP']],
  ['Bank ATM', ['HTML5', 'CSS3', 'JavaScript', 'OOP']],
  ['Camera rental', ['Java', 'MVC and MVP', 'OOP']],
  ['Vehicles', ['Java', 'MySQL', 'SQL', 'JDBC']],
  ['LeetCode', ['Java', 'DSA']]
];

function makeLabel(text, scale, color) {
  var c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  var ctx = c.getContext('2d');
  ctx.font = "600 56px 'Anek Latin', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 64);

  var tex = new THREE.CanvasTexture(c);
  var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  var sp = new THREE.Sprite(mat);
  sp.scale.set(scale * 4, scale, 1);
  return sp;
}

var items = {};
var skillPos = {};
var skillGroup = {};

// Center Hub
var hub = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.75, 2),
  new THREE.MeshStandardMaterial({ color: 0xffb13d, emissive: 0xffb13d, emissiveIntensity: 0.3, flatShading: true })
);
g.add(hub);
var hubLbl = makeLabel('Projects', 0.6, '#ece9ff');
hubLbl.position.set(0, 1.25, 0);
g.add(hubLbl);

// Arrange skills
GR.forEach(function(gr, gi) {
  var n = gr[1].length;
  gr[1].forEach(function(name, j) {
    var a = gi / 8 * Math.PI * 2 + (j - (n - 1) / 2) * 0.22;
    var r = 5.8 + (j % 2) * 1.1;
    var y = Math.sin(gi * 1.7 + j) * 2 + (j % 2 ? 0.9 : -0.9);
    var p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);

    var m = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 16),
      new THREE.MeshBasicMaterial({ color: COL[gr[0]], transparent: true, opacity: 0.95 })
    );
    m.position.copy(p);
    g.add(m);

    var l = makeLabel(name, 0.46, '#ece9ff');
    l.position.copy(p).add(new THREE.Vector3(0, 0.45, 0));
    g.add(l);

    items[name] = { m: m, l: l, kind: 'skill' };
    skillPos[name] = p;
    skillGroup[name] = gr[0];
  });
});

// Arrange repos & edges
var hubLines = [];
var repoLines = {};

REPOS.forEach(function(rp, i) {
  var a = i / REPOS.length * Math.PI * 2 + 0.4;
  var p = new THREE.Vector3(Math.cos(a) * 3.4, (i % 2 ? 1 : -1) * 1.2, Math.sin(a) * 3.4);

  var m = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x8d92d6, emissiveIntensity: 0.7, flatShading: true, transparent: true })
  );
  m.position.copy(p);
  g.add(m);

  var l = makeLabel(rp[0], 0.52, '#ece9ff');
  l.position.copy(p).add(new THREE.Vector3(0, 0.65, 0));
  g.add(l);

  items[rp[0]] = { m: m, l: l, kind: 'repo' };
  hubLines.push(new THREE.Vector3(), p);

  var pts = [];
  rp[1].forEach(function(s) {
    if (skillPos[s]) pts.push(p, skillPos[s]);
  });

  var ln = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x8d92d6, transparent: true, opacity: 0.28 })
  );
  g.add(ln);
  repoLines[rp[0]] = ln;
});

g.add(new THREE.LineSegments(
  new THREE.BufferGeometry().setFromPoints(hubLines),
  new THREE.LineBasicMaterial({ color: 0xffb13d, transparent: true, opacity: 0.35 })
));

// Pulses
var E = [];
REPOS.forEach(function(r) {
  r[1].forEach(function(sn) {
    if (items[r[0]] && skillPos[sn]) {
      E.push({ r: r[0], a: items[r[0]].m.position, b: skillPos[sn], o: Math.random(), sp: 0.12 + Math.random() * 0.15 });
    }
  });
});

var pp = new Float32Array(E.length * 3);
var pcol = new Float32Array(E.length * 3);
var tc = new THREE.Color();
E.forEach(function(e, q) {
  var groupName = skillGroup[REPOS.filter(function(r) { return r[0] === e.r; })[0][1].filter(function(sn) { return skillPos[sn] === e.b; })[0]];
  tc.setHex(COL[groupName] || 0xffb13d);
  pcol[q * 3] = tc.r;
  pcol[q * 3 + 1] = tc.g;
  pcol[q * 3 + 2] = tc.b;
});

var pgm = new THREE.BufferGeometry();
pgm.setAttribute('position', new THREE.BufferAttribute(pp, 3));
pgm.setAttribute('color', new THREE.BufferAttribute(pcol, 3));
var dots = new THREE.Points(pgm, new THREE.PointsMaterial({ size: 0.18, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
dots.frustumCulled = false;
g.add(dots);

// Highlighting: hover or tap a project, or pick a skill group beside the map.
var act = null, picked = null;
var skillCount = GR.reduce(function (n, x) { return n + x[1].length; }, 0);
var intro = REPOS.length + ' projects and ' + skillCount + ' skills. ' +
  (matchMedia('(hover: none)').matches ? 'Tap a skill group or a project' : 'Pick a skill group, or point at a project,') + ' to see what connects.';

function highlight(names, text) {
  act = names ? {} : null;
  (names || []).forEach(function (n) { act[n] = 1; });
  hud.textContent = text || intro;
}
function showRepo(name) {
  var r = REPOS.filter(function (x) { return x[0] === name; })[0];
  highlight([name].concat(r[1]), name + ' uses ' + r[1].join(', ') + '.');
}
function showGroup(key) {
  if (!key) return highlight(null);
  var sk = GR.filter(function (x) { return x[0] === key; })[0][1];
  var rs = REPOS.filter(function (r) { return r[1].some(function (s) { return sk.indexOf(s) > -1; }); }).map(function (r) { return r[0]; });
  highlight(rs.concat(sk), 'Used in ' + rs.join(', ') + '.');
}
var groups = Array.prototype.slice.call(document.querySelectorAll('.skill'));
groups.forEach(function (b) {
  var key = b.dataset.group;
  b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') showGroup(key); });
  b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') showGroup(picked); });
  b.addEventListener('click', function () {
    picked = picked === key ? null : key;
    groups.forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.group === picked)); });
    showGroup(picked);
  });
});

// Drag to turn, point to inspect
var ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), last = null, hovered = null;
var repoMeshes = REPOS.map(function (r) { var o = items[r[0]].l; o.userData.name = r[0]; return o; })
  .concat(REPOS.map(function (r) { var o = items[r[0]].m; o.userData.name = r[0]; return o; }));
var targetY = 0.3, targetX = 0, rotating = !calm;
g.rotation.y = targetY;
function inspect(e) {
  var b = cv.getBoundingClientRect();
  mouse.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
  ray.setFromCamera(mouse, cam);
  var hit = ray.intersectObjects(repoMeshes)[0], name = hit ? hit.object.userData.name : null;
  if (name === hovered) return;
  hovered = name;
  if (name) showRepo(name); else showGroup(picked);
}
cv.addEventListener('pointerdown', function (e) {
  last = { x: e.clientX, y: e.clientY };
  cv.setPointerCapture(e.pointerId);
  inspect(e);
});
cv.addEventListener('pointermove', function (e) {
  if (!last) return inspect(e);
  targetY += (e.clientX - last.x) * 0.008;
  if (e.pointerType === 'mouse') targetX = Math.max(-1, Math.min(1, targetX + (e.clientY - last.y) * 0.008));
  last = { x: e.clientX, y: e.clientY };
});
['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function () { last = null; }); });
cv.addEventListener('pointerleave', function () { if (hovered) { hovered = null; showGroup(picked); } });

function label() { toggle.textContent = rotating ? 'Pause rotation' : 'Start rotation'; }
toggle.addEventListener('click', function () { rotating = !rotating; label(); });
label();

// On phones, skill names appear only once something is picked; all 35 at once overlap.
var small = false;
function resize() {
  var w = frameEl.clientWidth, h = frameEl.clientHeight;
  renderer.setSize(w, h, false);
  cam.aspect = w / h;
  small = w < 500;
  // Step back on narrow frames so the outer ring still fits
  var d = Math.min(20, Math.max(14.5, 18 / cam.aspect));
  // and enlarge the labels to stay readable from there
  var grow = d / 14.5 * (small ? 1.5 : 1.1);
  for (var n in items) {
    var size = (items[n].kind === 'repo' ? 0.52 : 0.46) * grow;
    items[n].l.scale.set(size * 4, size, 1);
  }
  cam.position.set(0, d * 0.22, d);
  cam.lookAt(0, -0.6, 0);
  cam.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(frameEl);
resize();
highlight(null);

// Draw only while the map is on screen
var clock = new THREE.Clock(), t = 0, visible = false, looping = false;
new IntersectionObserver(function (e) {
  visible = e[e.length - 1].isIntersecting;
  if (visible && !looping) { looping = true; clock.getDelta(); requestAnimationFrame(frame); }
}).observe(frameEl);

function frame() {
  if (!visible) { looping = false; return; }
  requestAnimationFrame(frame);
  var dt = Math.min(clock.getDelta(), 0.05);
  if (!calm) t += dt;
  if (rotating && !last && !hovered) targetY += dt * 0.14;
  var k = 1 - Math.exp(-dt * 7);
  g.rotation.y += (targetY - g.rotation.y) * k;
  g.rotation.x += (targetX - g.rotation.x) * k;
  hub.rotation.y = t * 0.4;

  for (var n in items) {
    var it = items[n], on = act && act[n];
    var goal = !act || on ? 1 : 0.12;
    it.m.material.opacity += (goal - it.m.material.opacity) * k;
    var labelGoal = small && !act && it.kind === 'skill' ? 0 : goal;
    it.l.material.opacity += (labelGoal - it.l.material.opacity) * k;
    it.m.scale.setScalar(it.m.scale.x + ((on ? 1.4 : 1) - it.m.scale.x) * k);
    if (it.kind === 'repo') {
      var lm = repoLines[n].material;
      lm.opacity += ((!act ? 0.28 : on ? 0.9 : 0.04) - lm.opacity) * k;
    }
  }
  for (var q = 0; q < E.length; q++) {
    var e = E[q], f = (t * e.sp + e.o) % 1;
    if (!act || act[e.r]) {
      pp[q * 3] = e.a.x + (e.b.x - e.a.x) * f;
      pp[q * 3 + 1] = e.a.y + (e.b.y - e.a.y) * f;
      pp[q * 3 + 2] = e.a.z + (e.b.z - e.a.z) * f;
    } else pp[q * 3 + 1] = -10000;
  }
  pgm.attributes.position.needsUpdate = true;
  renderer.render(scene, cam);
}
}
})();
