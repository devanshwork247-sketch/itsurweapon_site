# Weapon interactive window preview

A standalone, dependency-free "working window" section for your website. It borrows the idea of the interactive product demo on zivabrowser.com — a window, tabs, controls, and a status bar that react as you click — but is built from scratch for this UI.

The visual window is currently branded **WEAPON** / **weapon**. Change the two brand labels and the page `<title>` to whatever your site uses.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Complete demo page. The `<body>` is just one `<section class="ww" data-ww-demo>…</section>`. |
| `weapon-window.css` | All section styles, scoped under `.ww` so they do not leak into the rest of the site. |
| `weapon-window.js` | Tab logic, simulated controls, typing animation, clipboard copy, reset. No dependencies. |

## Preview

![Desktop preview](preview.png)

![Mobile preview](preview-mobile.png)

## Open the preview

Double-click `index.html`, or serve the folder with any static server:

```powershell
# example, from this folder
npx serve .
```

There is no build step and no external network request.

## Add it to your website

1. Copy the folder (or the three files) into your site.
2. Add the stylesheet in your page `<head>`:

   ```html
   <link rel="stylesheet" href="/path/to/weapon-window.css">
   ```

3. Copy the entire section from `index.html` into your page:

   ```html
   <section class="ww" data-ww-demo aria-labelledby="ww-title">
     ...
   </section>
   ```

   The section includes the SVG icon sprite, the window, the controls, and the info panel. Copy all of it.

4. Add the script before `</body>`:

   ```html
   <script src="/path/to/weapon-window.js" defer></script>
   ```

   The script initializes every `[data-ww-demo]` section it finds. If your site uses React, Next.js, or another framework, render the same markup and call the initializer in an effect:

   ```jsx
   useEffect(() => {
     const api = window.WeaponWindowDemo?.init(sectionRef.current);
     return () => api?.destroy();
   }, []);
   ```

   If your bundler supports CSS imports, import `weapon-window.css` from your stylesheet or component instead of adding the `<link>` tag.

> Use one instance per page. Tab and panel IDs (`ww-tab-chat`, `ww-page-chat`, and so on) are fixed.

## What the preview does

| Control | Result in the preview |
| --- | --- |
| Tabs | Switches between Chat, Agent, Calls, and Browser sample pages. Updates the address bar and info panel. |
| Copy | Writes the active sample text to the clipboard. In Chat it copies the composer text when there is some. |
| Paste | Puts one of three sample prompts into the Chat composer. It does **not** read your clipboard. |
| Enter | Sends the Chat composer text and shows a sample reply. If another tab is open, it switches to Chat first. |
| Auto-type | Types a sample script into the Chat composer character by character. Click again to pause. |
| Speed | Cycles 35% → 55% → 75% → 95%. The next character uses the new speed. |
| Opacity | Fades the window to 60% and back to 100%. |
| Snapshot | Plays a white flash animation. |
| OCR | Plays a scanning animation for about a second, then reports a sample result. |
| Voice | Toggles the animated Voice indicator in the status bar. |
| Reset (top right icon) | Returns tabs, composer, chat thread, opacity, voice, speed, and info panel to their starting state. |

Keyboard support: tabs respond to `←`, `→`, `Home`, and `End`; composer `Enter` sends and `Shift+Enter` adds a new line; all controls are real buttons. The status text is an `aria-live` region.

## Everything here is simulated

This is a marketing preview, not the desktop app. It makes **no network calls** and performs **no real capture, OCR, audio recording, keyboard automation, background tasks, overlays, or proctoring-related activity**. The chat replies, agent steps, call notes, and search results are fixed sample content. "Snapshot" and "OCR" are animations with sample labels; the only real browser capability used is writing a string to the clipboard when you press Copy.

The status bar, "Live preview" badge, and info-panel copy are written to keep that clear. Keep those cues if you reuse the section.

## Customize it

### Brand and page copy

- Brand name: `.ww-brand` in `index.html` (and `<title>` / meta description in the demo page).
- Logo letter: `.ww-logo` text.
- Heading and intro: `.ww-head` in `index.html`.
- Address bar per tab: the `data-ww-url` attribute on each tab button.
- Help copy: the `data-ww-info-group`, `data-ww-info-title`, and `data-ww-info-body` attributes on tabs and controls. The info panel reads these attributes, so you only need to edit the button.
- Chat starter buttons: `data-ww-suggest` on each `.ww-suggest` button.
- Agent, Calls, and Browser sample pages: plain markup inside their `.ww-page` sections.
- Sample chat replies, typing script, and paste prompts: constants at the top of `weapon-window.js`.

### Colors and fonts

All theme variables live at the top of `weapon-window.css` under `.ww`:

```css
.ww {
  --ww-accent: #5cc8ff;
  --ww-accent-rgb: 92, 200, 255;
  --ww-accent-strong: #a6e4ff;
  --ww-accent-2: #9a8cff;
  --ww-mint: #5fe3bd;
  --ww-bg: #05090d;
  --ww-ink: #eef7ff;
  --ww-soft: #b7c7d8;
  --ww-muted: #8ea2b6;
  --ww-line: rgba(190, 224, 255, 0.1);
  --ww-font: "Inter", "Segoe UI", system-ui, sans-serif;
  --ww-display: "Segoe UI Variable Display", "Inter", system-ui, sans-serif;
  --ww-mono: ui-monospace, Consolas, monospace;
}
```

When you change an accent color, update its matching `-rgb` triplet as well so glows and translucent fills follow it.

To blend the section into an existing dark page, set `.ww { background: transparent; }` in your site stylesheet. The component does not import any web fonts; it uses the listed system fonts unless your page provides its own.

### Reset behaviour

Reset returns to the initially selected control (Copy by default) and the initial speed shown in the Speed chip. It always returns to the Chat tab and clears the sample conversation.

## Browser support

Modern evergreen browsers (Chrome, Edge, Firefox, Safari). The layout uses CSS container queries, `clamp()`, and `:focus-visible`. The reduced-motion preference is respected: Auto-type fills the whole script at once instead of animating.
