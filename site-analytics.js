(() => {
  "use strict";

  const registration = document.currentScript;
  const productionHost = registration?.dataset.analyticsHost;
  const measurementId = registration?.dataset.measurementId;
  if (!productionHost || !/^G-[A-Z0-9]+$/.test(measurementId || "")) return;
  if (location.hostname !== productionHost && location.hostname !== `www.${productionHost}`) return;
  if (document.getElementById("isight-analytics-preference")) return;

  const key = "isight-analytics-preference";
  const disableKey = `ga-disable-${measurementId}`;
  let started = false;
  let choice;
  try {
    choice = localStorage.getItem(key);
  } catch {
    // The prompt still works for this page when storage is unavailable.
  }

  const style = document.createElement("style");
  style.textContent = [
    ".isight-analytics-panel[hidden]{display:none!important}",
    ".isight-analytics-panel{position:fixed;z-index:10000;inset:auto 1rem 1rem max(1rem,env(safe-area-inset-left));max-width:32rem;padding:1rem;background:#fff;color:#1e293b;border:1px solid #64748b;border-radius:.5rem;box-shadow:0 3px 18px #0003;font:1rem/1.45 system-ui,sans-serif}",
    ".isight-analytics-panel p{margin:0 0 .65rem}",
    ".isight-analytics-actions{display:flex;gap:.5rem;flex-wrap:wrap}",
    ".isight-analytics-panel button,.isight-analytics-settings{background:#fff;color:#1e293b;border:1px solid #475569;border-radius:.25rem;font:inherit;cursor:pointer;padding:.4rem .75rem}",
    ".isight-analytics-settings{display:block;margin:.5rem 1rem .75rem auto;font:.8rem/1.4 system-ui,sans-serif}",
    ".isight-analytics-panel a{color:#174165;text-decoration:underline}"
  ].join("");
  document.head.append(style);

  const panel = document.createElement("section");
  panel.id = key;
  panel.className = "isight-analytics-panel";
  panel.setAttribute("aria-label", "Website analytics preferences");
  panel.hidden = choice === "allow" || choice === "decline";
  panel.innerHTML = '<p><strong>Allow website analytics?</strong></p><p>We use Google Analytics to understand how people visit this site. You can change your choice anytime. <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">How Google uses this data</a></p><div class="isight-analytics-actions"><button type="button">Allow analytics</button><button type="button">Decline</button></div>';

  const settings = document.createElement("button");
  settings.type = "button";
  settings.className = "isight-analytics-settings";
  settings.textContent = "Analytics preferences";
  settings.setAttribute("aria-controls", key);
  settings.setAttribute("aria-expanded", String(!panel.hidden));
  document.body.append(panel, settings);

  const [allow, decline] = panel.querySelectorAll("button");
  settings.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    settings.setAttribute("aria-expanded", String(!panel.hidden));
    (panel.hidden ? settings : allow).focus();
  });
  allow.addEventListener("click", () => savePreference("allow"));
  decline.addEventListener("click", () => savePreference("decline"));
  if (choice === "allow") startAnalytics();

  function savePreference(value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Keep the visitor's current-page choice even without persistent storage.
    }

    if (value === "allow") {
      startAnalytics();
    } else {
      window[disableKey] = true;
      if (started) window.gtag("consent", "update", { analytics_storage: "denied" });
      clearAnalyticsCookies();
    }

    panel.hidden = true;
    settings.setAttribute("aria-expanded", "false");
    settings.focus();
  }

  function startAnalytics() {
    window[disableKey] = false;
    if (started) {
      window.gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }

    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    });
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: false
    });
    window.gtag("event", "page_view", {
      send_to: measurementId,
      page_location: location.origin + location.pathname,
      page_referrer: sanitizedReferrer()
    });

    const tag = document.createElement("script");
    tag.async = true;
    tag.referrerPolicy = "origin";
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(tag);
  }

  function sanitizedReferrer() {
    if (!document.referrer) return "";
    try {
      const url = new URL(document.referrer);
      return url.protocol === "https:" || url.protocol === "http:" ? url.origin : "";
    } catch {
      return "";
    }
  }

  function clearAnalyticsCookies() {
    const cookieNames = ["_ga", `_ga_${measurementId.slice(2)}`];
    for (const name of cookieNames) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Secure; SameSite=Lax`;
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${productionHost}; Secure; SameSite=Lax`;
    }
  }
})();
