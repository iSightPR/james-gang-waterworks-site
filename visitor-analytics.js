(() => {
  "use strict";
  const guard = fn => (...args) => {
    try { return fn(...args); } catch {}
  };

  guard(() => {
    const site = (document.currentScript.dataset.analyticsHost || "").toLowerCase().replace(/^www\./, "");
    if (!validHost(site) || !["https://" + site, "https://www." + site].includes(location.origin) ||
        window.__isightAnalytics) return;
    window.__isightAnalytics = true;

    const endpoint = "https://isight-site-analytics.mickey-1d7.workers.dev/collect";
    const key = "isight-visit";
    const timeout = 30 * 60 * 1000;
    const readSession = guard(() => JSON.parse(sessionStorage.getItem(key)));
    let session = readSession();
    let lastPath;
    let initial = true;

    function allowed() {
      const dnt = flag => /^(1|yes|true)$/i.test(flag);
      if (navigator.globalPrivacyControl || dnt(navigator.doNotTrack) || dnt(window.doNotTrack) ||
          guard(() => localStorage.getItem("isight-analytics-preference") === "decline" ||
            localStorage.getItem("viper-analytics-preference") === "reject")()) {
        session = null;
        guard(() => sessionStorage.removeItem(key))();
        return false;
      }
      return true;
    }

    const sources = new Map();
    function aliases(host, ...names) {
      for (const name of [host, ...names]) sources.set(name, host);
    }
    aliases("chatgpt.com", "chat.openai.com", "chatgpt", "openai");
    aliases("perplexity.ai", "perplexity", "www.perplexity.ai");
    aliases("gemini.google.com", "gemini", "bard.google.com");
    aliases("copilot.microsoft.com", "copilot", "copilot.com", "m365.cloud.microsoft", "copilot.cloud.microsoft");
    aliases("claude.ai", "claude");
    for (const name of ["google_ai_overview", "google_ai_mode", "google-ai", "google_ai"])
      sources.set(name, "google-ai-overview.local");

    function validHost(host) {
      return host.length <= 253 && /^[a-z]{2,63}$/.test(host.split(".").pop()) &&
        host.includes(".") && host.split(".").every(label =>
          /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
    }

    function arrival() {
      const source = new URLSearchParams(location.search).get("utm_source");
      const ai = source && sources.get(source.trim().toLowerCase());
      if (ai) return ai;
      if (!document.referrer) return "";
      const url = new URL(document.referrer);
      const host = url.hostname.toLowerCase().replace(/\.$/, "");
      const app = ["com.google.android.googlequicksearchbox", "com.openai.chatgpt"].includes(host);
      if (url.protocol === "android-app:") return app ? host : "";
      if (!["http:", "https:"].includes(url.protocol) || app || !validHost(host) ||
          host === "google-ai-overview.local" || host === site || host === "www." + site) return "";
      return host;
    }

    function deliver(body) {
      const blob = new Blob([body], {type: "text/plain"});
      if (blob.size > 2048) return;
      // Beacon inherits the page's referrer policy. Avoid policies that send full URLs.
      if (!["unsafe-url", "no-referrer-when-downgrade"].includes(document.referrerPolicy) &&
          guard(() => navigator.sendBeacon(endpoint, blob))()) return;
      fetch(endpoint, {
        method: "POST", body: blob, keepalive: true, credentials: "omit", referrerPolicy: "origin",
      }).catch(() => {});
    }

    const send = guard(event => {
      if (!allowed()) return;
      const path = location.pathname;
      if (path.length > 512 || /[@\x00-\x1f\x7f]|(?:\d[ ().+-]*){7}/.test(decodeURIComponent(path))) return;
      const now = Date.now();
      const active = session && Number.isFinite(session.last) && now >= session.last &&
        now - session.last < timeout && typeof session.referrer === "string" &&
        (!session.referrer || validHost(session.referrer));
      const navigation = initial && guard(() => performance.getEntriesByType("navigation")[0].type)();
      const incoming = initial && !(active && ["reload", "back_forward"].includes(navigation))
        ? guard(arrival)() || "" : "";
      const fresh = !active || (!!incoming && incoming !== session.referrer);
      const test = new URLSearchParams(location.search).get("analytics_test") === "1" ||
        (!fresh && session.test === true);
      session = {referrer: fresh ? incoming : session.referrer, last: now, test};
      guard(() => sessionStorage.setItem(key, JSON.stringify(session)))();
      const payload = {event, path, referrer: session.referrer, visit: event === "page_view" && fresh};
      if (session.test) payload.test = true;
      deliver(JSON.stringify(payload));
    });

    const page = guard(() => {
      if (location.pathname === lastPath) return;
      lastPath = location.pathname;
      send("page_view");
      initial = false;
    });

    const link = guard(e => {
      if (e.type === "auxclick" && e.button !== 1) return;
      const anchor = e.target.closest("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href").trim();
      if (/^tel:/i.test(href)) send("phone_click");
      else if (/^sms:/i.test(href)) send("sms_click");
      else if (/^mailto:/i.test(href)) send("email_click");
      else if (site === "psdivamade.com" &&
          new URL(href, document.baseURI).href ===
          "https://shop.psdivamade.com/#5b31caae-e981-4cdf-86f6-cf438903155b")
        send("contact_link_click");
    });

    const submit = guard(e => {
      const form = e.target;
      const label = ["id", "class", "name", "aria-label", "action", "role"]
        .map(attr => form.getAttribute(attr) || "").join(" ");
      if (/search|newsletter|subscribe|mailing.list/i.test(label) ||
          form.closest('[role="search"], search') || form.querySelector('input[type="search"]')) return;
      if (!/contact|inquir|quote|estimate|booking|request/i.test(label) &&
          !form.querySelector('textarea,input[type="tel"],[name*="message" i]') &&
          !(form.querySelector('input[type="email"]') && form.querySelector('input[name*="name" i]'))) return;
      const value = name => form.elements.namedItem(name)?.value.trim() || "";
      const validEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (site === "djjohnpiazza.com" && form.matches("form.djp-form")) {
        if (!value("names") || !validEmail(value("email")) || !value("phone") || !value("date")) return;
      } else if (site === "sagecrafthandyman.com" && form.matches("form.sagecraft-request-form")) {
        const phone = value("phone");
        const email = value("email");
        if (!value("name") || (!phone && !email) || !value("city") || !value("service") || !value("details")) return;
        if (phone && (!/^\+?[\d\s().-]+$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, "")))) return;
        if (email && !validEmail(email)) return;
      } else if (site === "djjohnpiazza.com" && form.noValidate &&
          Array.from(form.elements).some(field =>
            field.required && field.willValidate && !field.validity.valid)) return;
      send("form_submit");
    });

    window.addEventListener("storage", guard(allowed));
    document.addEventListener("click", guard(e => {
      setTimeout(guard(allowed), 0);
      link(e);
    }), true);
    document.addEventListener("auxclick", link, true);
    document.addEventListener("submit", submit, true);
    window.addEventListener("popstate", page);
    for (const method of ["pushState", "replaceState"]) {
      guard(() => {
        const original = history[method];
        history[method] = function (...args) {
          const result = Reflect.apply(original, this, args);
          page();
          return result;
        };
      })();
    }
    page();
  })();
})();
