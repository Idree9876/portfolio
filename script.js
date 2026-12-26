/* Portfolio behaviour: language button, local time, terminals, menu highlight, copy email, footer year.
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
