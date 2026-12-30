(() => {
  const mobile = matchMedia("(max-width: 767px)");
  const call = document.createElement("a");
  call.className = "mobile-call";
  call.href = "tel:+15204149229";
  call.setAttribute("aria-label", "Call (520) 414-9229");
  call.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 3h5l2 5-3 3a17 17 0 0 0 6 6l3-3 5 2v5C11 22 2 13 3 3Z"/>
    </svg>Call (520) 414-9229`;
  document.body.append(call);

  function update() {
    if (!mobile.matches) return;
    const panel = document.querySelector(
      ".isight-analytics-panel:not([hidden]), .refero-mobile-panel, dialog[open], [role=dialog]:not([hidden])"
    );
    // offsetTop ignores the translation, so the video cannot cause flicker.
    const video = document.querySelector(".prospect-film-control")?.getBoundingClientRect();
    const top = call.offsetTop;
    const lift = video && video.bottom > top - 8 && video.top < top + call.offsetHeight + 8
      ? top + call.offsetHeight - video.top + 8 : 0;
    call.style.transform = lift ? `translateY(-${lift}px)` : "";
    const pill = call.getBoundingClientRect();
    const controls = document.querySelectorAll(
      "form, .prospect-brief-review, .jgw-hero-lower a, .isight-analytics-settings, footer a, .agency-credit a, .review-button, .review-button ~ img"
    );
    const blocked = panel || Array.from(controls).some(control => {
      const rect = control.getBoundingClientRect();
      return rect.bottom >= pill.top - 8 && rect.top <= pill.bottom + 8 &&
        rect.right >= pill.left - 8 && rect.left <= pill.right + 8;
    });
    // Keep the pill measurable while hidden so it can reappear after scrolling.
    const visibility = blocked ? "hidden" : "visible";
    if (call.style.visibility !== visibility) call.style.visibility = visibility;
  }

  new MutationObserver(update).observe(document.body, {
    subtree: true, childList: true, attributeFilter: ["hidden", "open", "aria-expanded"]
  });
  new ResizeObserver(update).observe(document.body);
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
