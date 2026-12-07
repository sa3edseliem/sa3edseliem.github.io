(() => {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* footer year */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* split the hero name into letters */
  $$('[data-split]').forEach((el) => {
    const text = el.textContent.trim();
    el.textContent = '';
    el.classList.add('is-split');
    let i = 0;
    text.split(/\s+/).forEach((word, wi, arr) => {
      const w = document.createElement('span');
      w.className = 'w' + (word.toLowerCase() === 'seliem' ? ' spaced' : '');
      for (const ch of word) {
        const span = document.createElement('span');
        span.className = 'ch';
        span.style.setProperty('--i', String(i));
        span.textContent = ch;
        w.appendChild(span);
        i += 1;
      }
      el.appendChild(w);
      if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
    });
  });

  /* skills: turn each list into chips, with a pointer glow */
  $$('.skill-card').forEach((card) => {
    const dd = card.querySelector('dd');
    const parts = dd.textContent.split(/,\s*(?![^()]*\))/).map((s) => s.trim()).filter(Boolean);
    dd.textContent = '';
    parts.forEach((p) => { const c = document.createElement('span'); c.className = 'chip'; c.textContent = p; dd.appendChild(c); });
    const cnt = card.querySelector('.skill-count');
    if (cnt) cnt.textContent = parts.length + (parts.length === 1 ? ' item' : ' items');
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
    card.addEventListener('click', () => card.classList.toggle('is-lit'));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.classList.toggle('is-lit'); } });
  });

  /* alternate horizontal entry for project cards */
  $$('#grid .card').forEach((card, i) => {
    card.classList.add(i % 2 === 0 ? 'is-left' : 'is-right');
  });

  /* stagger: give each reveal element in a group its own delay */
  $$('.reveal').forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', i * 70 + 'ms');
  });

  /* scroll reveals */
  const revealEls = $$('.reveal');
  const showAll = () => revealEls.forEach((el) => el.classList.add('is-in'));
  if (reduce) {
    showAll();
  } else {
    /* geometry-based, so a missing or interrupted observer can never hide content */
    const checkReveals = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      for (const el of revealEls) {
        if (el.classList.contains('is-in')) continue;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.94 && r.bottom > -80) el.classList.add('is-in');
      }
    };
    if (window.__revGuard) { clearTimeout(window.__revGuard); }
    window.__checkReveals = checkReveals;
    checkReveals();
    window.addEventListener('load', checkReveals);
    window.addEventListener('resize', checkReveals, { passive: true });
    document.addEventListener('visibilitychange', checkReveals);
    /* last resort: nothing stays hidden */
    setTimeout(() => {
      for (const el of revealEls) {
        if (el.classList.contains('is-in')) continue;
        const r = el.getBoundingClientRect();
        if (r.top < (window.innerHeight || 800) * 2.5) el.classList.add('is-in');
      }
    }, 2500);
  }

  /* header state, scroll progress, parallax */
  const bar = $('.bar');
  const progress = $('#progress');
  const blobs = $$('[data-speed]');
  let ticking = false;

  /* pinned horizontal band for skills */
  const pinEl = $('#skills-pin');
  const track = $('#skills-track');
  const pinned = !reduce && window.matchMedia('(min-width: 760px)').matches;

  const updatePin = () => {
    if (!pinEl || !track || !pinned) return;
    const rect = pinEl.getBoundingClientRect();
    const travel = pinEl.offsetHeight - window.innerHeight;
    if (travel <= 0) return;
    const progress = Math.min(1, Math.max(0, -rect.top / travel));
    const distance = Math.max(0, track.scrollWidth - window.innerWidth + 48);
    track.style.transform = 'translate3d(' + (-progress * distance).toFixed(1) + 'px,0,0)';
    const railFill = document.getElementById('skills-rail-fill');
    if (railFill) railFill.style.width = (progress * 100).toFixed(1) + '%';
  };

  const onScroll = () => {
    if (window.__checkReveals) window.__checkReveals();
    const y = window.scrollY || window.pageYOffset || 0;
    if (bar) bar.classList.toggle('is-stuck', y > 20);

    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }

    if (!reduce) {
      for (const b of blobs) {
        const speed = parseFloat(b.dataset.speed) || 0.08;
        b.style.transform = 'translate3d(0,' + (-y * speed).toFixed(1) + 'px,0)';
      }
      updatePin();
    }
    ticking = false;
  };

  const requestScroll = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  };
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);
  onScroll();

  /* active nav link */
  const navLinks = $$('.bar-nav a');
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const id = '#' + e.target.id;
          navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* count-up figures, keeping any trailing unit span */
  const counters = $$('[data-count]');

  const runCounter = (el) => {
    const target = parseFloat(el.dataset.count) || 0;
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const unit = el.querySelector('span');
    let node = null;
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.nodeValue.trim() !== '') {
        node = n;
        break;
      }
    }
    if (!node) {
      node = document.createTextNode('');
      el.insertBefore(node, el.firstChild);
    }
    const write = (v) => {
      node.nodeValue = decimals ? v.toFixed(decimals) : String(Math.round(v));
    };

    if (reduce) {
      write(target);
      return;
    }
    const dur = 1100;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      write(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if (counters.length) {
    if ('IntersectionObserver' in window) {
      const cio = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              runCounter(e.target);
              cio.unobserve(e.target);
            }
          });
        },
        { threshold: 0.6 }
      );
      counters.forEach((el) => cio.observe(el));
    } else {
      counters.forEach(runCounter);
    }
  }

  /* project filters: built from the cards, so adding a card needs no other edit */
  const cards = $$('#grid .card');
  const filterBar = $('.filters');
  if (filterBar) {
    const cats = [];
    cards.forEach((card) => {
      const key = card.dataset.cat;
      const label = (card.querySelector('.card-cat') || {}).textContent || key;
      if (key && !cats.some((c) => c.key === key)) cats.push({ key, label, n: 0 });
      const hit = cats.find((c) => c.key === key);
      if (hit) hit.n += 1;
    });
    const mk = (key, label, n, on) => '<button type="button" class="filter' + (on ? ' is-on' : '') + '" data-filter="' + key + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '<span>' + n + '</span></button>';
    filterBar.innerHTML = mk('all', 'All', cards.length, true) + cats.map((c) => mk(c.key, c.label, c.n, false)).join('');
    const note = $('#projects .sec-note');
    if (note) note.textContent = cards.length + ' projects across ' + cats.length + ' areas.';
    /* keep the hero Projects counter honest if cards are added or removed */
    const projStat = Array.from(document.querySelectorAll('.stats div')).find((d) => /projects/i.test((d.querySelector('dt') || {}).textContent || ''));
    if (projStat) {
      const dd = projStat.querySelector('dd');
      if (dd) { dd.dataset.count = String(cards.length); dd.textContent = String(cards.length); }
    }
  }
  const filters = $$('.filter');
  const empty = $('#grid-empty');

  const applyFilter = (filter) => {
    let shown = 0;
    cards.forEach((card) => {
      const match = filter === 'all' || card.dataset.cat === filter;
      if (match) {
        shown += 1;
        card.hidden = false;
        card.classList.remove('is-in');
        card.style.setProperty('--d', shown * 55 + 'ms');
        requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('is-in')));
      } else {
        card.hidden = true;
        card.classList.remove('is-in');
      }
    });
    if (empty) empty.hidden = shown !== 0;
  };

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('is-on')) return;
      filters.forEach((b) => {
        b.classList.remove('is-on');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('is-on');
      btn.setAttribute('aria-pressed', 'true');
      applyFilter(btn.dataset.filter || 'all');
    });
  });

  /* "More" toggles on cards */
  $$('.more-btn').forEach((btn) => {
    const label = Array.from(btn.childNodes).find((n) => n.nodeType === 3 && n.nodeValue.trim() !== '');
    btn.addEventListener('click', () => {
      const card = btn.closest('.card');
      if (!card) return;
      const open = card.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (label) label.nodeValue = open ? 'Less ' : 'More ';
    });
  });

  /* card glow follows the pointer, plus a small tilt */
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && !reduce) {
    cards.forEach((card) => {
      card.addEventListener('pointermove', (ev) => {
        const r = card.getBoundingClientRect();
        const x = ev.clientX - r.left;
        const y = ev.clientY - r.top;
        card.style.setProperty('--mx', x.toFixed(0) + 'px');
        card.style.setProperty('--my', y.toFixed(0) + 'px');
        const rx = ((y / r.height - 0.5) * -2.6).toFixed(2);
        const ry = ((x / r.width - 0.5) * 2.6).toFixed(2);
        card.style.transform =
          'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-3px)';
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* project lightbox */
  const lb = $('#lightbox');
  if (lb) {
    const lbVisual = $('#lb-visual');
    const lbCat = $('#lb-cat');
    const lbTitle = $('#lb-title');
    const lbMeta = $('#lb-meta');
    const lbLede = $('#lb-lede');
    const lbMore = $('#lb-more');
    const lbTags = $('#lb-tags');
    let lastFocus = null;

    const openCard = (card) => {
      const motif = card.querySelector('.motif');
      lbVisual.innerHTML = '';
      const pic = card.querySelector('.card-media img');
      if (pic) lbVisual.appendChild(pic.cloneNode(true));
      else if (motif) lbVisual.appendChild(motif.cloneNode(true));
      lbVisual.dataset.cat = card.dataset.cat || '';
      lbCat.textContent = (card.querySelector('.card-cat') || {}).textContent || '';
      lbTitle.textContent = (card.querySelector('h3') || {}).textContent || '';
      lbMeta.textContent = (card.querySelector('.card-meta') || {}).textContent || '';
      lbLede.textContent = (card.querySelector('.card-lede') || {}).textContent || '';
      lbMore.textContent = (card.querySelector('.card-more p') || {}).textContent || '';
      lbTags.innerHTML = '';
      card.querySelectorAll('.tags li').forEach((li) => {
        const copy = document.createElement('li');
        copy.textContent = li.textContent;
        lbTags.appendChild(copy);
      });
      lastFocus = document.activeElement;
      const from = pic ? pic.getBoundingClientRect() : card.getBoundingClientRect();
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      /* the image flies from the card into the left column */
      lbVisual.classList.remove('is-landing');
      lbVisual.style.transform = '';
      if (!reduce && from.width) {
        const to = lbVisual.getBoundingClientRect();
        if (to.width && to.height) {
          const sx = from.width / to.width;
          const sy = from.height / to.height;
          lbVisual.classList.add('is-flying');
          lbVisual.style.transform = 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + sx + ',' + sy + ')';
          void lbVisual.offsetWidth;
        }
      }
      requestAnimationFrame(() => {
        lbVisual.classList.remove('is-flying');
        lbVisual.classList.add('is-landing');
        lbVisual.style.transform = 'none';
        lb.classList.add('is-open', 'is-travel');
        window.setTimeout(() => lb.classList.remove('is-travel'), 750);
        const btn = lb.querySelector('.lightbox-close');
        if (btn) btn.focus();
      });
    };

    const closeLb = () => {
      lb.classList.remove('is-open');
      document.body.style.overflow = '';
      window.setTimeout(() => { lb.hidden = true; }, 320);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };

    cards.forEach((card) => {
      card.addEventListener('click', (ev) => {
        if (ev.target.closest('.more-btn')) return;
        openCard(card);
      });
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          if (ev.target.closest('.more-btn')) return;
          ev.preventDefault();
          openCard(card);
        }
      });
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
    });

    lb.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeLb));
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !lb.hidden) closeLb();
    });
  }

  /* certificates: a name in the training list opens its document */
  const certView = $('#cert-view');
  if (certView) {
    const certImg = $('#cert-view-img');
    const certCap = $('#cert-view-cap');
    let certOpener = null;
    const openView = (item) => {
      if (!certImg) return;
      certImg.src = item.dataset.full || '';
      certImg.alt = item.dataset.caption || 'Certificate';
      if (certCap) certCap.textContent = item.dataset.caption || '';
      certView.hidden = false;
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        certView.classList.add('is-open');
        const b = certView.querySelector('.lightbox-close');
        if (b) b.focus();
      });
    };
    const closeView = () => {
      certView.classList.remove('is-open');
      document.body.style.overflow = '';
      window.setTimeout(() => { certView.hidden = true; }, 300);
      if (certOpener) { certOpener.focus(); certOpener = null; }
    };
    document.querySelectorAll('.cert-name').forEach((el) => {
      el.addEventListener('click', () => { certOpener = el; openView(el); });
    });
    certView.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeView));
    certView.addEventListener('click', (ev) => { if (ev.target === certView) closeView(); });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !certView.hidden) closeView();
    });
  }

  /* copy email */
  const copyBtn = $('#copy');
  if (copyBtn) {
    const original = copyBtn.textContent;
    copyBtn.addEventListener('click', async () => {
      const value = copyBtn.dataset.text || '';
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value);
          ok = true;
        } else {
          const ta = document.createElement('textarea');
          ta.value = value;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-1000px';
          document.body.appendChild(ta);
          ta.select();
          ok = document.execCommand('copy');
          document.body.removeChild(ta);
        }
      } catch (err) {
        ok = false;
      }
      copyBtn.textContent = ok ? 'Copied' : 'Press ⌘C';
      window.setTimeout(() => {
        copyBtn.textContent = original;
      }, 1800);
    });
  }

  /* if the photo is missing, keep the monogram readable */
  const photoImg = $('.photo img');
  if (photoImg) {
    photoImg.addEventListener('error', () => {
      photoImg.remove();
      const ring = $('.photo-ring');
      if (ring) ring.classList.add('no-photo');
    });
  }
})();

/* background robot: one full turn from the top of the page to the bottom */
(() => {
  const img = document.querySelector('.bg-bot .bot-frame');
  if (!img) return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const N = 25;
  const script = document.querySelector('script[src*="main.js"]');
  const src0 = script ? script.getAttribute('src') : '';
  const q = src0 && src0.indexOf('?') > -1 ? src0.slice(src0.indexOf('?')) : '';
  const srcs = Array.from({ length: N }, (_, i) => 'bot-' + String(i).padStart(2, '0') + '.png' + q);
  srcs.forEach((s) => { const im = new Image(); im.src = s; });
  let raf = 0;
  let last = -1;
  /* visible in the hero, out of the way behind the content sections, back for the closing panel */
  const fade = (p) => {
    const hero = 0.5, dim = 0.22, foot = 0.28;
    if (p < 0.06) return hero;
    if (p < 0.16) return hero - (hero - dim) * (p - 0.06) / 0.10;
    if (p < 0.78) return dim;
    if (p < 0.87) return dim + (foot - dim) * (p - 0.78) / 0.09;
    return foot;
  };
  const paint = () => {
    raf = 0;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    const cap = window.innerWidth <= 620 ? 0.32 : (window.innerWidth <= 1024 ? 0.75 : 1);
    img.style.opacity = String(fade(p) * cap);
    /* in the closing panel the figure drops lower so its head clears the skills cards */
    const k = p <= 0.78 ? 0 : (p >= 0.87 ? 1 : (p - 0.78) / 0.09);
    img.style.transform = 'translateY(calc(-50% + ' + (k * 17).toFixed(1) + 'vh)) scale(' + (1 - 0.24 * k).toFixed(3) + ')';
    if (mq.matches) { if (last !== 0) { last = 0; img.src = srcs[0]; } return; }
    const i = Math.min(N - 1, Math.round(p * (N - 1)));
    if (i !== last) { last = i; img.src = srcs[i]; }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick, { passive: true });
  if (mq.addEventListener) mq.addEventListener('change', kick);
  kick();
})();

/* android head: the eye follows the cursor */
(() => {
  const head = document.querySelector('.hero-head');
  const eye = document.getElementById('headEye');
  if (!head || !eye) return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const paint = () => {
    cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16;
    eye.setAttribute('transform', 'translate(' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ')');
    if (Math.abs(tx - cx) > 0.04 || Math.abs(ty - cy) > 0.04) { raf = requestAnimationFrame(paint); }
    else { raf = 0; }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
  const onMove = (e) => {
    if (mq.matches || !fine.matches) return;
    const r = head.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / Math.max(320, window.innerWidth * 0.45);
    const dy = (e.clientY - (r.top + r.height / 2)) / Math.max(300, window.innerHeight * 0.55);
    tx = Math.max(-1, Math.min(1, dx)) * 11;
    ty = Math.max(-1, Math.min(1, dy)) * 8;
    kick();
  };
  window.addEventListener('mousemove', onMove, { passive: true });
  if (mq.addEventListener) mq.addEventListener('change', () => { tx = 0; ty = 0; kick(); });
  if (fine.addEventListener) fine.addEventListener('change', () => { tx = 0; ty = 0; kick(); });
})();

/* bust eye tracking */
(function () {
  var eyes = [].slice.call(document.querySelectorAll('.bust-eye'));
  if (!eyes.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var tx = 0, ty = 0, cx = 0, cy = 0;
  window.addEventListener('mousemove', function (e) {
    tx = (e.clientX / window.innerWidth - 0.5) * 12;
    ty = (e.clientY / window.innerHeight - 0.5) * 8.5;
  }, { passive: true });
  function tick() {
    cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
    var t = 'translate(' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ')';
    for (var i = 0; i < eyes.length; i++) eyes[i].setAttribute('transform', t);
    requestAnimationFrame(tick);
  }
  tick();
})();
