// Standalone service pages have a simple logo and a home link.
(() => {
  const header = document.querySelector('body > header');
  const logo = header?.querySelector('a[href="/"] img');
  if (!logo) return;
  const style = document.createElement('style');
  style.textContent = `
    @media screen {
      html { overflow-anchor:none;scroll-padding-top:6.5rem }
      body > header { position:sticky;top:0;z-index:20;background:inherit }
      body > header[data-small] img { width:3.5rem }
      @media(prefers-reduced-motion:no-preference) {
        body > header img {transition:width .26s ease}
      }
    }`;
  document.head.appendChild(style);
  logo.dataset.brandMark = '';
  const update = () => header.toggleAttribute('data-small',window.scrollY>24);
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('pageshow',update);
  update();
})();
