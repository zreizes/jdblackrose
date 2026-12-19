// Small interactions. Every page also works with this file missing.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const seen = document.documentElement.classList.contains('seen');
  try { sessionStorage.setItem('seen:' + location.pathname, '1'); } catch {}

  // Covers below the fold wipe into view, once per visit.
  if (!calm && !seen && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { e.target.classList.remove('masked'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.shelf:not(.wide), .duo').forEach(row => {
      if (row.getBoundingClientRect().top < innerHeight) return;
      row.classList.add('wipe', 'masked');
      io.observe(row);
    });
  }

  // Button states: done() draws the check and pulses.
  const label = (btn, text) => { btn.querySelector('.label').textContent = text; };
  const done = (btn, text) => {
    label(btn, text);
    btn.classList.remove('busy', 'done');
    void btn.offsetWidth;
    btn.classList.add('done');
  };

  // Copy a bio.
  document.querySelectorAll('[data-copy]').forEach(btn => {
    let timer;
    btn.hidden = false;
    btn.addEventListener('click', async () => {
      const source = document.getElementById(btn.dataset.copy);
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(source.textContent.trim());
        done(btn, 'Copied');
      } catch {
        getSelection().selectAllChildren(source);
        label(btn, 'Selected, now copy it');
      }
      timer = setTimeout(() => { btn.classList.remove('done'); label(btn, 'Copy this bio'); }, 2400);
    });
  });

  // Contact form: answer the press right away, confirm only once it has really sent.
  const contact = document.querySelector('form.contact');
  if (contact) {
    const btn = contact.querySelector('button');
    const status = contact.querySelector('[role=status]');
    contact.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.classList.contains('busy')) return;
      btn.classList.remove('done');
      btn.classList.add('busy');
      label(btn, 'Sending');
      status.textContent = '';
      try {
        const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(contact)).toString() });
        if (!res.ok) throw new Error(res.status);
        contact.reset();
        done(btn, 'Message sent');
        status.textContent = 'Thanks for writing. Your message is on its way to J.D.';
      } catch {
        btn.classList.remove('busy');
        label(btn, 'Try again');
        status.textContent = 'That didn’t send. Your message is still here, so give it another try in a minute.';
      }
    });
    contact.addEventListener('input', () => {
      if (btn.classList.contains('done')) { btn.classList.remove('done'); label(btn, 'Send message'); status.textContent = ''; }
    });
  }

  // Newsletter: MailerLite answers in its own tab, so point people there.
  document.querySelectorAll('form.signup').forEach(form => form.addEventListener('submit', () => {
    form.querySelector('[role=status]').textContent = 'MailerLite opened in a new tab. Look there to see if your signup went through.';
  }));

  // Reader quotes drift sideways and loop. Hover, touch or keyboard focus holds them still.
  document.querySelectorAll('.ticker').forEach(box => {
    const row = box.querySelector('.ticker-row');
    const list = row.firstElementChild;
    const btn = box.querySelector('[data-ticker]');
    if (calm) return;
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    row.append(copy);
    btn.hidden = false;
    let held = false, paused = false, visible = false, last = 0, x = 0, timer;
    const hold = () => { clearTimeout(timer); held = true; };
    const release = wait => { clearTimeout(timer); timer = setTimeout(() => { held = false; x = row.scrollLeft; }, wait); };
    const step = now => {
      const dt = Math.min(now - last, 50);
      last = now;
      if (!held && !paused) {
        x = (x + dt * .045) % list.offsetWidth;
        row.scrollLeft = x;
      }
      if (visible) requestAnimationFrame(step);
    };
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) { last = performance.now(); requestAnimationFrame(step); }
    }).observe(box);
    row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold(); });
    row.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') release(0); });
    row.addEventListener('touchstart', hold, { passive: true });
    row.addEventListener('touchend', () => release(2500), { passive: true });
    row.addEventListener('touchcancel', () => release(2500), { passive: true });
    row.addEventListener('focus', () => { if (row.matches(':focus-visible')) hold(); });
    row.addEventListener('blur', () => release(0));
    btn.addEventListener('click', () => { paused = !paused; x = row.scrollLeft; btn.textContent = paused ? 'Play' : 'Pause'; });
  });

  // Quick look: the cover you press grows into the book's details.
  const dialog = document.getElementById('look');
  if (!dialog || !dialog.showModal) return;
  const panel = dialog.querySelector('.panel');
  const body = dialog.querySelector('.look-body');
  let from = null, closing = false;

  const fly = (start, end, src, ms) => {
    const ghost = new Image();
    ghost.src = src; ghost.alt = ''; ghost.className = 'ghost';
    Object.assign(ghost.style, { left: end.left + 'px', top: end.top + 'px', width: end.width + 'px', height: end.height + 'px' });
    dialog.append(ghost);
    const t = `translate(${start.left - end.left}px, ${start.top - end.top}px) scale(${start.width / end.width}, ${start.height / end.height})`;
    return ghost.animate([{ transform: t }, { transform: 'none' }], { duration: ms, easing: ease, fill: 'both' }).finished.catch(() => {}).then(() => ghost);
  };

  const open = async (link, id) => {
    from = link.querySelector('img');
    body.replaceChildren(document.getElementById('look-' + id).content.cloneNode(true));
    const start = from.getBoundingClientRect();
    panel.style.transform = '';
    dialog.classList.remove('leaving');
    dialog.showModal();
    panel.scrollTop = 0;
    document.documentElement.classList.add('locked');
    if (calm) return;
    const to = body.querySelector('img');
    const source = from;
    to.style.visibility = source.style.visibility = 'hidden';
    const ghost = await fly(start, to.getBoundingClientRect(), source.src, 340);
    to.style.visibility = '';
    ghost.remove();
  };

  const close = async () => {
    if (closing || !dialog.open) return;
    closing = true;
    const to = body.querySelector('img');
    dialog.classList.add('leaving');
    if (!calm && from && to) {
      const start = to.getBoundingClientRect();
      to.style.visibility = 'hidden';
      (await fly(start, from.getBoundingClientRect(), from.src, 220)).remove();
    }
    dialog.querySelectorAll('.ghost').forEach(g => g.remove());
    if (from) from.style.visibility = '';
    document.documentElement.classList.remove('locked');
    dialog.close();
    closing = false;
  };

  document.addEventListener('click', e => {
    const link = e.target.closest('a[data-look]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(link, link.dataset.look);
  });
  dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('[data-close]')) close(); });
  addEventListener('pagehide', () => { if (dialog.open) { dialog.close(); document.documentElement.classList.remove('locked'); if (from) from.style.visibility = ''; } });

  // On phones the details are a sheet: drag down to close. Dragging up stretches, then springs back.
  const grip = dialog.querySelector('.grip');
  let y0 = null, dy = 0;
  grip.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; grip.setPointerCapture(e.pointerId); panel.style.transition = 'none'; });
  grip.addEventListener('pointermove', e => {
    if (y0 === null) return;
    dy = e.clientY - y0;
    panel.style.transform = `translateY(${dy > 0 ? dy : -Math.sqrt(-dy) * 2.4}px)`;
  });
  const drop = e => {
    if (y0 === null) return;
    y0 = null;
    panel.style.transition = '';
    if (e.type === 'pointerup' && dy > 90) close(); else panel.style.transform = '';
  };
  grip.addEventListener('pointerup', drop);
  grip.addEventListener('pointercancel', drop);
})();
