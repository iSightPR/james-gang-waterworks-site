(() => {
  const year = document.getElementById("copyright-year");
  function updateYear() {
    const now = new Date();
    year.textContent = String(now.getFullYear());
    // Keep tabs left open over New Year's Eve current at local midnight.
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setTimeout(updateYear, midnight - now);
  }
  updateYear();
})();
