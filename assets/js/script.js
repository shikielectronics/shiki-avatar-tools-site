(() => {
  const root = document.documentElement;
  const dictionaries = window.SHIKI_TRANSLATIONS;
  const themeButton = document.getElementById('theme-toggle');
  const languageSelect = document.getElementById('language-select');
  const guides = [...document.querySelectorAll('[data-doc-locale]')];
  let locale = 'ja';
  let selectedTheme = readSetting('shiki-theme');

  function readSetting(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function saveSetting(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }

  function translate(key) {
    return dictionaries[locale][key] ?? dictionaries.ja[key];
  }

  function applyTheme() {
    const theme = selectedTheme === 'light' ? 'light' : 'dark';
    root.dataset.theme = theme;
    const label = translate(theme === 'dark' ? 'theme_light' : 'theme_dark');
    themeButton.setAttribute('aria-label', label);
    themeButton.title = label;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#0a0911' : '#f6f4fb';
  }

  function showGuide() {
    if (!guides.length) return;
    const language = guides.some(guide => guide.dataset.docLocale === locale) ? locale : 'ja';
    guides.forEach(guide => {
      guide.hidden = guide.dataset.docLocale !== language;
      guide.querySelectorAll('[data-topic]').forEach(heading => heading.removeAttribute('id'));
    });
    document.querySelectorAll('[data-doc-locale]:not([hidden]) [data-topic]').forEach(heading => heading.id = heading.dataset.topic);
  }

  function applyLanguage(language) {
    locale = Object.hasOwn(dictionaries, language) ? language : 'ja';
    root.lang = locale;
    languageSelect.value = locale;
    document.querySelectorAll('[data-i18n]').forEach(node => {
      node.textContent = translate(node.dataset.i18n) ?? node.textContent;
    });
    document.querySelectorAll('[data-i18n-label]').forEach(node => {
      node.setAttribute('aria-label', translate(node.dataset.i18nLabel));
    });
    document.querySelectorAll('[data-i18n-alt]').forEach(node => {
      node.alt = translate(node.dataset.i18nAlt);
    });
    showGuide();
    applyTheme();

    const page = document.body.dataset.page;
    const title = document.querySelector('main h1:not([data-i18n])')?.textContent;
    if (page === 'home') document.title = 'SHIKI Avatar Tools';
    else if (page.startsWith('docs_')) {
      const heading = document.querySelector('[data-doc-locale]:not([hidden]) h1').textContent;
      document.title = page !== 'docs_install' ? heading + ' · ' + translate('nav_docs') + ' — SHIKI Avatar Tools' : heading;
    } else {
      document.title = (title || document.querySelector('main h1').textContent) + ' — SHIKI Avatar Tools';
    }

    document.dispatchEvent(new CustomEvent('shiki:languagechange', { detail: { locale } }));
  }

  applyLanguage(readSetting('shiki-language'));
  languageSelect.addEventListener('change', () => {
    applyLanguage(languageSelect.value);
    saveSetting('shiki-language', locale);
  });
  themeButton.addEventListener('click', () => {
    selectedTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    saveSetting('shiki-theme', selectedTheme);
    applyTheme();
  });

  if (guides.length && location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'instant' });
  }

  const menu = document.querySelector('.mobile-menu');
  const summary = menu.querySelector('summary');
  document.addEventListener('click', event => {
    if (menu.open && (!menu.contains(event.target) || event.target.closest('.mobile-menu a'))) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      summary.focus();
    }
  });
  matchMedia('(max-width: 54rem)').addEventListener('change', () => { menu.open = false; });

  const copy = document.getElementById('copy-url');
  if (copy) {
    const url = document.getElementById('repo-url');
    const feedback = document.getElementById('copy-feedback');
    let feedbackKey;
    function renderFeedback() {
      if (feedbackKey) feedback.textContent = translate(feedbackKey);
    }
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url.textContent.trim());
        feedbackKey = 'copied';
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(url);
        selection.removeAllRanges();
        selection.addRange(range);
        feedbackKey = 'copy_failed';
      }
      renderFeedback();
    });
    document.addEventListener('shiki:languagechange', renderFeedback);
  }

  document.querySelectorAll('[data-enhanced]').forEach(node => node.hidden = false);
})();
