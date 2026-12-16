/* ==========================================================================
   Weapon interactive window preview
   A self-contained UI simulation. No network requests, no real screen capture,
   no OCR, no keyboard automation, and no audio are performed by this script.
   ========================================================================== */

(function () {
  "use strict";

  const SPEEDS = [35, 55, 75, 95];
  const INITIAL_SPEED_INDEX = 1; // 55%
  const TYPE_DELAY_BASE = 90;
  const TYPE_DELAY_PER_PERCENT = 0.7;
  const TYPE_SCRIPT = "Draft a concise update for my team: what shipped, what's next, and one risk to watch.";
  const PASTE_PROMPTS = [
    "Explain this like I'm new to it.",
    "Draft a short project update for my team.",
    "Summarize the key risks in this plan."
  ];
  const COPY_TEXT = {
    chat: TYPE_SCRIPT,
    agent: "Plan next week's launch — 3 of 5 steps complete.",
    calls: "Let's keep the beta on Friday and collect feedback through Monday.",
    browser: "Weekly planning: keep the agenda to 25 minutes, assign owners before anyone leaves, and park longer topics for a separate thread."
  };

  function sampleReply(prompt) {
    const text = prompt.toLowerCase();

    if (text.includes("draft")) {
      return "Here's a quick draft you can edit:\n\nShipped: the new onboarding flow and two stability fixes.\nNext: finish the billing page and run the beta check.\nRisk: the launch date depends on one outstanding API review.";
    }

    if (text.includes("summar")) {
      return "Three risks stand out:\n\n• One dependency is still waiting on review.\n• The beta feedback window is only three days.\n• No one owns the rollback plan yet.";
    }

    if (text.includes("explain")) {
      return "Think of it in three layers:\n\n1. What it does: a simple description of the idea.\n2. Why it matters: the problem it removes.\n3. How it works: the smallest useful version of the process.";
    }

    return "Got it. A simple way forward:\n\n1. Write the goal in one sentence.\n2. List the three decisions that could block it.\n3. Give each one an owner and a date.";
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function initWeaponWindow(root) {
    if (!root || root.__weaponWindowDemo) {
      return root ? root.__weaponWindowDemo : null;
    }

    const tabs = Array.from(root.querySelectorAll(".ww-tab[data-ww-tab]"));
    const pages = Array.from(root.querySelectorAll(".ww-page[data-ww-page]"));

    if (!tabs.length || !pages.length) {
      return null;
    }

    const windowEl = root.querySelector("[data-ww-window]");
    const tablist = root.querySelector('[role="tablist"]');
    const urlEl = root.querySelector("[data-ww-url]");
    const statusEl = root.querySelector("[data-ww-status]");
    const thread = root.querySelector("[data-ww-thread]");
    const composer = root.querySelector("[data-ww-composer]");
    const flashEl = root.querySelector("[data-ww-flash]");
    const scanEl = root.querySelector("[data-ww-scan]");
    const voiceIndicator = root.querySelector("[data-ww-voice-indicator]");
    const controls = Array.from(root.querySelectorAll(".ww-opt[data-ww-info-title]"));
    const speedValueEl = root.querySelector("[data-ww-speed-value]");
    const opacityValueEl = root.querySelector("[data-ww-opacity-value]");
    const infoGroupEl = root.querySelector('[data-ww-info-out="group"]');
    const infoTitleEl = root.querySelector('[data-ww-info-out="title"]');
    const infoBodyEl = root.querySelector('[data-ww-info-out="body"]');

    if (!windowEl || !tablist || !urlEl || !statusEl || !thread || !composer) {
      return null;
    }

    const chatTab = tabs.find((tab) => tab.getAttribute("data-ww-tab") === "chat") || tabs[0];
    const autoTypeBtn = root.querySelector('.ww-opt[data-ww-action="autotype"]');
    const opacityBtn = root.querySelector('.ww-opt[data-ww-action="opacity"]');
    const voiceBtn = root.querySelector('.ww-opt[data-ww-action="voice"]');

    if (!chatTab || !autoTypeBtn || !opacityBtn || !voiceBtn || !speedValueEl || !opacityValueEl || !flashEl || !scanEl) {
      return null;
    }

    const initialThreadHTML = thread.innerHTML;
    const initialSelected = root.querySelector(".ww-opt.is-selected") || root.querySelector('.ww-opt[data-ww-action="copy"]');
    const initialSpeed = parseInt(speedValueEl.textContent, 10);
    const initialSpeedIndex = SPEEDS.indexOf(initialSpeed) === -1 ? INITIAL_SPEED_INDEX : SPEEDS.indexOf(initialSpeed);

    const state = {
      activeTabId: "",
      typing: false,
      typingIndex: 0,
      typeTimer: null,
      speedIndex: initialSpeedIndex,
      dimmed: false,
      voiceOn: false,
      pasteIndex: 0,
      scanSeq: 0,
      flashSeq: 0,
      destroyed: false
    };

    const scheduled = new Set();

    function later(fn, ms) {
      const id = window.setTimeout(() => {
        scheduled.delete(id);
        if (!state.destroyed) {
          fn();
        }
      }, ms);
      scheduled.add(id);
      return id;
    }

    function clearScheduled() {
      scheduled.forEach((id) => window.clearTimeout(id));
      scheduled.clear();
    }

    function setStatus(message) {
      statusEl.textContent = message;
    }

    function showInfo(el) {
      if (!el) {
        return;
      }

      if (infoGroupEl) {
        infoGroupEl.textContent = el.getAttribute("data-ww-info-group") || "Preview";
      }
      if (infoTitleEl) {
        infoTitleEl.textContent = el.getAttribute("data-ww-info-title") || "";
      }
      if (infoBodyEl) {
        infoBodyEl.textContent = el.getAttribute("data-ww-info-body") || "";
      }

      controls.forEach((control) => {
        control.classList.toggle("is-selected", control === el);
      });
    }

    function activateTab(tabEl, options) {
      const opts = options || {};
      const nextId = tabEl.getAttribute("data-ww-tab");
      const wasTyping = state.typing;
      const changed = nextId !== state.activeTabId;

      tabs.forEach((tab) => {
        const selected = tab === tabEl;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
      });

      pages.forEach((page) => {
        page.hidden = page.getAttribute("data-ww-page") !== nextId;
      });

      urlEl.textContent = tabEl.getAttribute("data-ww-url") || "";
      state.activeTabId = nextId;

      if (state.typing && nextId !== "chat") {
        pauseTyping();
      }

      if (opts.explain) {
        showInfo(tabEl);

        if (opts.announce !== false) {
          const label = tabEl.getAttribute("data-ww-info-title") || tabEl.textContent.trim();
          const paused = wasTyping && nextId !== "chat" ? " · auto-type paused" : "";

          if (changed) {
            setStatus("Switched to " + label + paused);
          } else if (paused) {
            setStatus("Auto-type paused · " + label);
          }
        }
      }
    }

    function autoResizeComposer() {
      composer.style.height = "auto";
      const nextHeight = Math.min(composer.scrollHeight, 68);
      composer.style.height = Math.max(20, nextHeight) + "px";
    }

    function setCaretToEnd() {
      const end = composer.value.length;
      composer.setSelectionRange(end, end);
    }

    function clearTypeTimer() {
      if (state.typeTimer !== null) {
        window.clearTimeout(state.typeTimer);
        state.typeTimer = null;
      }
    }

    function setTypingUI(isTyping) {
      state.typing = isTyping;
      autoTypeBtn.classList.toggle("is-pressed", isTyping);
      autoTypeBtn.setAttribute("aria-pressed", isTyping ? "true" : "false");
    }

    function pauseTyping(message) {
      if (!state.typing) {
        return false;
      }

      setTypingUI(false);
      clearTypeTimer();

      if (message) {
        setStatus(message);
      }

      return true;
    }

    function typingDelay() {
      return Math.round(TYPE_DELAY_BASE - SPEEDS[state.speedIndex] * TYPE_DELAY_PER_PERCENT);
    }

    function finishTyping() {
      setTypingUI(false);
      clearTypeTimer();
      setStatus("Script complete — press Enter to send");
    }

    function typeNextCharacter() {
      state.typeTimer = null;

      if (!state.typing) {
        return;
      }

      if (state.typingIndex >= TYPE_SCRIPT.length) {
        finishTyping();
        return;
      }

      composer.value += TYPE_SCRIPT.charAt(state.typingIndex);
      state.typingIndex += 1;
      autoResizeComposer();
      composer.scrollTop = composer.scrollHeight;

      if (state.typingIndex >= TYPE_SCRIPT.length) {
        finishTyping();
        return;
      }

      state.typeTimer = window.setTimeout(typeNextCharacter, typingDelay());
    }

    function startTyping() {
      if (state.activeTabId !== "chat") {
        activateTab(chatTab, { explain: false, announce: false });
      }

      clearTypeTimer();

      if (prefersReducedMotion()) {
        composer.value = TYPE_SCRIPT;
        state.typingIndex = TYPE_SCRIPT.length;
        autoResizeComposer();
        setTypingUI(false);
        setStatus("Script complete — press Enter to send");
        return;
      }

      const current = composer.value;
      const isPrefix = current.length < TYPE_SCRIPT.length && TYPE_SCRIPT.indexOf(current) === 0;
      state.typingIndex = isPrefix ? current.length : 0;

      if (!isPrefix) {
        composer.value = "";
      }

      autoResizeComposer();
      setTypingUI(true);
      setStatus("Auto-type running…");
      state.typeTimer = window.setTimeout(typeNextCharacter, 220);
    }

    function toggleTyping() {
      if (state.typing) {
        pauseTyping();
        setStatus("Auto-type paused");
        return;
      }

      startTyping();
    }

    function scrollThreadToBottom() {
      thread.scrollTop = thread.scrollHeight;
    }

    function createAssistantAvatar() {
      const avatar = document.createElement("span");
      avatar.className = "ww-msg-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = "W";
      return avatar;
    }

    function appendMessage(role, text) {
      const row = document.createElement("div");
      row.className = "ww-msg " + (role === "user" ? "ww-msg-user" : "ww-msg-ai");

      const bubble = document.createElement("div");
      bubble.className = "ww-bubble";
      bubble.textContent = text;

      if (role === "user") {
        row.appendChild(bubble);
      } else {
        const body = document.createElement("div");
        body.className = "ww-msg-body";
        body.appendChild(bubble);
        row.appendChild(createAssistantAvatar());
        row.appendChild(body);
      }

      thread.appendChild(row);
      scrollThreadToBottom();
      return row;
    }

    function appendTypingRow() {
      const row = document.createElement("div");
      row.className = "ww-msg ww-msg-ai";
      row.setAttribute("aria-hidden", "true");

      const body = document.createElement("div");
      body.className = "ww-msg-body";

      const bubble = document.createElement("div");
      bubble.className = "ww-bubble";

      const dots = document.createElement("span");
      dots.className = "ww-typing";
      dots.appendChild(document.createElement("i"));
      dots.appendChild(document.createElement("i"));
      dots.appendChild(document.createElement("i"));

      bubble.appendChild(dots);
      body.appendChild(bubble);
      row.appendChild(createAssistantAvatar());
      row.appendChild(body);
      thread.appendChild(row);
      scrollThreadToBottom();
      return row;
    }

    function submitChat() {
      const text = composer.value.trim();

      if (!text) {
        setStatus("Chat is empty — try Paste");
        return;
      }

      pauseTyping();
      clearTypeTimer();
      appendMessage("user", text);
      composer.value = "";
      autoResizeComposer();
      setStatus("Message sent");

      const row = appendTypingRow();
      later(() => {
        row.remove();
        appendMessage("assistant", sampleReply(text));
        setStatus("Sample reply ready");
      }, 720);
    }

    function fallbackCopy(text, done) {
      const previousFocus = document.activeElement;
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.top = "-1000px";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();

      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (error) {
        copied = false;
      }

      helper.remove();

      if (previousFocus && typeof previousFocus.focus === "function") {
        previousFocus.focus({ preventScroll: true });
      }

      done(copied);
    }

    function copyActiveText() {
      const activeText = state.activeTabId === "chat" && composer.value.trim()
        ? composer.value.trim()
        : (COPY_TEXT[state.activeTabId] || COPY_TEXT.chat);

      const finish = (copied) => {
        setStatus(copied ? "Copied to clipboard" : "Copy blocked by this browser");
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(activeText).then(
          () => finish(true),
          () => fallbackCopy(activeText, finish)
        );
      } else {
        fallbackCopy(activeText, finish);
      }
    }

    function pasteDemo() {
      if (state.activeTabId !== "chat") {
        activateTab(chatTab, { explain: false, announce: false });
      }

      pauseTyping();
      const prompt = PASTE_PROMPTS[state.pasteIndex % PASTE_PROMPTS.length];
      state.pasteIndex += 1;
      composer.value = prompt;
      autoResizeComposer();
      composer.focus({ preventScroll: true });
      setCaretToEnd();
      setStatus("Demo prompt pasted into Chat");
    }

    function applySuggestion(button) {
      const prompt = button.getAttribute("data-ww-suggest") || "";

      pauseTyping();
      composer.value = prompt;
      autoResizeComposer();
      composer.focus({ preventScroll: true });
      setCaretToEnd();
      setStatus("Prompt added — press Enter to send");
    }

    function cycleSpeed() {
      state.speedIndex = (state.speedIndex + 1) % SPEEDS.length;
      speedValueEl.textContent = SPEEDS[state.speedIndex] + "%";
      setStatus("Typing speed: " + SPEEDS[state.speedIndex] + "%");
    }

    function toggleOpacity() {
      state.dimmed = !state.dimmed;
      windowEl.classList.toggle("is-dim", state.dimmed);
      opacityValueEl.textContent = state.dimmed ? "60%" : "100%";
      opacityBtn.classList.toggle("is-pressed", state.dimmed);
      opacityBtn.setAttribute("aria-pressed", state.dimmed ? "true" : "false");
      setStatus("Window opacity: " + (state.dimmed ? "60%" : "100%"));
    }

    function runSnapshot() {
      state.flashSeq += 1;
      const seq = state.flashSeq;
      flashEl.classList.remove("is-active");
      void flashEl.offsetWidth;
      flashEl.classList.add("is-active");
      setStatus("Snapshot simulated");

      later(() => {
        if (seq === state.flashSeq) {
          flashEl.classList.remove("is-active");
        }
      }, 520);
    }

    function runOcr() {
      state.scanSeq += 1;
      const seq = state.scanSeq;
      scanEl.classList.add("is-active");
      setStatus("OCR: scanning…");

      later(() => {
        if (seq !== state.scanSeq) {
          return;
        }
        scanEl.classList.remove("is-active");
        setStatus("OCR complete · 3 sample blocks read");
      }, 1100);
    }

    function toggleVoice() {
      state.voiceOn = !state.voiceOn;
      voiceBtn.classList.toggle("is-pressed", state.voiceOn);
      voiceBtn.setAttribute("aria-pressed", state.voiceOn ? "true" : "false");
      if (voiceIndicator) {
        voiceIndicator.classList.toggle("is-on", state.voiceOn);
      }
      setStatus(state.voiceOn ? "Voice preview on" : "Voice preview off");
    }

    function infoSourceFor(action) {
      return controls.find((control) => control.getAttribute("data-ww-action") === action) || null;
    }

    function runAction(action, clickedControl) {
      const infoSource = clickedControl && clickedControl.classList.contains("ww-opt")
        ? clickedControl
        : infoSourceFor(action);

      if (infoSource) {
        showInfo(infoSource);
      }

      switch (action) {
        case "copy":
          copyActiveText();
          break;

        case "paste":
          pasteDemo();
          break;

        case "enter":
          if (state.activeTabId !== "chat") {
            activateTab(chatTab, { explain: false, announce: false });
          }
          pauseTyping();
          submitChat();
          break;

        case "autotype":
          toggleTyping();
          break;

        case "speed":
          cycleSpeed();
          break;

        case "opacity":
          toggleOpacity();
          break;

        case "snapshot":
          runSnapshot();
          break;

        case "ocr":
          runOcr();
          break;

        case "voice":
          toggleVoice();
          break;

        default:
          break;
      }
    }

    function resetPreview() {
      clearTypeTimer();
      clearScheduled();

      state.scanSeq += 1;
      state.flashSeq += 1;
      scanEl.classList.remove("is-active");
      flashEl.classList.remove("is-active");

      setTypingUI(false);
      state.typingIndex = 0;
      state.pasteIndex = 0;
      state.speedIndex = initialSpeedIndex;
      speedValueEl.textContent = SPEEDS[state.speedIndex] + "%";

      state.dimmed = false;
      windowEl.classList.remove("is-dim");
      opacityValueEl.textContent = "100%";
      opacityBtn.classList.remove("is-pressed");
      opacityBtn.setAttribute("aria-pressed", "false");

      state.voiceOn = false;
      voiceBtn.classList.remove("is-pressed");
      voiceBtn.setAttribute("aria-pressed", "false");
      if (voiceIndicator) {
        voiceIndicator.classList.remove("is-on");
      }

      thread.innerHTML = initialThreadHTML;
      composer.value = "";
      autoResizeComposer();

      activateTab(chatTab, { explain: false, announce: false });
      showInfo(initialSelected);
      setStatus("Ready");
    }

    function onClick(event) {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) {
        return;
      }

      const resetButton = target.closest("[data-ww-reset]");
      if (resetButton) {
        resetPreview();
        return;
      }

      const tabButton = target.closest(".ww-tab[data-ww-tab]");
      if (tabButton) {
        activateTab(tabButton, { explain: true, announce: true });
        return;
      }

      const suggestion = target.closest("[data-ww-suggest]");
      if (suggestion) {
        applySuggestion(suggestion);
        return;
      }

      const actionButton = target.closest("[data-ww-action]");
      if (actionButton) {
        runAction(actionButton.getAttribute("data-ww-action"), actionButton);
      }
    }

    function onTablistKeydown(event) {
      const target = event.target instanceof Element ? event.target.closest(".ww-tab[data-ww-tab]") : null;
      if (!target) {
        return;
      }

      const currentIndex = tabs.indexOf(target);
      let next = null;

      if (event.key === "ArrowRight") {
        next = tabs[(currentIndex + 1) % tabs.length];
      } else if (event.key === "ArrowLeft") {
        next = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
      } else if (event.key === "Home") {
        next = tabs[0];
      } else if (event.key === "End") {
        next = tabs[tabs.length - 1];
      }

      if (!next) {
        return;
      }

      event.preventDefault();
      next.focus();
      activateTab(next, { explain: true, announce: true });
    }

    function onComposerInput() {
      autoResizeComposer();

      if (state.typing) {
        pauseTyping();
        setStatus("Auto-type paused — you took over");
      }
    }

    function onComposerKeydown(event) {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        submitChat();
      }
    }

    root.addEventListener("click", onClick);
    tablist.addEventListener("keydown", onTablistKeydown);
    composer.addEventListener("input", onComposerInput);
    composer.addEventListener("keydown", onComposerKeydown);

    // Point the initial tab, URL, and page visibility at the same tab.
    const initialTab = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || chatTab;
    activateTab(initialTab, { explain: false, announce: false });
    showInfo(initialSelected);
    autoResizeComposer();

    const api = {
      reset: resetPreview,
      destroy: function () {
        if (state.destroyed) {
          return;
        }

        state.destroyed = true;
        clearTypeTimer();
        clearScheduled();
        root.removeEventListener("click", onClick);
        tablist.removeEventListener("keydown", onTablistKeydown);
        composer.removeEventListener("input", onComposerInput);
        composer.removeEventListener("keydown", onComposerKeydown);
        delete root.__weaponWindowDemo;
      }
    };

    root.__weaponWindowDemo = api;
    return api;
  }

  function initAll(scope) {
    const area = scope || document;
    return Array.from(area.querySelectorAll("[data-ww-demo]")).map(initWeaponWindow).filter(Boolean);
  }

  function destroyWeaponWindow(root) {
    if (root && root.__weaponWindowDemo) {
      root.__weaponWindowDemo.destroy();
    }
  }

  window.WeaponWindowDemo = {
    init: initWeaponWindow,
    initAll: initAll,
    destroy: destroyWeaponWindow
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initAll(document);
    }, { once: true });
  } else {
    initAll(document);
  }
})();
