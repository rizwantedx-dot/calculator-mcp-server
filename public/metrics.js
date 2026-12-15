(() => {
  if (
    navigator.globalPrivacyControl ||
    navigator.doNotTrack === "1" ||
    location.pathname === "/playground"
  )
    return;
  const page = location.pathname,
    device = innerWidth < 768 ? "mobile" : "desktop";
  const tool = page.startsWith("/tools/")
    ? page.split("/")[2].replaceAll("-", "_")
    : "none";
  const id = "G-ZMLJBL1046",
    choice = "calculator-analytics";
  let enabled = false;
  function tag() {
    window.dataLayer.push(arguments);
  }
  function enable() {
    if (enabled || location.origin !== "https://calculatormcp.store") return;
    enabled = true;
    window.dataLayer = window.dataLayer || [];
    tag("js", new Date());
    tag("config", id, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + page,
      page_referrer: /^https?:/.test(document.referrer)
        ? new URL(document.referrer).origin
        : "",
    });
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(script);
  }
  function preferences() {
    if (document.querySelector(".analytics-choice")) return;
    const panel = document.createElement("aside");
    panel.className = "analytics-choice";
    panel.textContent = "Allow Google Analytics cookies? ";
    for (const [value, label] of [
      ["no", "Decline"],
      ["yes", "Allow"],
    ]) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => {
        try {
          localStorage.setItem(choice, value);
        } catch {}
        panel.remove();
        if (value === "yes" && !enabled) {
          enable();
          if (enabled) tag("event", "page_view", { calc_item: tool });
        }
        if (value === "no" && enabled) {
          window["ga-disable-" + id] = true;
          enabled = false;
          for (const part of document.cookie.split(";")) {
            const name = part.trim().split("=")[0];
            if (name === "_ga" || name === "_ga_" + id.slice(2))
              for (const suffix of ["", "; Domain=" + location.hostname])
                document.cookie = name + "=; Max-Age=0; Path=/" + suffix;
          }
          location.reload();
        }
      };
      panel.append(b);
    }
    if (
      document.querySelector(".workbench") &&
      !document.querySelector("#change-analytics")
    )
      document.querySelector(".mast").after(panel);
    else document.body.append(panel);
  }
  document
    .getElementById("change-analytics")
    ?.addEventListener("click", preferences);
  try {
    const saved = localStorage.getItem(choice);
    if (saved === "yes") enable();
    else if (!saved && location.origin === "https://calculatormcp.store")
      preferences();
  } catch {}
  const emit = (event, label = "none") => {
    const body = { page, event, label, device };
    if (enabled)
      tag("event", event, { calc_item: label, screen_group: device });
    fetch("/events", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
    }).catch(() => {});
  };
  const client = () =>
    document
      .querySelector('#clients [aria-pressed="true"]')
      ?.getAttribute("aria-controls") || "none";
  let active = tool;
  window.addEventListener("calculator-event", (e) =>
    emit(e.detail.action, e.detail.label || client()),
  );
  document.addEventListener(
    "click",
    (e) => {
      const a = e.target.closest("a,button");
      if (!a) return;
      const card = a.closest(".directory article")?.id || tool;
      if (a.closest("#clients"))
        return emit("client_selected", a.getAttribute("aria-controls"));
      if (a.closest("#filters"))
        return emit("filter_used", a.textContent.toLowerCase());
      if (a.dataset.example) {
        active = card;
        return emit("prompt_open", card);
      }
      if (a.dataset.install || a.id === "vscode" || a.id === "install-cursor")
        return emit("install_click", a.dataset.install || client());
      if (a.id === "check-connection") return emit("server_test", client());
      if (a.closest(".mini")) return emit("calculate_click", tool);
      if (!a.href) return;
      const u = new URL(a.href);
      if (a.classList.contains("open") || u.searchParams.has("utm_campaign"))
        return emit("tool_open", card);
      if (u.hostname === "github.com") return emit("github_click");
      if (u.hostname === "glama.ai") return emit("glama_click");
      if (u.origin !== location.origin) return;
      if (u.pathname.startsWith("/tools/"))
        return emit(
          "tool_method",
          u.pathname.split("/")[2].replaceAll("-", "_"),
        );
      if (u.hash.startsWith("#connect"))
        return emit("connect_click", u.hash.slice(9) || tool);
      if (a.hasAttribute("download"))
        return emit(
          "download",
          u.pathname.endsWith(".csv") ? "csv" : "javascript",
        );
      const doc = {
        "/agents.json": "catalog",
        "/llms.txt": "llms",
        "/openapi.json": "openapi",
      }[u.pathname];
      if (doc) return emit("docs_open", doc);
      if (a.classList.contains("story")) emit("guide_open");
    },
    true,
  );
  document.addEventListener(
    "toggle",
    (e) => {
      if (e.target.open && e.target.closest("#help")) emit("faq_open");
    },
    true,
  );
  document
    .getElementById("salary")
    ?.addEventListener("change", () => emit("salary_changed"));
  let timer;
  document.getElementById("search")?.addEventListener("input", (e) => {
    clearTimeout(timer);
    if (e.target.value.trim())
      timer = setTimeout(
        () =>
          emit(
            document.getElementById("empty").hidden
              ? "search_results"
              : "search_empty",
          ),
        700,
      );
  });
  const levels = new Set([50, 90]);
  window.addEventListener(
    "scroll",
    () => {
      for (const n of levels)
        if (
          (scrollY + innerHeight) * 100 >=
          document.documentElement.scrollHeight * n
        ) {
          emit(n === 50 ? "read_half" : "read_end", tool);
          levels.delete(n);
        }
    },
    { passive: true },
  );
  document.addEventListener("calculator-copy", (e) =>
    emit(
      e.detail.action,
      e.detail.label || (e.detail.action === "copy_prompt" ? active : client()),
    ),
  );
  emit("page_view", tool);
})();
