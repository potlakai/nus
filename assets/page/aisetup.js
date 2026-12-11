/* Setup with AI (2026-12-10). One ready-made prompt per platform: copy it into Claude, ChatGPT or any AI assistant
   and it walks a person through installing Nūs, one step at a time.
   The prompts have one home, the public repo's setup/ folder (setup/windows.md and setup/macos.md, between the
   prompt:start and prompt:end marks). This section loads them from there, so the site, the README and the repo
   never hold different copies. If they cannot be loaded, the section links to them on GitHub instead.
   Usage: NusAiSetup.mount(el). Any link with data-ai-setup="win" or "mac" picks that platform here. */
(function () {
  const REPO = "https://github.com/potlakai/nus-companion";
  const RAW = window.NUS_AI_SETUP_BASE || "https://raw.githubusercontent.com/potlakai/nus-companion/main/setup/";
  const OS = {
    win: { name: "Windows", file: "windows.md" },
    mac: { name: "Mac", file: "macos.md" },
  };
  const pageOf = (k) => `${REPO}/blob/main/setup/${OS[k].file}`;

  // Which computer this is. An iPad says "MacIntel" but has a touch screen; a phone gets no guess.
  function detect() {
    const ua = navigator.userAgent || "";
    const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
    if (/iPhone|iPad|iPod|Android/i.test(ua) || (/Mac/i.test(plat) && navigator.maxTouchPoints > 1)) return null;
    if (/Mac/i.test(plat)) return "mac";
    if (/Win/i.test(plat)) return "win";
    return null;
  }

  // The prompt is the fenced block between the two marks.
  function extract(md) {
    const a = md.indexOf("<!-- prompt:start -->"), b = md.indexOf("<!-- prompt:end -->");
    if (a < 0 || b < a) return "";
    const body = md.slice(a + "<!-- prompt:start -->".length, b).trim();
    const m = /^```[a-z]*\n([\s\S]*?)\n```$/.exec(body);
    return m ? m[1].trim() : "";
  }

  const COPY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  const DONE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';

  function mount(root) {
    if (!root) return;
    const seen = detect();
    let os = seen || "win";
    const text = { win: "", mac: "" }, loading = {};

    root.innerHTML = `<div class="sec">
      <div class="head reveal"><div class="mono">Setup help</div><h2 class="serif">Need help setting up Nūs? <em>Let AI walk you through it.</em></h2>
        <p>Copy one prompt into Claude, ChatGPT or any AI assistant. It guides you through the install one step at a time, in plain words. Optional: the download steps in “The way in” work just the same.</p></div>
      <div class="box reveal">
        <div class="top">
          <div class="os" role="tablist" aria-label="Which computer are you setting up?">
            <button type="button" role="tab" id="ais-tab-win" aria-controls="ais-panel" data-os="win">Windows</button>
            <button type="button" role="tab" id="ais-tab-mac" aria-controls="ais-panel" data-os="mac">Mac</button>
          </div>
          <span class="seen"></span>
        </div>
        <div id="ais-panel" role="tabpanel">
          <ol class="how">
            <li><b>Copy the prompt</b> with the button below.</li>
            <li><b>Paste it</b> into Claude, ChatGPT or another AI assistant, and send it.</li>
            <li><b>Follow its steps.</b> Tell it what you see on your screen as you go.</li>
          </ol>
          <div class="acts">
            <button type="button" class="copy" disabled>${COPY_ICON}<span>Copy setup prompt</span></button>
            <button type="button" class="ghost" data-show aria-expanded="false">Read the prompt first</button>
            <a class="ghost" data-gh href="${pageOf(os)}" target="_blank" rel="noopener">Open it on GitHub</a>
          </div>
          <p class="status" aria-live="polite"></p>
          <p class="files"><b>Nothing to attach.</b> Everything the assistant needs is in the prompt. If you get stuck, it may ask for a screenshot of what you see, and it tells you how to take one.</p>
          <textarea readonly hidden aria-label="The setup prompt" spellcheck="false"></textarea>
        </div>
      </div>
      <p class="fine reveal">The prompts are written for Nūs 0.1.43 and send the assistant only to the official downloads. They tell it never to switch off your computer’s security. The same prompts are on <a href="${REPO}#get-it" target="_blank" rel="noopener">GitHub</a>.</p>
    </div>`;

    const tabs = [...root.querySelectorAll(".os button")];
    const copyBtn = root.querySelector(".copy"), copyLabel = copyBtn.querySelector("span");
    const status = root.querySelector(".status"), area = root.querySelector("textarea");
    const showBtn = root.querySelector("[data-show]"), gh = root.querySelector("[data-gh]"), seenEl = root.querySelector(".seen");
    let resetTimer = 0;

    function load(k) {
      if (text[k]) return Promise.resolve(text[k]);
      if (!loading[k]) {
        loading[k] = fetch(RAW + OS[k].file, { cache: "no-cache" })
          .then((r) => (r.ok ? r.text() : Promise.reject(new Error("HTTP " + r.status))))
          .then((md) => { const t = extract(md); if (!t) throw new Error("no prompt in the file"); text[k] = t; return t; })
          .catch((e) => { loading[k] = null; throw e; });
      }
      return loading[k];
    }

    function paint() {
      tabs.forEach((b) => { const on = b.dataset.os === os; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
      root.querySelector("#ais-panel").setAttribute("aria-labelledby", "ais-tab-" + os);
      seenEl.textContent = seen ? (seen === os ? `Picked for this ${OS[os].name === "Mac" ? "Mac" : "PC"}.` : `Showing the ${OS[os].name} prompt.`) : "Pick the computer you are setting up.";
      gh.href = pageOf(os);
      copyBtn.setAttribute("data-goatcounter-click", "ai-setup-copy-" + os);
      copyLabel.textContent = `Copy ${OS[os].name} setup prompt`;
      copyBtn.classList.remove("done"); copyBtn.innerHTML = COPY_ICON; copyBtn.appendChild(copyLabel);
      status.textContent = ""; status.classList.remove("err");
      area.value = text[os] || "";
      copyBtn.disabled = !text[os];
      if (!text[os]) {
        const want = os;
        load(want).then(() => { if (os === want) { area.value = text[want]; copyBtn.disabled = false; } })
          .catch(() => { if (os !== want) return; status.classList.add("err"); status.innerHTML = `The prompt did not load. <a href="${pageOf(want)}" target="_blank" rel="noopener">Open it on GitHub</a> and use the copy button there.`; });
      }
    }

    function select(k, focus) { if (!OS[k]) return; os = k; paint(); if (focus) tabs.find((b) => b.dataset.os === k).focus(); }
    tabs.forEach((b) => b.addEventListener("click", () => select(b.dataset.os)));
    root.querySelector(".os").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault(); select(os === "win" ? "mac" : "win", true);
    });

    // Copy. The text is loaded before the button is enabled, so the copy happens inside the click itself
    // (Safari refuses a copy that waits for a download first).
    async function copy() {
      const t = text[os]; if (!t) return;
      let ok = false;
      try { await navigator.clipboard.writeText(t); ok = true; } catch (_) {
        const was = area.hidden; area.hidden = false; area.focus(); area.select();
        try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
        if (was && ok) area.hidden = true;
      }
      clearTimeout(resetTimer);
      if (ok) {
        copyBtn.classList.add("done"); copyBtn.innerHTML = DONE_ICON; copyLabel.textContent = "Copied"; copyBtn.appendChild(copyLabel);
        status.classList.remove("err");
        status.textContent = "Copied. Now open Claude, ChatGPT or another AI assistant, paste it into a new chat, and send it.";
        resetTimer = setTimeout(() => { copyBtn.classList.remove("done"); copyBtn.innerHTML = COPY_ICON; copyLabel.textContent = `Copy ${OS[os].name} setup prompt`; copyBtn.appendChild(copyLabel); }, 2600);
      } else {
        area.hidden = false; showBtn.setAttribute("aria-expanded", "true"); showBtn.textContent = "Hide the prompt";
        area.focus(); area.select();
        status.classList.add("err");
        status.textContent = "This browser did not let the page copy. The prompt is selected below: press Ctrl+C (Command+C on a Mac) to copy it.";
      }
    }
    copyBtn.addEventListener("click", copy);
    showBtn.addEventListener("click", () => {
      const open = area.hidden; area.hidden = !open;
      showBtn.setAttribute("aria-expanded", String(open)); showBtn.textContent = open ? "Hide the prompt" : "Read the prompt first";
    });

    // Links elsewhere on the page (the download cards) can open this section on their platform.
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("[data-ai-setup]");
      if (a && OS[a.dataset.aiSetup]) select(a.dataset.aiSetup);
    });
    if (/^#ai-setup-(win|mac)$/.test(location.hash)) select(location.hash.slice(10));

    paint();
    // Load the other platform's prompt too, once the page is idle, so a switch copies at once.
    const later = window.requestIdleCallback || ((f) => setTimeout(f, 1500));
    later(() => { load("win").catch(() => {}); load("mac").catch(() => {}); });

    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.1 });
    root.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  }

  window.NusAiSetup = { mount, detect, extract };
})();
