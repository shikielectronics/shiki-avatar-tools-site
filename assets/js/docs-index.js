(() => {
  const input = document.getElementById('docs-search');
  const clear = document.getElementById('docs-clear');
  const status = document.getElementById('docs-count');
  const empty = document.getElementById('docs-empty');
  const entries = [...document.querySelectorAll('[data-guide]')];

  function normalize(value) {
    return value.normalize('NFKC').toLocaleLowerCase(document.documentElement.lang);
  }

  function filter() {
    const query = normalize(input.value).trim();
    const terms = query ? query.split(/\s+/) : [];
    let count = 0;
    entries.forEach(entry => {
      const content = normalize(entry.textContent);
      entry.hidden = !terms.every(term => content.includes(term));
      if (!entry.hidden) count += 1;
    });
    clear.hidden = !input.value;
    empty.hidden = count !== 0;
    const dictionary = window.SHIKI_TRANSLATIONS[document.documentElement.lang];
    const results = count === 1 ? dictionary.docs_result_single : dictionary.docs_results.replace('{count}', count);
    status.textContent = query ? results : '';
  }

  function reset() {
    input.value = '';
    filter();
    input.focus();
  }

  input.addEventListener('input', filter);
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      reset();
    }
  });
  clear.addEventListener('click', reset);
  document.addEventListener('shiki:languagechange', filter);
  filter();
})();
