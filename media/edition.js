// Both directory views and all outgoing links follow the same language selection.
(() => {
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll('button[data-lang]')];
  const read = () => {
    let lang = new URLSearchParams(location.search).get('lang');
    try { lang ||= localStorage.getItem('nuvol-lang') } catch {}
    return lang === 'uk' ? 'uk' : 'de';
  };
  function apply(lang, changeURL = false) {
    root.dataset.lang = lang;
    if (document.body.classList.contains('index')) document.title = lang === 'uk' ? 'NuvolArte · Брендбуки' : 'NuvolArte · Brandbooks';
    root.lang = lang === 'uk' ? 'uk' : 'en';
    for (const el of document.querySelectorAll('[data-uk]')) el.textContent = el.dataset[lang];
    for (const el of document.querySelectorAll('[data-label-uk]'))
      el.setAttribute('aria-label', el.getAttribute('data-label-' + lang));
    for (const btn of buttons) btn.setAttribute('aria-pressed', btn.dataset.lang === lang);
    for (const link of document.querySelectorAll('a[data-local]')) {
      const href = link.getAttribute('href');
      link.setAttribute('href', href.replace(/lang=(uk|de)/, 'lang=' + lang));
    }
    for (const link of document.querySelectorAll('a[data-pdf]'))
      link.href = link.dataset.pdf + (lang === 'uk' ? '-UA' : '') + '.pdf';
    if (changeURL) {
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      try { history.replaceState(null, '', url.href) } catch {}
    }
    try {localStorage.setItem('nuvol-lang', lang)} catch {}
    document.dispatchEvent(new Event('editionchange'));
  }
  for (const btn of buttons) btn.addEventListener('click', () => apply(btn.dataset.lang, true));
  addEventListener('pageshow', e => { if (e.persisted) apply(read()) });
  apply(read());
})();
