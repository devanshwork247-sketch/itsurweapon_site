/* ==========================================================================
   itsurweapon — Exact Interactive Tool Window Replicas (Hover + Click + Settings)
   ========================================================================== */
(function () {
  "use strict";

  const activeToolBtns = Array.from(document.querySelectorAll("[data-switch-tool]"));
  const svchostWin = document.getElementById("win-svchost");
  const svcweaponWin = document.getElementById("win-svcweapon");
  const hiddenBanner = document.getElementById("hidden-banner");
  const hiddenTitle = document.getElementById("hidden-title");
  const restoreBtn = document.getElementById("restore-win-btn");
  const resetWinBtn = document.getElementById("stage-reset-btn");
  const sizeBadge = document.getElementById("stage-size-badge");
  const stageCanvas = document.getElementById("stage-canvas");

  const inspectorTag = document.getElementById("inspector-tag");
  const inspectorTitle = document.getElementById("inspector-title");
  const inspectorBody = document.getElementById("inspector-body");
  const hoverTooltip = document.getElementById("hover-tooltip");

  let activeTool = "svchost";

  function explain(tag, title, body) {
    if (inspectorTag) inspectorTag.textContent = tag;
    if (inspectorTitle) inspectorTitle.textContent = title;
    if (inspectorBody) inspectorBody.textContent = body;
  }

  function showTooltip(el, clientX, clientY) {
    if (!hoverTooltip || !el) return;
    const title = el.getAttribute("data-tip-title");
    const body = el.getAttribute("data-tip-body");
    if (!title || !body) return;

    hoverTooltip.innerHTML = "";
    const strong = document.createElement("strong");
    strong.textContent = title;
    const span = document.createElement("span");
    span.textContent = body;
    hoverTooltip.appendChild(strong);
    hoverTooltip.appendChild(span);

    const pad = 14;
    const rect = el.getBoundingClientRect();
    let x = (typeof clientX === "number" && clientX > 0) ? clientX + pad : rect.left;
    let y = (typeof clientY === "number" && clientY > 0) ? clientY + pad : rect.bottom + 8;

    hoverTooltip.classList.add("is-visible");
    const tw = hoverTooltip.offsetWidth || 260;
    const th = hoverTooltip.offsetHeight || 70;

    if (x + tw > window.innerWidth - 12) x = Math.max(12, window.innerWidth - tw - 12);
    if (y + th > window.innerHeight - 12) y = Math.max(12, rect.top - th - 10);

    hoverTooltip.style.left = x + "px";
    hoverTooltip.style.top = y + "px";
  }

  function hideTooltip() {
    if (hoverTooltip) hoverTooltip.classList.remove("is-visible");
  }

  // Unified Hover + Click + Focus explanation handler across BOTH tool windows
  function bindHoverAndClickExplanations(container) {
    if (!container) return;

    container.addEventListener("mouseover", (e) => {
      const target = e.target.closest("[data-tip-title]");
      if (!target || !container.contains(target)) {
        hideTooltip();
        return;
      }
      const group = target.getAttribute("data-tip-group") || "Tool Control";
      const title = target.getAttribute("data-tip-title");
      const body = target.getAttribute("data-tip-body");
      explain(group, title, body);
      showTooltip(target, e.clientX, e.clientY);
    });

    container.addEventListener("mousemove", (e) => {
      const target = e.target.closest("[data-tip-title]");
      if (!target || !container.contains(target)) {
        hideTooltip();
        return;
      }
      showTooltip(target, e.clientX, e.clientY);
    });

    container.addEventListener("mouseleave", hideTooltip);

    container.addEventListener("focusin", (e) => {
      const target = e.target.closest("[data-tip-title]");
      if (!target) return;
      explain(
        target.getAttribute("data-tip-group") || "Tool Control",
        target.getAttribute("data-tip-title"),
        target.getAttribute("data-tip-body")
      );
    });

    container.addEventListener("click", (e) => {
      const target = e.target.closest("[data-tip-title]");
      if (!target) return;
      explain(
        target.getAttribute("data-tip-group") || "Tool Control",
        target.getAttribute("data-tip-title"),
        target.getAttribute("data-tip-body")
      );
    });
  }

  bindHoverAndClickExplanations(svchostWin);
  bindHoverAndClickExplanations(svcweaponWin);

  function getActiveWin() {
    return activeTool === "svchost" ? svchostWin : svcweaponWin;
  }

  function updateSizeBadge() {
    const win = getActiveWin();
    if (!win || !sizeBadge) return;
    const w = Math.round(win.offsetWidth);
    const h = Math.round(win.offsetHeight);
    sizeBadge.textContent = (activeTool === "svchost" ? "svc host" : "svc weapon") + " · " + w + " × " + h + " px";
  }

  function switchTool(toolName) {
    activeTool = toolName === "svcweapon" ? "svcweapon" : "svchost";
    if (hiddenBanner) hiddenBanner.hidden = true;
    hideTooltip();

    activeToolBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-switch-tool") === activeTool);
    });

    if (svchostWin) svchostWin.hidden = activeTool !== "svchost";
    if (svcweaponWin) svcweaponWin.hidden = activeTool !== "svcweapon";

    updateSizeBadge();

    if (activeTool === "svchost") {
      explain(
        "svc host · Exam Specific",
        "Hover or click any button",
        "You are viewing svc host (fully exam specific). Hover or click any header button, sidebar tool, or Settings gear to see what it does, or drag the title bar & borders to move/resize."
      );
    } else {
      explain(
        "svc weapon · Interview & Exam",
        "Hover or click any button",
        "You are viewing svc weapon (interview & exam specific). Hover or click any AI selector, audio control, subtitle arrow, or Settings gear to see what it does."
      );
    }
  }

  activeToolBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchTool(btn.getAttribute("data-switch-tool")));
  });

  document.querySelectorAll("[data-jump-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTool(btn.getAttribute("data-jump-tool"));
      const el = document.getElementById("interactive");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  function hideCurrentWindow(reasonTitle, reasonBody) {
    hideTooltip();
    if (svchostWin) svchostWin.hidden = true;
    if (svcweaponWin) svcweaponWin.hidden = true;
    if (hiddenBanner) hiddenBanner.hidden = false;
    if (hiddenTitle) hiddenTitle.textContent = (activeTool === "svchost" ? "svc host" : "svc weapon") + " is hidden";
    explain(activeTool === "svchost" ? "svc host" : "svc weapon", reasonTitle, reasonBody);
  }

  if (restoreBtn) {
    restoreBtn.addEventListener("click", () => {
      switchTool(activeTool);
    });
  }

  // ========================================================================
  // Drag-to-Move & Drag-to-Resize on Both Windows
  // ========================================================================
  function setupDragAndResize(winEl, headerEl, minW, minH) {
    if (!winEl || !headerEl || !stageCanvas) return;

    let mode = null;
    let startX = 0;
    let startY = 0;
    let startW = 0;
    let startH = 0;
    let startTx = 0;
    let startTy = 0;

    function getTransformXY() {
      return {
        tx: parseFloat(winEl.dataset.tx || "0"),
        ty: parseFloat(winEl.dataset.ty || "0")
      };
    }

    function setTransformXY(x, y) {
      winEl.dataset.tx = String(x);
      winEl.dataset.ty = String(y);
      winEl.style.transform = "translate(" + x + "px, " + y + "px)";
    }

    headerEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, input, select, textarea")) return;
      mode = "move";
      startX = e.clientX;
      startY = e.clientY;
      const t = getTransformXY();
      startTx = t.tx;
      startTy = t.ty;
      headerEl.setPointerCapture(e.pointerId);
    });

    winEl.querySelectorAll("[data-resize]").forEach((handle) => {
      handle.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        mode = handle.getAttribute("data-resize");
        startX = e.clientX;
        startY = e.clientY;
        startW = winEl.offsetWidth;
        startH = winEl.offsetHeight;
        const t = getTransformXY();
        startTx = t.tx;
        startTy = t.ty;
        handle.setPointerCapture(e.pointerId);
      });
    });

    window.addEventListener("pointermove", (e) => {
      if (!mode) return;
      hideTooltip();
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const maxW = Math.max(minW, stageCanvas.clientWidth - 28);
      const maxH = Math.max(minH, stageCanvas.clientHeight - 48);

      if (mode === "move") {
        const nx = Math.max(-160, Math.min(160, startTx + dx));
        const ny = Math.max(-60, Math.min(60, startTy + dy));
        setTransformXY(nx, ny);
        explain(
          activeTool === "svchost" ? "svc host · Window" : "svc weapon · Window",
          "Moving Overlay Window",
          "You can drag the title bar to position the overlay anywhere on top of your exam or interview window."
        );
        return;
      }

      if (mode === "r" || mode === "br") {
        winEl.style.width = Math.max(minW, Math.min(maxW, startW + dx)) + "px";
      }
      if (mode === "l") {
        winEl.style.width = Math.max(minW, Math.min(maxW, startW - dx)) + "px";
      }
      if (mode === "b" || mode === "br") {
        winEl.style.height = Math.max(minH, Math.min(maxH, startH + dy)) + "px";
      }

      updateSizeBadge();
      explain(
        activeTool === "svchost" ? "svc host · Resize" : "svc weapon · Resize",
        "Resized Window (" + Math.round(winEl.offsetWidth) + " × " + Math.round(winEl.offsetHeight) + " px)",
        "Dragging any edge or the bottom-right corner resizes the window smoothly while keeping all controls aligned."
      );
    });

    window.addEventListener("pointerup", () => {
      mode = null;
    });
  }

  setupDragAndResize(svchostWin, document.getElementById("sv-header"), 560, 390);
  setupDragAndResize(svcweaponWin, document.getElementById("sw-header"), 440, 400);

  // ========================================================================
  // svc host Interactive State (Browser, Auto-Typer, Settings)
  // ========================================================================
  if (svchostWin) {
    let svOpacity = 1.0;
    let svTypingMode = false;
    let svSettingsOpen = false;
    let svTopMost = true;
    let svTimer = null;
    let svTypeIdx = 0;
    let svPaused = false;

    const svPageGoogle = document.getElementById("sv-page-google");
    const svPageChatGPT = document.getElementById("sv-page-chatgpt");
    const svPageDeepSeek = document.getElementById("sv-page-deepseek");
    const svFlash = document.getElementById("sv-flash");
    const svMainBody = document.getElementById("sv-main-body");
    const svSettingsView = document.getElementById("sv-settings-view");
    const svHeaderTitle = document.getElementById("sv-hdr-title");
    const svLeftBtns = document.getElementById("sv-left-btns");
    const svTypeBtn = document.getElementById("sv-type-btn");
    const svSettingsBtn = document.getElementById("sv-settings-btn");
    const svTextarea = document.getElementById("sv-textarea");
    const svWpmSlider = document.getElementById("sv-wpm-slider");
    const svWpmLabel = document.getElementById("sv-wpm-label");
    const svPauseBtn = document.getElementById("sv-pause-btn");
    const svOpSlider = document.getElementById("sv-op-slider");
    const svOpPct = document.getElementById("sv-op-pct");
    const svTopMostBtn = document.getElementById("sv-topmost-btn");

    const SAMPLE_ANSWER = "Time complexity is O(n log n) because each merge step scans n elements across log n recursive levels.";

    function setSvOpacity(alpha) {
      svOpacity = Math.max(0.3, Math.min(1.0, alpha));
      svchostWin.style.opacity = String(svOpacity);
      const pct = Math.round(svOpacity * 100);
      if (svOpSlider) svOpSlider.value = String(pct);
      if (svOpPct) svOpPct.textContent = pct + "%";
    }

    function setSvSite(site) {
      if (svPageGoogle) svPageGoogle.hidden = site !== "google";
      if (svPageChatGPT) svPageChatGPT.hidden = site !== "chatgpt";
      if (svPageDeepSeek) svPageDeepSeek.hidden = site !== "deepseek";
    }

    function toggleSvSettings(open) {
      svSettingsOpen = open;
      if (svMainBody) svMainBody.hidden = open;
      if (svSettingsView) svSettingsView.hidden = !open;
      if (svLeftBtns) svLeftBtns.hidden = open;
      if (svTypeBtn) svTypeBtn.hidden = open;
      if (svSettingsBtn) svSettingsBtn.classList.toggle("is-on", open);
      if (svHeaderTitle) svHeaderTitle.textContent = open ? "svchost  |  Settings" : "svchost  |  Service Host";
    }

    function stopSvTyping() {
      window.clearTimeout(svTimer);
      svTimer = null;
    }

    function runSvAutoType() {
      stopSvTyping();
      if (!svTextarea) return;
      const source = svTextarea.value.trim() ? svTextarea.value : SAMPLE_ANSWER;
      if (svTypeIdx === 0) svTextarea.value = "";
      const wpm = svWpmSlider ? parseInt(svWpmSlider.value, 10) : 60;
      const delay = Math.max(18, Math.round(6000 / Math.max(10, wpm * 1.4)));

      function tick() {
        if (svPaused || svTypeIdx >= source.length) {
          stopSvTyping();
          return;
        }
        svTextarea.value += source.charAt(svTypeIdx);
        svTypeIdx += 1;
        svTimer = window.setTimeout(tick, delay);
      }
      tick();
    }

    svchostWin.addEventListener("click", (e) => {
      const hkBtn = e.target.closest("[data-sv-hk]");
      if (hkBtn) {
        const waiting = !hkBtn.classList.contains("is-waiting");
        svchostWin.querySelectorAll("[data-sv-hk]").forEach((b) => {
          b.classList.remove("is-waiting");
          b.textContent = "Change";
        });
        if (waiting) {
          hkBtn.classList.add("is-waiting");
          hkBtn.textContent = "Press key";
        }
        return;
      }

      const btn = e.target.closest("[data-sv-act]");
      if (!btn) return;
      const act = btn.getAttribute("data-sv-act");

      if (act === "snap") {
        if (svFlash) {
          svFlash.classList.add("is-active");
          window.setTimeout(() => svFlash.classList.remove("is-active"), 220);
        }
      } else if (act === "ocr") {
        if (svTextarea) svTextarea.value = "Q: Explain the difference between stack and heap memory allocation.";
      } else if (act === "home" || act === "site-google") {
        setSvSite("google");
      } else if (act === "site-chatgpt") {
        setSvSite("chatgpt");
      } else if (act === "site-deepseek") {
        setSvSite("deepseek");
      } else if (act === "type") {
        svTypingMode = !svTypingMode;
        if (svTypeBtn) {
          svTypeBtn.textContent = svTypingMode ? "Type: ON" : "Type: OFF";
          svTypeBtn.classList.toggle("is-on", svTypingMode);
        }
      } else if (act === "op-down") {
        setSvOpacity(svOpacity - 0.1);
      } else if (act === "op-up") {
        setSvOpacity(svOpacity + 0.1);
      } else if (act === "settings") {
        toggleSvSettings(!svSettingsOpen);
      } else if (act === "hide") {
        hideCurrentWindow("Hide", "Instantly hides svc host from screen while keeping your session and auto-typer intact.");
      } else if (act === "close") {
        hideCurrentWindow("X (Close)", "Cleanly exits the svc host overlay process.");
      } else if (act === "copy") {
        if (svTextarea && !svTextarea.value) svTextarea.value = SAMPLE_ANSWER;
      } else if (act === "paste") {
        if (svTextarea) svTextarea.value = SAMPLE_ANSWER;
      } else if (act === "start") {
        svPaused = false;
        svTypeIdx = 0;
        if (svPauseBtn) svPauseBtn.textContent = "Pause";
        runSvAutoType();
      } else if (act === "pause") {
        svPaused = !svPaused;
        if (svPauseBtn) svPauseBtn.textContent = svPaused ? "Resume" : "Pause";
        if (!svPaused) runSvAutoType();
      } else if (act === "stop") {
        stopSvTyping();
        svPaused = false;
        svTypeIdx = 0;
        if (svPauseBtn) svPauseBtn.textContent = "Pause";
      } else if (act === "reset") {
        stopSvTyping();
        svPaused = false;
        svTypeIdx = 0;
        if (svPauseBtn) svPauseBtn.textContent = "Pause";
        if (svTextarea) svTextarea.value = "";
      } else if (act === "settings-back") {
        toggleSvSettings(false);
      } else if (act === "topmost") {
        svTopMost = !svTopMost;
        if (svTopMostBtn) {
          svTopMostBtn.textContent = svTopMost ? "ON" : "OFF";
          svTopMostBtn.classList.toggle("is-on", svTopMost);
        }
      }
    });

    if (svWpmSlider && svWpmLabel) {
      svWpmSlider.addEventListener("input", () => {
        svWpmLabel.textContent = svWpmSlider.value + " WPM";
        explain("svc host · Auto-Typer", "WPM Speed Slider (" + svWpmSlider.value + " WPM)", "Adjusts typing speed between 10 and 200 WPM so auto-typed answers match natural human speed.");
      });
    }

    if (svOpSlider) {
      svOpSlider.addEventListener("input", () => {
        setSvOpacity(parseInt(svOpSlider.value, 10) / 100);
        explain("svc host · Settings", "Window Opacity (" + svOpSlider.value + "%)", "Adjusts window transparency from 30% to 100%.");
      });
    }

    svchostWin.querySelectorAll("[data-sv-color]").forEach((sw) => {
      sw.addEventListener("click", () => {
        svchostWin.querySelectorAll("[data-sv-color]").forEach((s) => s.classList.remove("is-selected"));
        sw.classList.add("is-selected");
        svchostWin.style.setProperty("--sv-accent", sw.getAttribute("data-sv-color"));
      });
    });
  }

  // ========================================================================
  // svc weapon Interactive State (Interview, Browser, Settings)
  // ========================================================================
  if (svcweaponWin) {
    let swMode = "interview";
    let swSettingsOpen = false;
    let swListening = false;
    let swHasShot = false;

    const swMainView = document.getElementById("sw-main-view");
    const swSettingsView = document.getElementById("sw-settings-view");
    const swInterviewControls = document.getElementById("sw-interview-controls");
    const swNavMid = document.getElementById("sw-nav-mid");
    const swSettingsBtn = document.getElementById("sw-settings-btn");
    const swAiBrand = document.getElementById("sw-ai-brand");
    const swAiHeading = document.getElementById("sw-ai-heading");
    const swAiPh = document.getElementById("sw-ai-ph");
    const swAiSuggestions = document.getElementById("sw-ai-suggestions");
    const swPasteBanner = document.getElementById("sw-paste-banner");
    const swStatusDot = document.getElementById("sw-status-dot");
    const swStatusTxt = document.getElementById("sw-status-txt");
    const swListenBtn = document.getElementById("sw-listen-btn");
    const swSubInput = document.getElementById("sw-sub-input");
    const swBackBtn = document.getElementById("sw-back-btn");
    const swOpSlider = document.getElementById("sw-op-slider");
    const swOpVal = document.getElementById("sw-op-val");
    const swHueWheel = document.getElementById("sw-hue-wheel");
    const swGroqInput = document.getElementById("sw-groq-input");
    const swOpenAiInput = document.getElementById("sw-openai-input");
    const swDgInput = document.getElementById("sw-dg-input");
    const swGemInput = document.getElementById("sw-gem-input");
    const swLangInput = document.getElementById("sw-lang-input");
    const swSttStatus = document.getElementById("sw-stt-status");
    const swSettingsScroll = document.getElementById("sw-settings-scroll");
    const swSttBox = document.getElementById("sw-stt-box");
    const swSttJump = document.getElementById("sw-stt-jump");

    const SW_SITES = {
      ChatGPT: {
        heading: "What's on the agenda today?",
        ph: "Ask ChatGPT",
        chips: ["Create an image or sticker", "Write or edit", "Search the web"]
      },
      Grok: {
        heading: "Ask Grok anything.",
        ph: "What do you want to know?",
        chips: ["Explain architecture tradeoffs", "Analyze attached screenshot", "Debug live code"]
      },
      Gemini: {
        heading: "Hello, how can I help?",
        ph: "Enter a prompt here",
        chips: ["Break down interview question", "Write clean implementation", "Summarize call prompt"]
      },
      DeepSeek: {
        heading: "Hi, I'm DeepSeek.",
        ph: "Message DeepSeek",
        chips: ["Solve algorithmic problem", "Optimize SQL & backend", "Trace complexity step-by-step"]
      },
      Google: {
        heading: "Google",
        ph: "Search Google or type a URL",
        chips: ["Search documentation", "Quick syntax reference", "System design lookup"]
      }
    };

    function setSwSuggestions(items) {
      if (!swAiSuggestions) return;
      swAiSuggestions.replaceChildren();
      items.forEach((txt) => {
        const div = document.createElement("div");
        div.className = "sw-gpt-item";
        div.textContent = txt;
        swAiSuggestions.appendChild(div);
      });
    }

    function updateSwModeUI() {
      if (swInterviewControls) swInterviewControls.hidden = swMode !== "interview";
      if (swBackBtn) swBackBtn.textContent = swMode === "browser" ? "BACK TO BROWSER" : "BACK TO INTERVIEW";
      if (swPasteBanner) swPasteBanner.hidden = !(swMode === "browser" && swHasShot);
    }

    function toggleSwSettings(open) {
      swSettingsOpen = open;
      if (swMainView) swMainView.hidden = open;
      if (swSettingsView) swSettingsView.hidden = !open;
      if (swNavMid) swNavMid.hidden = open;
      if (swSettingsBtn) swSettingsBtn.classList.toggle("is-active", open);
    }

    svcweaponWin.addEventListener("click", (e) => {
      const aiBtn = e.target.closest("[data-sw-ai]");
      if (aiBtn) {
        svcweaponWin.querySelectorAll("[data-sw-ai]").forEach((b) => b.classList.remove("is-active"));
        aiBtn.classList.add("is-active");
        const name = aiBtn.getAttribute("data-sw-ai");
        const info = SW_SITES[name] || SW_SITES.ChatGPT;
        if (swAiBrand) swAiBrand.textContent = name;
        if (swAiHeading) swAiHeading.textContent = info.heading;
        if (swAiPh) swAiPh.textContent = info.ph;
        setSwSuggestions(info.chips);
        return;
      }

      const chk = e.target.closest("[data-sw-chk]");
      if (chk) {
        const box = chk.querySelector(".sw-neon-box");
        if (box) {
          const on = !box.classList.contains("is-checked");
          box.classList.toggle("is-checked", on);
          box.textContent = on ? "✓" : "";
        }
        return;
      }

      const hk = e.target.closest("[data-sw-hk]");
      if (hk) {
        hk.textContent = hk.textContent === "..." ? "/" : "...";
        return;
      }

      const sttProv = e.target.closest("[data-sw-stt-primary]");
      if (sttProv) {
        const provLabel = sttProv.getAttribute("data-sw-stt-primary");
        if (swSttStatus) swSttStatus.textContent = "Status: Primary STT set to " + provLabel.toUpperCase() + " (4-way failover active)";
        return;
      }

      const sttLang = e.target.closest("[data-sw-stt-lang]");
      if (sttLang) {
        const code = sttLang.getAttribute("data-sw-stt-lang");
        if (swLangInput) swLangInput.value = code;
        if (swSttStatus) swSttStatus.textContent = "Status: Subtitle language set to " + code;
        return;
      }

      const sttVad = e.target.closest("[data-sw-stt-vad]");
      if (sttVad) {
        const vad = sttVad.getAttribute("data-sw-stt-vad");
        if (swSttStatus) swSttStatus.textContent = "Status: Voice capture mode set to " + vad;
        return;
      }

      const btn = e.target.closest("[data-sw-act]");
      if (!btn) return;
      const act = btn.getAttribute("data-sw-act");

      if (act === "cap") {
        swHasShot = true;
        updateSwModeUI();
        if (swAiPh) swAiPh.textContent = "Screenshot attached — ask a follow-up prompt";
      } else if (act === "settings") {
        toggleSwSettings(!swSettingsOpen);
      } else if (act === "close") {
        hideCurrentWindow("Close (⊗)", "Cleanly exits svc weapon. Click Restore Window below to continue previewing.");
      } else if (act === "listen") {
        swListening = !swListening;
        if (swListenBtn) {
          swListenBtn.textContent = swListening ? "Listen: ON" : "Listen: OFF";
          swListenBtn.classList.toggle("is-listening", swListening);
        }
        if (swStatusDot) swStatusDot.classList.toggle("is-paused", !swListening);
        if (swStatusTxt) swStatusTxt.textContent = swListening ? "Listening: Speaker / Call" : "Listening paused";
        if (swListening && swSubInput && !swSubInput.value.trim()) {
          swSubInput.value = "Explain how you would scale a real-time notification system.";
        }
      } else if (act === "sub-copy") {
        if (swSubInput && swSubInput.value.trim() && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(swSubInput.value).catch(() => {});
        }
      } else if (act === "sub-clear") {
        if (swSubInput) swSubInput.value = "";
      } else if (act === "sub-send") {
        const q = swSubInput && swSubInput.value.trim() ? swSubInput.value.trim() : "Explain how you would scale a real-time notification system.";
        if (swAiHeading) swAiHeading.textContent = "Prompt sent: \"" + q.slice(0, 48) + (q.length > 48 ? "..." : "") + "\"";
        if (swSubInput) swSubInput.value = "";
      } else if (act === "paste-shot") {
        if (swAiHeading) swAiHeading.textContent = "Screenshot pasted into page prompt";
        swHasShot = false;
        updateSwModeUI();
      } else if (act === "mode-interview") {
        swMode = "interview";
        updateSwModeUI();
      } else if (act === "mode-browser") {
        swMode = "browser";
        updateSwModeUI();
      } else if (act === "api-paste-groq") {
        if (swGroqInput) swGroqInput.value = "gsk_demo_live_whisper_key";
        if (swSttStatus) swSttStatus.textContent = "Status: Groq Whisper key ready";
      } else if (act === "api-clear-groq") {
        if (swGroqInput) swGroqInput.value = "";
        if (swSttStatus) swSttStatus.textContent = "Status: Groq key cleared";
      } else if (act === "api-paste-openai") {
        if (swOpenAiInput) swOpenAiInput.value = "sk-demo-whisper-fallback";
        if (swSttStatus) swSttStatus.textContent = "Status: OpenAI fallback key ready";
      } else if (act === "api-clear-openai") {
        if (swOpenAiInput) swOpenAiInput.value = "";
        if (swSttStatus) swSttStatus.textContent = "Status: OpenAI key cleared";
      } else if (act === "api-paste-dg") {
        if (swDgInput) swDgInput.value = "dg_demo_200free_failover";
        if (swSttStatus) swSttStatus.textContent = "Status: Deepgram failover key ready";
      } else if (act === "api-clear-dg") {
        if (swDgInput) swDgInput.value = "";
        if (swSttStatus) swSttStatus.textContent = "Status: Deepgram key cleared";
      } else if (act === "api-paste-gem") {
        if (swGemInput) swGemInput.value = "AIzaDemoFreeTierGeminiKey";
        if (swSttStatus) swSttStatus.textContent = "Status: Gemini failover key ready";
      } else if (act === "api-clear-gem") {
        if (swGemInput) swGemInput.value = "";
        if (swSttStatus) swSttStatus.textContent = "Status: Gemini key cleared";
      } else if (act === "api-link-groq") {
        if (swSttStatus) swSttStatus.textContent = "Opens https://console.groq.com/keys in system browser";
      } else if (act === "api-link-openai") {
        if (swSttStatus) swSttStatus.textContent = "Opens https://platform.openai.com/api-keys in system browser";
      } else if (act === "api-link-dg") {
        if (swSttStatus) swSttStatus.textContent = "Opens https://console.deepgram.com/ ($200 free credit)";
      } else if (act === "api-link-gem") {
        if (swSttStatus) swSttStatus.textContent = "Opens https://aistudio.google.com/apikey (Free tier)";
      } else if (act === "jump-stt") {
        if (swSettingsScroll) {
          const atBottom = swSettingsScroll.scrollTop > 160;
          if (atBottom) {
            swSettingsScroll.scrollTo({ top: 0, behavior: "smooth" });
          } else if (swSttBox) {
            swSettingsScroll.scrollTo({ top: swSttBox.offsetTop - 4, behavior: "smooth" });
          }
        }
      } else if (act === "back-main") {
        toggleSwSettings(false);
      }
    });

    if (swSettingsScroll && swSttJump) {
      swSettingsScroll.addEventListener("scroll", () => {
        swSttJump.textContent = swSettingsScroll.scrollTop > 160 ? "↑ Top" : "API Keys & Voice ↓";
      });
    }

    if (swOpSlider) {
      swOpSlider.addEventListener("input", () => {
        const v = parseFloat(swOpSlider.value);
        svcweaponWin.style.opacity = String(v);
        if (swOpVal) swOpVal.textContent = v.toFixed(2);
        explain("svc weapon · Settings", "Window Opacity (" + Math.round(v * 100) + "%)", "Adjusts window transparency smoothly from 20% to 100%.");
      });
    }

    if (swHueWheel) {
      const wheelPalette = [
        { hex: "#59c7ff", rgb: "89, 199, 255", rot: "0deg" },
        { hex: "#8b5cf6", rgb: "139, 92, 246", rot: "65deg" },
        { hex: "#34d399", rgb: "52, 211, 153", rot: "145deg" },
        { hex: "#fbbf24", rgb: "251, 191, 36", rot: "215deg" },
        { hex: "#f43f5e", rgb: "244, 63, 94", rot: "305deg" }
      ];
      let wheelIdx = 0;
      swHueWheel.addEventListener("click", () => {
        wheelIdx = (wheelIdx + 1) % wheelPalette.length;
        const c = wheelPalette[wheelIdx];
        svcweaponWin.style.setProperty("--sw-accent", c.hex);
        svcweaponWin.style.setProperty("--sw-accent-rgb", c.rgb);
        explain("svc weapon · Settings", "Interface Color (" + c.hex + ")", "Updates the live border glow, header separator, active AI pill, and neon checkboxes.");
      });
    }
  }

  // Reset stage layout & sizes
  if (resetWinBtn) {
    resetWinBtn.addEventListener("click", () => {
      if (svchostWin) {
        svchostWin.style.width = "820px";
        svchostWin.style.height = "510px";
        svchostWin.style.opacity = "1";
        svchostWin.style.transform = "translate(0px, 0px)";
        svchostWin.dataset.tx = "0";
        svchostWin.dataset.ty = "0";
      }
      if (svcweaponWin) {
        svcweaponWin.style.width = "600px";
        svcweaponWin.style.height = "640px";
        svcweaponWin.style.opacity = "1";
        svcweaponWin.style.transform = "translate(0px, 0px)";
        svcweaponWin.dataset.tx = "0";
        svcweaponWin.dataset.ty = "0";
      }
      switchTool(activeTool);
    });
  }

  window.addEventListener("resize", updateSizeBadge);
  updateSizeBadge();

  // ========================================================================
  // FAQ Accordion + Copy Email Toast
  // ========================================================================
  const faqItems = Array.from(document.querySelectorAll("[data-faq]"));
  faqItems.forEach((item) => {
    const btn = item.querySelector(".faq-q");
    const panel = item.querySelector(".faq-a");
    if (!btn || !panel) return;

    btn.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      faqItems.forEach((other) => {
        if (other !== item) {
          other.classList.remove("is-open");
          const ob = other.querySelector(".faq-q");
          const op = other.querySelector(".faq-a");
          if (ob) ob.setAttribute("aria-expanded", "false");
          if (op) op.hidden = true;
        }
      });
      item.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      panel.hidden = !willOpen;
    });
  });

  const toast = document.querySelector("[data-toast]");
  let toastTimer = null;
  document.querySelectorAll("[data-copy-email]").forEach((el) => {
    el.addEventListener("click", () => {
      const email = el.getAttribute("data-copy-email") || "svcweapon@gmail.com";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).catch(() => {});
      }
      if (toast) {
        toast.textContent = "Email copied: " + email;
        toast.classList.add("is-visible");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
      }
    });
  });
})();
