const menu = document.querySelector('.menu');
menu.onclick = () => menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');
document.querySelector('nav').onclick = () => menu.setAttribute('aria-expanded', 'false');

const search = document.querySelector('input[type=search]');
if (search) {
  const categories = document.querySelectorAll('.pillars button');
  const showAll = document.querySelector('#show-all');
  let category = categories[0].value;
  const papers = document.querySelectorAll('article');
  const statusLine = document.querySelector('[role=status]');
  function filter() {
    const query = search.value.trim().toLowerCase();
    let count = 0;
    for (const paper of papers) {
      const searchable = paper.textContent + ' ' + (paper.dataset.previousTitle || '');
      paper.hidden = !searchable.toLowerCase().includes(query)
        || (category !== '' && !paper.dataset.pillars.split('|').includes(category));
      if (!paper.hidden) count++;
    }
    showAll.hidden = !category && !query;
    statusLine.textContent = count ? count + (count === 1 ? ' publication' : ' publications') : 'No matching publications';
  }
  function selectCategory(value) {
    category = value;
    for (const button of categories) button.setAttribute('aria-pressed', button.value === category);
    filter();
  }
  search.oninput = filter;
  for (const link of document.querySelectorAll('.lab-questions [data-pillar]')) {
    link.onclick = () => {
      search.value = '';
      selectCategory(link.dataset.pillar);
    };
  }
  for (const button of categories) button.onclick = () => selectCategory(button.value);
  showAll.onclick = () => {
    search.value = '';
    selectCategory('');
    search.focus();
  };
  const groups = document.querySelectorAll('#people button');
  function showGroup(id) {
    for (const button of groups) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      panel.hidden = panel.id !== id;
      button.setAttribute('aria-pressed', !panel.hidden);
    }
  }
  for (const button of groups) button.onclick = () => showGroup(button.getAttribute('aria-controls'));
  function followHash() {
    const panel = document.getElementById(location.hash.slice(1));
    if (panel?.matches('.tab-pane')) {
      showGroup(panel.id);
      panel.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', followHash);
  followHash();
  filter();
}
