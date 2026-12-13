// Keep the existing GA4 event names for the redesigned navigation and controls.
(() => {
  const track = (name, params) => window.gtag('event', name, params);
  const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  document.addEventListener('click', event => {
    const el = event.target.closest('a, button, summary');
    if (!el) return;
    const section = el.closest('section')?.id || '';
    const text = el.getAttribute('aria-label') || el.textContent.trim();
    const label = text.includes('@') ? 'Email' : text.replace(/\s+/g, ' ').slice(0, 100);
    const href = el.getAttribute('href') || '';
    const location = el.closest('footer,header')?.localName || section || 'page';
    const params = { label, section, location };
    const paper = el.closest('article, #research .feature')?.querySelector('h3');
    if (paper) params.paper_title = paper.textContent.trim().slice(0, 100);
    const pillar = el.closest('#inspect, #correct');
    if (pillar) params.pillar = pillar.id;
    // Exclude mail addresses and user-entered search terms.
    if (href && !href.startsWith('mailto:')) params.href = href;
    if (el.matches('.menu')) {
      track('toggle_menu', { expanded: el.getAttribute('aria-expanded') === 'true' });
    } else if (el.closest('nav') || el.matches('.brand')) {
      track('click_nav', { ...params, page: window.location.pathname });
    } else if (el.matches('[data-writing]')) {
      track('click_writing', { title: el.dataset.writing, href });
    } else if (el.matches('.controls button,#show-all')) {
      const prefix = section === 'publications' ? 'tab_pubs_' : 'tab_people_';
      const key = el.id === 'show-all' ? 'all' : slug(label);
      track(prefix + key, { ...params, ref: el.getAttribute('aria-controls') || key });
    } else if (el.matches('.socials a')) {
      track('click_social', params);
    } else if (el.matches('summary')) {
      track('toggle_biography', { expanded: !el.parentElement.open });
    } else if (el.matches('a') && !el.closest('#audience-map')) {
      track('click_cta_' + slug(location), params);
    }
    if (/^https?:/.test(href) && el.hostname !== window.location.hostname) {
      track('outbound_click', { href, host: el.hostname });
    }
  });
  document.querySelector('input[type=search]')?.addEventListener('change', event => {
    if (event.target.value.trim()) track('search_publications', { results: document.querySelectorAll('article:not([hidden])').length });
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = entry.target.id;
        track('view_section_' + slug(section), { section });
        observer.unobserve(entry.target);
      }
    });
    document.querySelectorAll('section[id], #inspect, #correct').forEach(el => observer.observe(el));
  }
})();
