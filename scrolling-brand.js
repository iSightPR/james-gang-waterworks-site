// The logo changes size without replacing the home link or navigation.
(() => {
  const css = document.createElement('style');
  css.textContent = `
    @media screen {
      [data-brand-mark] {
        transform-origin:left center!important;
        scale:var(--brand-large,1)!important;
      }
      [data-small] [data-brand-mark] { scale:var(--brand-small,1)!important }
      @media (prefers-reduced-motion: no-preference) {
        [data-brand-mark] {transition:scale .26s ease!important}
      }
      @media (prefers-reduced-motion: reduce) {
        [data-brand-mark] {transition:none!important}
      }
    }`;
  document.head.appendChild(css);
  let header, mark;
  function compact() {
    header?.toggleAttribute('data-small',window.scrollY > 24);
  }
  let resize, queued = false;
  function measure() {
    queued = false;
    if (!mark?.isConnected || !mark.offsetWidth) return;
    const h = header.getBoundingClientRect();
    const m = mark.getBoundingClientRect();
    // The scale is visual only. Base the available space on unscaled layout sizes.
    let right = Math.min(h.right,document.documentElement.clientWidth) - 10;
    let room = Math.min(m.top + m.height/2 - h.top, h.bottom - (m.top + m.height/2));
    for (const item of header.querySelectorAll('a,button,summary,[role="button"]')) {
      if (mark.contains(item) || item.contains(mark) || !item.offsetWidth) continue;
      const b = item.getBoundingClientRect();
      if (b.left > m.left && b.bottom > m.top + 2 && b.top < m.bottom - 2)
        right = Math.min(right,b.left - 12);
    }
    const limit = Math.min((right-m.left)/mark.offsetWidth, (room*2-8)/mark.offsetHeight);
    const large = Math.max(1,Math.min(1.62,limit));
    // Preserve legibility on narrow screens, even for two-line wordmarks.
    const small = Math.max(.78,Math.min(1,large*.71));
    mark.style.setProperty('--brand-large',large.toFixed(3));
    mark.style.setProperty('--brand-small',small.toFixed(3));
  }
  function schedule() {
    if (!queued) {queued=true;requestAnimationFrame(measure)}
  }

  function bind() {
    if (mark?.isConnected) return;
    mark = document.querySelector('.jgw-header .jgw-wordmark');
    if (!mark) return;
    header = mark.closest('header,nav');
    if (!header) return;
    header.dataset.brandBar = '';
    mark.dataset.brandMark = '';
    compact();
    resize?.disconnect();
    resize = new ResizeObserver(schedule);
    resize.observe(header);
    resize.observe(mark);
    measure();
    document.fonts.ready.then(schedule);
  }
  window.addEventListener('scroll',compact,{passive:true});
  window.addEventListener('pageshow',compact);
  new MutationObserver(bind).observe(document.body,{childList:true,subtree:true});
  bind();
})();
