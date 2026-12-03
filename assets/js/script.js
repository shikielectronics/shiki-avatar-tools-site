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
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#050505' : '#f7f7f8';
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

  const telemetry = document.querySelector('[data-telemetry]');
  if (telemetry) {
    const tablist = telemetry.querySelector('[data-telemetry-tabs]');
    const tabs = [...tablist.querySelectorAll('button')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

    tablist.setAttribute('role', 'tablist');
    tablist.dataset.i18nLabel = 'telemetry_tabs';
    tabs.forEach((tab, index) => {
      tab.setAttribute('role', 'tab');
      panels[index].setAttribute('role', 'tabpanel');
      panels[index].setAttribute('aria-labelledby', tab.id);
      panels[index].tabIndex = 0;
      tab.addEventListener('click', () => selectTab(index));
      tab.addEventListener('keydown', event => {
        const destinations = {
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        };
        if (!Object.hasOwn(destinations, event.key)) return;
        event.preventDefault();
        selectTab(destinations[event.key]);
        tabs[destinations[event.key]].focus();
      });
    });

    function selectTab(active, animate = true) {
      tabs.forEach((tab, index) => {
        const selected = active === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[index].hidden = !selected;
        panels[index].toggleAttribute('data-switched', selected && animate);
      });
    }

    selectTab(0, false);
    tablist.hidden = false;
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

  for (const group of document.querySelectorAll('[data-copy-group]')) {
    const copy = group.querySelector('[data-copy-trigger]');
    const url = group.querySelector('[data-copy-value]');
    const feedback = group.querySelector('[data-copy-feedback]');
    let resetCheck;
    let feedbackKey;
    function renderFeedback() {
      if (feedbackKey) feedback.textContent = translate(feedbackKey);
    }
    copy.addEventListener('click', async () => {
      clearTimeout(resetCheck);
      copy.removeAttribute('data-copied');
      try {
        await navigator.clipboard.writeText(url.textContent.trim());
        feedbackKey = 'copied';
        copy.dataset.copied = '';
        resetCheck = setTimeout(() => copy.removeAttribute('data-copied'), 1800);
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

  for (const link of document.querySelectorAll('[data-page-anchor]')) {
    const target = new URL(location.href);
    target.hash = link.dataset.pageAnchor;
    link.href = target.href;
  }

  document.querySelectorAll('[data-enhanced]').forEach(node => node.hidden = false);
})();
