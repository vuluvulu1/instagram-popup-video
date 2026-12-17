// Instagram Popup Video
// Gönderi/video kutularına tıklanınca Instagram'ın sayfa değiştirmesini engeller ve
// gönderiyi aynı sayfanın üstünde açılan bir pencerede oynatır.
// Arkadaki liste hiç değişmediği için kaydırma konumu korunur.

(() => {
  "use strict";

  const POST_RE = /\/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/;
  const IG_APP_ID = "936619743392459"; // instagram.com web uygulamasının kendi kimliği
  const pageFetch = typeof content !== "undefined" && content.fetch ? content.fetch.bind(content) : fetch;

  let overlay = null;
  let stage = null;
  let counter = null;
  let openLink = null;
  let currentCode = null;
  let currentEl = null;
  let lastMarked = null;
  let lastItemClick = { el: null, t: 0 };
  let loadSeq = 0;

  // Arayüz metinleri: tarayıcı dili Türkçe ise Türkçe, değilse İngilizce.
  const TR = /^tr\b/i.test(navigator.language || "");
  const T = TR
    ? {
        open: "Instagram'da aç ↗",
        close: "Kapat (Esc)",
        prev: "Önceki (←)",
        next: "Sonraki (→)",
        loading: "Yükleniyor…",
        loadingMore: "Daha fazlası yükleniyor…",
        parts: (n) => `\n(${n} parça — yana kaydır)`,
      }
    : {
        open: "Open on Instagram ↗",
        close: "Close (Esc)",
        prev: "Previous (←)",
        next: "Next (→)",
        loading: "Loading…",
        loadingMore: "Loading more…",
        parts: (n) => `\n(${n} items — swipe sideways)`,
      };

  // ---------- gönderileri bulma ----------

  function codeFromHref(href) {
    if (!href) return null;
    try {
      const u = new URL(href, location.href);
      const sameSite =
        u.hostname === location.hostname || /(^|\.)instagram\.com$/.test(u.hostname);
      if (!sameSite) return null;
      const m = u.pathname.match(POST_RE);
      return m ? m[1] : null;
    } catch {
      return null;
    }
  }

  // "Hareketlerin > Beğenmeler" gibi sayfalar: kutular bağlantı değil, Bloks düğmeleri.
  function isActivityPage() {
    return location.pathname.startsWith("/your_activity/");
  }

  function activityItems() {
    return [...document.querySelectorAll("main div[role=button][aria-label]")]
      .filter((b) => b.querySelector("img") && !(overlay && overlay.contains(b)))
      .map((el) => ({ code: null, el }));
  }

  // Sayfadaki gönderiler, sayfadaki sırasıyla (tekrarsız).
  // code: bağlantıdan biliniyorsa gönderi kodu; Bloks düğmelerinde null (tıklanınca öğrenilir).
  function postLinks() {
    if (isActivityPage()) return activityItems();
    const seen = new Set();
    const list = [];
    for (const a of document.querySelectorAll("a[href]")) {
      if (overlay && overlay.contains(a)) continue;
      const code = codeFromHref(a.getAttribute("href"));
      if (code && !seen.has(code)) {
        seen.add(code);
        list.push({ code, el: a });
      }
    }
    return list;
  }

  // ---------- gönderi verisi ----------

  // Gönderi kodu (ör. Dg9A0Zctx7K) -> sayısal medya kimliği.
  function codeToId(code) {
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let n = 0n;
    for (const c of code.slice(0, 11)) n = n * 64n + BigInt(A.indexOf(c));
    return n.toString();
  }

  // Instagram'ın kendi sitesinin kullandığı istekle gönderi bilgisini al
  // (giriş yapmış olduğun hesapla; görebildiğin her gönderi için çalışır).
  async function fetchMedia(code) {
    const r = await pageFetch(`/api/v1/media/${codeToId(code)}/info/`, {
      credentials: "include",
      headers: { "x-ig-app-id": IG_APP_ID, "x-requested-with": "XMLHttpRequest" },
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const item = j && j.items && j.items[0];
    if (!item) throw new Error("boş yanıt");
    return item;
  }

  // ---------- pencere ----------

  function injectStyle() {
    const style = document.createElement("style");
    style.textContent = `
      .igpm-overlay {
        position: fixed; inset: 0; z-index: 2147483647;
        background: rgba(0, 0, 0, 0.85);
        display: flex; align-items: center; justify-content: center;
        padding: 64px 0 16px; box-sizing: border-box;
      }
      .igpm-overlay[hidden] { display: none; }
      .igpm-stage {
        width: min(560px, calc(100vw - 140px)); height: 100%;
        display: flex; flex-direction: column;
        background: #000; border-radius: 8px; overflow: hidden;
      }
      .igpm-media {
        flex: 1; min-height: 0; display: flex;
        overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior: contain;
      }
      .igpm-media > video, .igpm-media > img {
        flex: 0 0 100%; width: 100%; height: 100%;
        object-fit: contain; scroll-snap-align: center; background: #000;
      }
      .igpm-info {
        color: #f5f5f5; background: #121212; padding: 10px 14px;
        font: 14px/1.4 system-ui, sans-serif; max-height: 28%; overflow: auto;
        white-space: pre-wrap; overscroll-behavior: contain;
      }
      .igpm-info a { color: #fff; font-weight: 600; text-decoration: none; margin-right: 6px; }
      .igpm-msg { color: #bbb; margin: auto; font: 14px system-ui, sans-serif; }
      .igpm-embed { flex: 1; border: 0; background: #fff; }
      .igpm-btn {
        position: absolute; border: 0; cursor: pointer;
        background: rgba(255, 255, 255, 0.14); color: #fff;
        font: 600 22px/1 system-ui, sans-serif;
        width: 48px; height: 48px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
      }
      .igpm-btn:hover { background: rgba(255, 255, 255, 0.28); }
      .igpm-btn:disabled { opacity: 0.3; cursor: default; }
      .igpm-close { top: 16px; right: 16px; }
      .igpm-prev { left: 16px; top: 50%; transform: translateY(-50%); }
      .igpm-next { right: 16px; top: 50%; transform: translateY(-50%); }
      .igpm-bar {
        position: absolute; top: 22px; left: 50%; transform: translateX(-50%);
        display: flex; gap: 16px; align-items: center;
        color: #fff; font: 14px system-ui, sans-serif; white-space: nowrap;
      }
      .igpm-bar a { color: #fff; opacity: 0.85; }
      .igpm-bar a:hover { opacity: 1; }
      .igpm-mark { outline: 3px solid #0095f6 !important; outline-offset: -3px; }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function el(tag, props = {}, children = []) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") e.className = v;
      else if (k in e) e[k] = v;
      else e.setAttribute(k, v);
    }
    e.append(...children);
    return e;
  }

  function button(cls, text, title, onClick) {
    const b = el("button", { type: "button", class: "igpm-btn " + cls, textContent: text, title });
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      onClick();
    });
    return b;
  }

  function build() {
    injectStyle();
    stage = el("div", { class: "igpm-stage" });
    counter = el("span");
    openLink = el("a", { target: "_blank", rel: "noopener noreferrer", textContent: T.open });
    overlay = el("div", { class: "igpm-overlay", hidden: true, tabIndex: -1 }, [
      stage,
      el("div", { class: "igpm-bar" }, [counter, openLink]),
      button("igpm-close", "✕", T.close, close),
      button("igpm-prev", "‹", T.prev, () => step(-1)),
      button("igpm-next", "›", T.next, () => step(1)),
    ]);

    // Boşluğa tıklayınca kapan.
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    // Pencere açıkken arkadaki sayfa kaymasın (açıklama ve çoklu fotoğraf alanı hariç).
    overlay.addEventListener(
      "wheel",
      (e) => {
        if (!e.target.closest(".igpm-info, .igpm-media")) e.preventDefault();
      },
      { passive: false }
    );

    document.body.appendChild(overlay);
  }

  function renderMedia(item) {
    const parts = item.media_type === 8 && item.carousel_media ? item.carousel_media : [item];
    const box = el("div", { class: "igpm-media" });
    let first = true;
    for (const m of parts) {
      const img = m.image_versions2 && m.image_versions2.candidates && m.image_versions2.candidates[0];
      const vid = m.video_versions && m.video_versions[0];
      if (vid) {
        const v = el("video", { src: vid.url, controls: true, loop: true, playsInline: true });
        if (img) v.poster = img.url;
        if (first) {
          v.autoplay = true;
          // Sesli otomatik oynatma engellenirse sessiz başlat.
          v.play().catch(() => {
            v.muted = true;
            v.play().catch(() => {});
          });
        }
        box.append(v);
      } else if (img) {
        box.append(el("img", { src: img.url, alt: "" }));
      }
      first = false;
    }

    const user = item.user && item.user.username;
    const caption = item.caption && item.caption.text;
    const info = el("div", { class: "igpm-info" });
    if (user) {
      info.append(el("a", { href: `/${user}/`, target: "_blank", rel: "noopener", textContent: user }));
    }
    if (caption) info.append(caption);
    if (parts.length > 1) info.append(T.parts(parts.length));

    stage.replaceChildren(box, ...(user || caption || parts.length > 1 ? [info] : []));
  }

  // Yedek: veri alınamazsa Instagram'ın resmi embed görünümü.
  function renderEmbed(code) {
    stage.replaceChildren(
      el("iframe", {
        class: "igpm-embed",
        src: `https://www.instagram.com/p/${code}/embed/captioned/`,
        allow: "autoplay; encrypted-media; fullscreen; picture-in-picture",
      })
    );
  }

  function mark(e) {
    if (lastMarked) lastMarked.classList.remove("igpm-mark");
    lastMarked = e || null;
    if (lastMarked) lastMarked.classList.add("igpm-mark");
  }

  async function show(code, itemEl) {
    if (!overlay || !document.body.contains(overlay)) build();
    currentCode = code;
    openLink.href = `https://www.instagram.com/p/${code}/`;

    const list = postLinks();
    let i = itemEl ? list.findIndex((x) => x.el === itemEl) : -1;
    if (i < 0) i = list.findIndex((x) => x.code === code);
    currentEl = i >= 0 ? list[i].el : null;
    counter.textContent = i >= 0 ? `${i + 1} / ${list.length}` : "";
    overlay.querySelector(".igpm-prev").disabled = i <= 0;

    // Arkadaki listede, en son bakılan gönderiyi işaretle ve görünür tut.
    // Kapatınca kaldığın yer bu olur; listenin sonuna yaklaşınca Instagram yenilerini yükler.
    if (currentEl) {
      mark(currentEl);
      currentEl.scrollIntoView({ block: "nearest" });
    }

    stage.replaceChildren(el("div", { class: "igpm-msg", textContent: T.loading }));
    overlay.hidden = false;
    overlay.focus();

    const seq = ++loadSeq;
    try {
      const item = await fetchMedia(code);
      if (seq === loadSeq && !overlay.hidden) renderMedia(item);
    } catch {
      if (seq === loadSeq && !overlay.hidden) renderEmbed(code);
    }
  }

  function currentIndex(list) {
    let i = currentEl ? list.findIndex((x) => x.el === currentEl) : -1;
    if (i < 0) i = list.findIndex((x) => x.code && x.code === currentCode);
    return i;
  }

  function step(dir, retried = false) {
    const list = postLinks();
    const i = currentIndex(list);
    const target = i >= 0 ? list[i + dir] : null;
    if (target) {
      if (target.code) {
        show(target.code, target.el);
      } else {
        // Bloks düğmesi: kodu bilmiyoruz. Tıklatırız; Instagram sayfa değiştirmeye çalışınca
        // aşağıdaki history kancası kodu yakalayıp bu pencerede açar.
        lastItemClick = { el: target.el, t: Date.now() };
        target.el.click();
      }
      return;
    }
    // Sonuna gelindi: Instagram'ın daha fazlasını yüklemesi için en alta kaydır, bir kez daha dene.
    if (dir > 0 && !retried && list.length) {
      list[list.length - 1].el.scrollIntoView({ block: "end" });
      counter.textContent = T.loadingMore;
      setTimeout(() => step(dir, true), 1200);
    } else if (i >= 0) {
      counter.textContent = `${i + 1} / ${list.length}`;
    }
  }

  function close() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    stage.replaceChildren(); // videoyu durdur
    loadSeq++;
    currentCode = null;
    currentEl = null;
  }

  function isOpen() {
    return overlay && !overlay.hidden;
  }

  // ---------- Instagram'ın sayfa değiştirmesini yakalama ----------

  // Gerçek bağlantılar (profil, keşfet, kaydedilenler...): tıklamayı Instagram'dan önce yakala.
  window.addEventListener(
    "click",
    (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (overlay && overlay.contains(e.target)) return;
      if (!e.target.closest) return;

      // Bloks düğmesi (Beğenmeler sayfası): tıklamaya dokunma, sadece hangi kutu olduğunu not et.
      if (isActivityPage()) {
        const item = e.target.closest("main div[role=button][aria-label]");
        if (item && item.querySelector("img")) lastItemClick = { el: item, t: Date.now() };
        return;
      }

      const a = e.target.closest("a[href]");
      if (!a) return;
      const code = codeFromHref(a.getAttribute("href"));
      if (!code) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      show(code, a);
    },
    true
  );

  // Beğenmeler sayfası: Instagram gönderiyi history.pushState("/p/KOD") ile açıyor.
  // Bu çağrı hata verirse Instagram sayfa değişimini iptal ediyor ve liste yerinde kalıyor.
  // O yüzden: hedef bir gönderiyse kodu al, pencerede aç, çağrıyı hatayla durdur.
  function onPushState(url) {
    if (!isActivityPage()) return false;
    const code = codeFromHref(String(url));
    if (!code) return false;
    const recent = Date.now() - lastItemClick.t < 3000 ? lastItemClick.el : null;
    show(code, recent);
    return true;
  }

  const pageWin = window.wrappedJSObject; // Firefox içerik betiği: sayfanın kendi window'u
  if (pageWin && typeof exportFunction === "function") {
    const pageHistory = pageWin.history;
    const origPush = pageHistory.pushState;
    exportFunction(
      function (state, title, url) {
        if (onPushState(url)) throw new Error("igpm: popup'ta açıldı");
        return origPush.call(pageHistory, state, title, url);
      },
      pageHistory,
      { defineAs: "pushState" }
    );
  } else {
    // Firefox dışı / test ortamı: aynı dünyada çalışıyoruz.
    const origPush = history.pushState;
    history.pushState = function (state, title, url) {
      if (onPushState(url)) throw new Error("igpm: popup'ta açıldı");
      return origPush.apply(this, arguments);
    };
  }

  // ---------- klavye ----------

  window.addEventListener(
    "keydown",
    (e) => {
      if (!isOpen()) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === " ") {
        const v = stage.querySelector("video");
        if (!v) return;
        if (v.paused) v.play();
        else v.pause();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
})();
