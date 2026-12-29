/* Portfolio behaviour: language button, local time, terminals, scroll animation, menu highlight, copy email, footer year.
   The page is complete without this file. */
(function () {
  'use strict';

  const TEXT = {
    en: { copied: 'Copied', copyFailed: 'Copy failed' },
    mn: { copied: 'Хуулсан', copyFailed: 'Хуулж чадсангүй' },
  }[document.documentElement.lang];

  /* Language button: open the other page at the same place */
  const SCROLL_KEY = 'portfolio-lang-scroll';
  const sections = Array.from(document.querySelectorAll('main > section'));

  document.getElementById('langLink').addEventListener('click', () => {
    if (window.scrollY < 100) return;
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= 80) index = i;
    });
    const box = sections[index].getBoundingClientRect();
    try { sessionStorage.setItem(SCROLL_KEY, JSON.stringify([index, -box.top / box.height])); } catch (e) {}
  });

  try {
    const saved = JSON.parse(sessionStorage.getItem(SCROLL_KEY));
    sessionStorage.removeItem(SCROLL_KEY);
    if (saved && window.scrollY === 0 && !location.hash) {
      const box = sections[saved[0]].getBoundingClientRect();
      window.scrollTo({ top: box.top + box.height * saved[1], behavior: 'instant' });
    }
  } catch (e) {}

  /* Light / dark button. Dark is the default; the choice is remembered on this device. */
  const root = document.documentElement;
  const themeButton = document.getElementById('themeButton');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const isLight = () => root.dataset.theme === 'light';
  themeButton.setAttribute('aria-pressed', String(isLight()));

  themeButton.addEventListener('click', () => {
    const next = isLight() ? 'dark' : 'light';
    const apply = () => {
      root.dataset.theme = next;
      themeColor.content = next === 'light' ? '#fbf6f6' : '#0d0507';
      themeButton.setAttribute('aria-pressed', String(next === 'light'));
    };
    try { localStorage.setItem('theme', next); } catch (e) {}
    const box = themeButton.getBoundingClientRect();
    root.style.setProperty('--x', box.left + box.width / 2 + 'px');
    root.style.setProperty('--y', box.top + box.height / 2 + 'px');
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply);
    else apply();
  });

  /* Local time in Ulaanbaatar */
  const timeEl = document.getElementById('localTime');
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ulaanbaatar', hour: '2-digit', minute: '2-digit' });
  const showTime = () => { timeEl.textContent = timeEl.dataset.label + ' ' + clock.format(new Date()); };
  showTime();
  window.setInterval(showTime, 30000);

  /* Terminal examples: print line by line the first time they are seen */
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const player = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        player.unobserve(entry.target);
        entry.target.querySelectorAll('.line').forEach((line, i) => {
          window.setTimeout(() => line.classList.add('is-shown'), 300 + i * 420);
        });
      });
    }, { threshold: 0.4 });

    document.querySelectorAll('pre[data-play] code').forEach((code) => {
      code.innerHTML = code.innerHTML.split('\n').map((line) => '<span class="line">' + line + '</span>').join('\n');
      player.observe(code.parentElement);
    });
  }

  /* Scroll animation: parts below the first screen appear once as they are reached.
     Only elements that start out of view are hidden, so nothing flickers on load. */
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        // Also show anything already scrolled past, for example after a menu jump.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        revealer.unobserve(el);
        el.classList.add('is-in');
        window.setTimeout(() => el.classList.remove('reveal', 'rise', 'is-in'), 2600);
      });
    }, { rootMargin: '0px 0px -4% 0px' });

    const groups = ['.strip', '.learn', '.about .lead', '#skills li', '.project', '.split .lead', '.three li', '.closing'];
    document.querySelectorAll(groups.join(',')).forEach((el) => {
      const box = el.getBoundingClientRect();
      if (box.top < window.innerHeight) return;
      // Neighbours on the same row follow one another.
      const row = Array.from(el.parentElement.children).filter((other) => Math.abs(other.getBoundingClientRect().top - box.top) < 4);
      el.style.setProperty('--delay', row.indexOf(el) * 150 + 'ms');
      el.classList.add('reveal');
      revealer.observe(el);
    });

    /* Headings rise word by word */
    document.querySelectorAll('main h2').forEach((heading) => {
      if (heading.getBoundingClientRect().top < window.innerHeight) return;
      const words = heading.textContent.trim().split(/\s+/);
      heading.replaceChildren(...words.flatMap((word, i) => {
        const mask = document.createElement('span');
        const inner = document.createElement('span');
        mask.className = 'word';
        inner.textContent = word;
        inner.style.setProperty('--delay', i * 80 + 'ms');
        mask.append(inner);
        return i ? [' ', mask] : [mask];
      }));
      heading.classList.add('rise');
      revealer.observe(heading);
    });

    /* Progress line at the top, and a slight drift on the portrait */
    const line = document.createElement('div');
    line.className = 'progress';
    line.setAttribute('aria-hidden', 'true');
    document.body.append(line);
    const frame = document.querySelector('.frame');
    const wide = window.matchMedia('(min-width: 941px)');
    let waiting = false;
    const follow = () => {
      waiting = false;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      line.style.scale = (room > 0 ? Math.min(1, window.scrollY / room) : 0) + ' 1';
      frame.style.translate = wide.matches ? '0 ' + Math.min(30, window.scrollY * 0.06).toFixed(1) + 'px' : '';
    };
    const queue = () => { if (!waiting) { waiting = true; window.requestAnimationFrame(follow); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    follow();
  }

  /* Highlight the current section in the menu */
  const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
  const markCurrent = () => {
    let current = sections[0];
    sections.forEach((section) => { if (section.getBoundingClientRect().top < window.innerHeight * 0.4) current = section; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
    navLinks.forEach((link) => {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', markCurrent, { passive: true });
  markCurrent();

  /* Copy email */
  const copyButton = document.getElementById('copyEmail');
  const copyStatus = document.getElementById('copyStatus');
  const copyLabel = copyButton.textContent;
  let copyTimer = null;

  copyButton.addEventListener('click', async () => {
    let message = TEXT.copied;
    try {
      await navigator.clipboard.writeText(copyButton.dataset.email);
    } catch (e) {
      message = TEXT.copyFailed;
    }
    copyButton.textContent = message;
    copyStatus.textContent = message;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyButton.textContent = copyLabel;
      copyStatus.textContent = '';
    }, 2200);
  });

  document.getElementById('year').textContent = String(new Date().getFullYear());
})();
