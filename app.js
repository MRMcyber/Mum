/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  APP.JS — For Mum · December 23, 1974 – 2026
 *  Clean, quiet interactivity for photos, music, candles, letter & wishes.
 * ═══════════════════════════════════════════════════════════════════════════
 */

(function () {
  'use strict';

  const BIRTH_DATE = new Date('1974-12-23T00:00:00');
  const BIRTHDAY_2026 = new Date('2026-12-23T00:00:00');
  const SIG_KEY = 'mum_52_signature_v2';
  const NOTES_KEY = 'mum_52_notes_v2';

  const VOICES = [
    { id: 'celesta', label: 'Music box' },
    { id: 'piano', label: 'Piano' },
    { id: 'strings', label: 'Strings' }
  ];

  /* Honest, simple captions that match each real photo */
  const photos = [
    {
      src: 'assets/photos/mum-purple-gele.jpeg',
      title: 'Purple gele',
      caption: 'That calm little smile that always makes everything feel okay, no matter what kind of day it has been.',
      alt: 'Mum smiling in a purple and gold gele with a lavender floral outfit.'
    },
    {
      src: 'assets/photos/mum-crimson-turban.jpeg',
      title: 'In the daylight',
      caption: 'The red and gold headtie with the white lace. You always look effortlessly put together without trying too hard.',
      alt: 'Mum wearing a red pleated turban with gold accents and a white blouse.'
    },
    {
      src: 'assets/photos/mum-ankara-sunlight.jpeg',
      title: 'Red Ankara',
      caption: 'Warm light by the window. Nobody wears bold color with this much quiet ease.',
      alt: 'Mum smiling in sunlight wearing a red and navy Ankara outfit with matching headtie.'
    },
    {
      src: 'assets/photos/mum-copper-beaded.jpeg',
      title: 'Dressed up',
      caption: 'One of those gentle smiles that stays with you long after you close the photo.',
      alt: 'Mum smiling in a black and copper patterned dress with beaded neckline.'
    },
    {
      src: 'assets/photos/mum-everyday-grace.jpeg',
      title: 'Just home',
      caption: 'My favorite kind of picture of you — no occasion, no fuss, just your real everyday face that feels like home.',
      alt: 'Mum smiling gently in a black and white striped collared shirt.'
    }
  ];

  const defaultNotes = [
    {
      name: 'Happy 52nd',
      relation: 'December 23',
      message: 'Wishing you long life, good health, peace of mind, and so many easy, joyful mornings this year.'
    },
    {
      name: 'With love',
      relation: 'Always',
      message: 'Thank you for every sacrifice, every meal, every phone call, and every prayer you never stopped saying.'
    }
  ];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-shown'), 2800);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /* ── Audio Setup ───────────────────────────────────────────────────────── */
  const audio = new window.BirthdayAudioEngine();
  let voiceIdx = 0;

  function syncAudioUI(playing) {
    const navBtn = $('#nav-music-btn');
    const navLabel = $('#nav-music-label');
    const playBtn = $('#music-play-btn');
    const playIcon = $('#music-play-icon');
    const sub = $('#music-sub');

    if (navBtn) navBtn.classList.toggle('is-playing', playing);
    if (navLabel) navLabel.textContent = playing ? 'Pause song' : 'Play song';
    if (playBtn) playBtn.setAttribute('aria-label', playing ? 'Pause song' : 'Play Happy Birthday to You');
    if (playIcon) {
      playIcon.innerHTML = playing
        ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
        : '<path d="M8 5v14l11-7z"/>';
    }
    if (!playing && sub) {
      sub.textContent = 'Paused';
    }
  }

  audio.onStateChange = syncAudioUI;
  audio.onLyricChange = (lyric) => {
    const sub = $('#music-sub');
    if (sub) sub.textContent = lyric;
  };

  function toggleSong() {
    const playing = audio.toggle();
    showToast(playing ? 'Playing Happy Birthday' : 'Music paused');
  }

  $('#nav-music-btn')?.addEventListener('click', toggleSong);
  $('#music-play-btn')?.addEventListener('click', toggleSong);
  $('#footer-song-btn')?.addEventListener('click', toggleSong);

  $('#music-voice-btn')?.addEventListener('click', () => {
    voiceIdx = (voiceIdx + 1) % VOICES.length;
    const v = VOICES[voiceIdx];
    audio.setVoice(v.id);
    $('#music-voice-btn').textContent = v.label;
    showToast(`Sound: ${v.label}`);
  });

  /* ── Opening Cover ─────────────────────────────────────────────────────── */
  function enterPage(withMusic) {
    $('#opening-cover')?.classList.add('is-dismissed');
    document.body.classList.remove('gate-open');
    if (withMusic) {
      audio.start();
    }
  }

  $('#open-with-song-btn')?.addEventListener('click', () => enterPage(true));
  $('#open-quiet-btn')?.addEventListener('click', () => enterPage(false));

  /* ── Exact Days & Countdown ────────────────────────────────────────────── */
  function updateDates() {
    const totalDays = Math.round((BIRTHDAY_2026.getTime() - BIRTH_DATE.getTime()) / 86400000);
    const factDays = $('#fact-days');
    const factMonths = $('#fact-months');
    if (factDays) factDays.textContent = totalDays.toLocaleString('en-US');
    if (factMonths) factMonths.textContent = '624';

    const main = $('#countdown-main');
    const sub = $('#countdown-sub');
    if (!main || !sub) return;

    const now = new Date();
    const diff = BIRTHDAY_2026.getTime() - now.getTime();

    if (now.getFullYear() === 2026 && now.getMonth() === 11 && now.getDate() === 23) {
      main.textContent = 'Today';
      sub.textContent = 'is your 52nd birthday.';
      return;
    }

    if (diff > 0) {
      const daysLeft = Math.floor(diff / 86400000);
      const hoursLeft = Math.floor((diff / 3600000) % 24);
      if (daysLeft === 0) {
        main.textContent = `${hoursLeft} hour${hoursLeft === 1 ? '' : 's'}`;
        sub.textContent = 'until December 23';
      } else {
        main.textContent = `${daysLeft} day${daysLeft === 1 ? '' : 's'}, ${hoursLeft}h`;
        sub.textContent = 'until December 23, 2026';
      }
    } else {
      main.textContent = '52 years';
      sub.textContent = 'celebrated since December 23, 1974';
    }
  }

  updateDates();
  setInterval(updateDates, 60000);

  /* ── Subtle Celebratory Confetti (warm muted paper tones) ──────────────── */
  const canvas = $('#confetti-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let pieces = [];
  let rafId = null;

  function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function confettiBurst(xRatio = 0.5, yRatio = 0.45, count = 55) {
    if (!ctx || !canvas) return;
    const colors = ['#6e2631', '#c7a26a', '#e8d7bd', '#8f4750', '#d8b79e'];
    const ox = canvas.width * xRatio;
    const oy = canvas.height * yRatio;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 7 + 2.5;
      pieces.push({
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.8,
        w: Math.random() * 7 + 4,
        h: Math.random() * 4 + 3,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
        life: 1
      });
    }

    if (!rafId) stepConfetti();
  }

  function stepConfetti() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.17;
      p.vx *= 0.99;
      p.rot += p.vr;
      p.life -= 0.01;
      if (p.life <= 0 || p.y > canvas.height + 24) {
        pieces.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (pieces.length) {
      rafId = requestAnimationFrame(stepConfetti);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      rafId = null;
    }
  }

  /* ── Photo Slideshow ───────────────────────────────────────────────────── */
  let current = 0;
  let playing = true;
  let hovering = false;
  const SLIDE_MS = 6500;
  let slideStart = performance.now();
  let pausedAt = 0;

  const viewport = $('#slide-viewport');
  const thumbs = $('#thumb-strip');
  const bar = $('#slide-progress-bar');

  function buildSlideshow() {
    if (!viewport || !thumbs) return;
    const expandBtn = $('#slide-expand-btn');
    viewport.innerHTML = '';

    photos.forEach((p, idx) => {
      const item = document.createElement('div');
      item.className = 'slide-item' + (idx === current ? ' is-active' : '');
      const img = document.createElement('img');
      img.src = p.src;
      img.alt = p.alt;
      img.loading = idx === 0 ? 'eager' : 'lazy';
      item.appendChild(img);
      viewport.appendChild(item);
    });
    if (expandBtn) viewport.appendChild(expandBtn);

    thumbs.innerHTML = '';
    photos.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'thumb-btn' + (idx === current ? ' is-active' : '');
      btn.setAttribute('aria-label', `Photo ${idx + 1}: ${p.title}`);
      btn.innerHTML = `
        <div class="thumb-img-box"><img src="${escapeHtml(p.src)}" alt=""></div>
        <span class="thumb-num">${idx + 1}</span>
      `;
      btn.addEventListener('click', () => showSlide(idx, true));
      thumbs.appendChild(btn);
    });

    updateCaption(photos[current], current);
  }

  function updateCaption(photo, idx) {
    const countEl = $('#slide-count');
    const titleEl = $('#slide-caption-title');
    const textEl = $('#slide-caption-text');

    titleEl?.classList.add('is-fading');
    textEl?.classList.add('is-fading');

    setTimeout(() => {
      if (countEl) countEl.textContent = `${idx + 1} of ${photos.length}`;
      if (titleEl) titleEl.textContent = photo.title;
      if (textEl) textEl.textContent = photo.caption;
      titleEl?.classList.remove('is-fading');
      textEl?.classList.remove('is-fading');
    }, 150);
  }

  function showSlide(index, manual = false) {
    current = ((index % photos.length) + photos.length) % photos.length;
    $$('.slide-item', viewport).forEach((el, idx) => {
      el.classList.toggle('is-active', idx === current);
    });
    $$('.thumb-btn', thumbs).forEach((el, idx) => {
      const active = idx === current;
      el.classList.toggle('is-active', active);
      if (active && manual) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
    updateCaption(photos[current], current);
    slideStart = performance.now();
    pausedAt = 0;
    if (bar) bar.style.width = '0%';
  }

  function loopSlideshow(now) {
    if (playing && !hovering) {
      const elapsed = now - slideStart;
      if (bar) bar.style.width = `${Math.min(100, (elapsed / SLIDE_MS) * 100)}%`;
      if (elapsed >= SLIDE_MS) showSlide(current + 1, false);
    }
    requestAnimationFrame(loopSlideshow);
  }

  buildSlideshow();
  requestAnimationFrame(loopSlideshow);

  $('#prev-btn')?.addEventListener('click', () => showSlide(current - 1, true));
  $('#next-btn')?.addEventListener('click', () => showSlide(current + 1, true));
  $('#play-btn')?.addEventListener('click', () => {
    playing = !playing;
    if (playing) {
      slideStart = performance.now() - pausedAt;
    } else {
      pausedAt = performance.now() - slideStart;
    }
    $('#play-btn').setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
    $('#play-btn-icon').innerHTML = playing
      ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
      : '<path d="M8 5v14l11-7z"/>';
  });

  const slideshowEl = $('#slideshow');
  if (slideshowEl) {
    slideshowEl.addEventListener('mouseenter', () => {
      hovering = true;
      pausedAt = performance.now() - slideStart;
    });
    slideshowEl.addEventListener('mouseleave', () => {
      hovering = false;
      slideStart = performance.now() - pausedAt;
    });
    slideshowEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') showSlide(current + 1, true);
      if (e.key === 'ArrowLeft') showSlide(current - 1, true);
      if (e.key === ' ') {
        e.preventDefault();
        $('#play-btn')?.click();
      }
    });
    let touchX = 0;
    slideshowEl.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].screenX; }, { passive: true });
    slideshowEl.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - touchX;
      if (Math.abs(dx) > 45) showSlide(dx < 0 ? current + 1 : current - 1, true);
    }, { passive: true });
  }

  /* Add extra family photos into slideshow */
  $('#add-photo-input')?.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    files.forEach((file) => {
      photos.push({
        src: URL.createObjectURL(file),
        title: `Memory ${photos.length + 1}`,
        caption: 'Added to your birthday album today.',
        alt: 'Additional photo of Mum'
      });
    });
    current = photos.length - 1;
    buildSlideshow();
    showToast(`Added ${files.length} photo${files.length > 1 ? 's' : ''}`);
    e.target.value = '';
  });

  /* Fullscreen Lightbox */
  const lightbox = $('#lightbox');
  $('#slide-expand-btn')?.addEventListener('click', () => {
    const p = photos[current];
    if (!lightbox || !p) return;
    $('#lightbox-img').src = p.src;
    $('#lightbox-img').alt = p.alt;
    $('#lightbox-caption').textContent = `${p.title} — ${p.caption}`;
    lightbox.classList.add('is-open');
  });
  $('#lightbox-close')?.addEventListener('click', () => lightbox?.classList.remove('is-open'));
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) lightbox.classList.remove('is-open');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') lightbox?.classList.remove('is-open');
  });

  /* ── Photorealistic Canvas Birthday Cake ───────────────────────────────── */
  const wishStatus = $('#wish-status');
  const cakeCanvas = $('#cake-canvas');
  let cake = null;

  if (cakeCanvas && window.RealisticCake) {
    cake = new window.RealisticCake(cakeCanvas, {
      onBlow: (_idx, isFinal, remaining) => {
        audio.playCandleBlow(isFinal);
        if (wishStatus && !isFinal) {
          wishStatus.textContent = `${remaining} flame${remaining === 1 ? '' : 's'} left.`;
        }
      },
      onAllOut: () => {
        if (wishStatus) {
          wishStatus.textContent = 'Happy 52nd birthday, Mum. May it be a good one.';
        }
        confettiBurst(0.5, 0.46, 72);
      },
      onStatusChange: () => {
        if (wishStatus) {
          wishStatus.textContent = 'Close your eyes for a second first.';
        }
      }
    });
  }

  $('#blow-all-btn')?.addEventListener('click', () => cake?.blowAll());
  $('#relight-btn')?.addEventListener('click', () => cake?.relight());

  const micBtn = $('#mic-blow-btn');
  micBtn?.addEventListener('click', async () => {
    if (!cake) return;
    const active = await cake.toggleMicBlow((listening) => {
      micBtn.classList.toggle('is-listening', listening);
      micBtn.textContent = listening ? 'Listening — blow now' : 'Use microphone';
    });
    if (!active && !micBtn.classList.contains('is-listening')) {
      showToast('Microphone unavailable — tap candles instead');
    } else if (active) {
      showToast('Blow gently into your microphone');
    }
  });

  /* ── Envelope & Letter ─────────────────────────────────────────────────── */
  const envelopeWrap = $('#envelope-wrap');
  const envelope = $('#envelope');
  const letterWrap = $('#letter-sheet-wrap');
  let scale = 1;

  function openLetter() {
    if (!envelope || envelope.classList.contains('is-opening')) return;
    envelope.classList.add('is-opening');
    envelope.setAttribute('aria-expanded', 'true');
    audio.playEnvelopeOpen();
    setTimeout(() => {
      envelopeWrap?.classList.add('is-hidden');
      letterWrap?.classList.add('is-open');
      confettiBurst(0.14, 0.5, 34);
      confettiBurst(0.86, 0.5, 34);
      letterWrap?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 820);
  }

  envelope?.addEventListener('click', openLetter);
  envelope?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLetter();
    }
  });

  $('#close-letter-btn')?.addEventListener('click', () => {
    letterWrap?.classList.remove('is-open');
    envelopeWrap?.classList.remove('is-hidden');
    envelope?.classList.remove('is-opening');
    envelope?.setAttribute('aria-expanded', 'false');
    envelopeWrap?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  $('#text-smaller-btn')?.addEventListener('click', () => {
    scale = Math.max(0.88, +(scale - 0.08).toFixed(2));
    document.documentElement.style.setProperty('--letter-scale', String(scale));
  });

  $('#text-larger-btn')?.addEventListener('click', () => {
    scale = Math.min(1.36, +(scale + 0.08).toFixed(2));
    document.documentElement.style.setProperty('--letter-scale', String(scale));
  });

  $('#print-btn')?.addEventListener('click', () => window.print());

  const sigEl = $('#letter-signature');
  const sigEditor = $('#sig-editor');
  const sigInput = $('#sig-input');
  const savedSig = localStorage.getItem(SIG_KEY);
  if (savedSig && sigEl) sigEl.textContent = savedSig;

  $('#edit-name-btn')?.addEventListener('click', () => {
    sigEditor?.classList.toggle('is-open');
    if (sigInput && sigEl) {
      sigInput.value = sigEl.textContent.trim();
      sigInput.focus();
    }
  });

  $('#save-sig-btn')?.addEventListener('click', () => {
    const val = (sigInput?.value || '').trim();
    if (!val) return;
    if (sigEl) sigEl.textContent = val;
    localStorage.setItem(SIG_KEY, val);
    sigEditor?.classList.remove('is-open');
    showToast('Signature updated');
  });

  /* ── Wishes Guestbook ──────────────────────────────────────────────────── */
  function readNotes() {
    try {
      const raw = localStorage.getItem(NOTES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    return [...defaultNotes];
  }

  let notes = readNotes();

  function renderNotes() {
    const list = $('#notes-list');
    if (!list) return;
    list.innerHTML = notes.map((n) => `
      <article class="note-item">
        <p>&ldquo;${escapeHtml(n.message)}&rdquo;</p>
        <span class="note-author">${escapeHtml(n.name)}${n.relation ? ` &middot; ${escapeHtml(n.relation)}` : ''}</span>
      </article>
    `).join('');
  }

  renderNotes();

  $('#note-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = ($('#note-name')?.value || '').trim();
    const relation = ($('#note-relation')?.value || '').trim();
    const message = ($('#note-message')?.value || '').trim();
    if (!name || !message) return;

    notes.unshift({ name, relation, message });
    try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch (_) {}
    renderNotes();
    e.target.reset();
    audio.playBlessingChime();
    showToast('Message added');
  });

  /* ── Scroll Fade-Ins & Active Nav ──────────────────────────────────────── */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  $$('.fade-in').forEach((el) => io.observe(el));

  const navLinks = $$('.site-nav a[data-nav]');
  window.addEventListener('scroll', () => {
    /* Reveal safety net for fast anchor jumps */
    $$('.fade-in:not(.is-visible)').forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
        el.classList.add('is-visible');
      }
    });

    let active = '';
    navLinks.forEach((link) => {
      const sec = document.getElementById(link.dataset.nav);
      if (sec && sec.getBoundingClientRect().top <= 160) active = link.dataset.nav;
    });
    navLinks.forEach((link) => link.classList.toggle('is-active', link.dataset.nav === active));
  }, { passive: true });
})();
