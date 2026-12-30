/* ZAR STUDIO — Adat Lampung (Siger) | script.js */
(function () {
  "use strict";

  const cfg = window.INVITATION_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const CACHE_TTL = 0;

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  // Fallback .png -> .webp for Android WebView/browser asset conversions
  function attachLayerFallback() {
    document.querySelectorAll("img.layer-img").forEach((img) => {
      img.addEventListener("error", function onErr() {
        const src = img.getAttribute("src") || "";
        if (/\.png$/i.test(src) && !img.dataset.triedWebp) {
          img.dataset.triedWebp = "1";
          img.setAttribute("src", src.replace(/\.png$/i, ".webp"));
        }
      });
    });
  }

  // Auto-detect GitHub repo for audio discovery inside assets/
  function detectGitHubRepo() {
    if (cfg.audioRepo) return cfg.audioRepo;
    const host = window.location.hostname || "";
    const pathParts = (window.location.pathname || "/").split("/").filter(Boolean);
    if (host.endsWith(".github.io") && pathParts.length > 0) {
      const owner = host.replace(/\.github\.io$/, "");
      return `${owner}/${pathParts[0]}`;
    }
    return "";
  }

  let audioEl = $("bgAudio");
  let cachedAudioUrl = "";

  async function preloadCachedMp3() {
    if (cfg.audioUrl) {
      cachedAudioUrl = cfg.audioUrl;
      if (audioEl) audioEl.src = cachedAudioUrl;
      return;
    }
    const repo = detectGitHubRepo();
    if (!repo) return;
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/contents/assets`, { cache: "no-store" });
      if (!res.ok) return;
      const files = await res.json();
      const mp3 = Array.isArray(files) ? files.find((f) => /\.mp3$/i.test(f.name)) : null;
      if (mp3 && mp3.download_url) {
        cachedAudioUrl = mp3.download_url;
        if (audioEl) audioEl.src = cachedAudioUrl;
      }
    } catch (_) { /* silent fallback */ }
  }

  // Synchronous autoplay call (NO await before audio.play())
  function attemptPlayNow() {
    if (!audioEl || !audioEl.src) return;
    try {
      const p = audioEl.play();
      const btn = $("audioToggle");
      if (btn) btn.classList.add("is-playing");
      if (p && typeof p.catch === "function") {
        p.catch(() => { if (btn) btn.classList.remove("is-playing"); });
      }
    } catch (_) { /* ignore */ }
  }

  function initGuestParam() {
    const params = new URLSearchParams(window.location.search);
    const to = params.get("to") || params.get("kpd");
    if (to && $("guestName")) {
      $("guestName").textContent = to.replace(/\+/g, " ");
    }
  }

  function populateText() {
    const groom = (cfg.couple && cfg.couple.groom) || {};
    const bride = (cfg.couple && cfg.couple.bride) || {};
    const pairText = `${groom.nickname || "Raka"} & ${bride.nickname || "Nadia"}`;

    if ($("coverSubtitle")) $("coverSubtitle").textContent = cfg.coverSubtitle || "Walimatul Urs";
    if ($("coverNames")) $("coverNames").textContent = pairText;
    if ($("coverDate")) $("coverDate").textContent = cfg.eventDateLabel || "";
    if ($("heroNames")) $("heroNames").textContent = pairText;
    if ($("heroDate")) $("heroDate").textContent = cfg.eventDateLabel || "";
    if ($("closingNames")) $("closingNames").textContent = pairText;
    if ($("openingGreeting")) $("openingGreeting").textContent = cfg.openingGreeting || "";
    if ($("openingText")) $("openingText").textContent = cfg.openingText || "";
    if ($("closingText")) $("closingText").textContent = cfg.closingText || "";
    if ($("cdDateText")) $("cdDateText").textContent = cfg.eventDateLabel || "";

    // Quran verse (hide Arabic cleanly if empty)
    const q = cfg.quote || {};
    if ($("quoteArabic")) {
      if (q.arabic) {
        $("quoteArabic").textContent = q.arabic;
      } else {
        $("quoteArabic").classList.add("hidden");
      }
    }
    if ($("quoteTranslation")) $("quoteTranslation").textContent = q.translation || "";
    if ($("quoteSource")) $("quoteSource").textContent = q.source || "";

    // Couple info & photos
    if ($("groomFull")) $("groomFull").textContent = groom.fullName || "";
    if ($("groomParents")) $("groomParents").textContent = groom.parents || "";
    if ($("groomIg")) $("groomIg").textContent = groom.instagram || "";
    if ($("brideFull")) $("brideFull").textContent = bride.fullName || "";
    if ($("brideParents")) $("brideParents").textContent = bride.parents || "";
    if ($("brideIg")) $("brideIg").textContent = bride.instagram || "";

    if (cfg.noPhotoMode) {
      ["coverPortraitWrap", "groomPhotoWrap", "bridePhotoWrap"].forEach((id) => {
        const el = $(id);
        if (el) el.classList.add("hidden");
      });
    } else {
      if ($("coverPhoto") && cfg.coverPhoto) $("coverPhoto").src = cfg.coverPhoto;
      if ($("groomPhoto") && groom.photo) $("groomPhoto").src = groom.photo;
      if ($("bridePhoto") && bride.photo) $("bridePhoto").src = bride.photo;
      if ($("cdBg") && cfg.countdownPhoto) {
        $("cdBg").style.backgroundImage = `url('${cfg.countdownPhoto}')`;
      }
    }

    // Events
    const eventsList = $("eventsList");
    if (eventsList && Array.isArray(cfg.events)) {
      eventsList.innerHTML = cfg.events.map((ev) => `
        <article class="event-card reveal">
          <p class="eyebrow">${esc(ev.dayDate)}</p>
          <h3 class="event-title">${esc(ev.title)}</h3>
          <p class="event-time">${esc(ev.time)}</p>
          <p class="event-venue">${esc(ev.venue)}</p>
          <p class="muted-sm">${esc(ev.address)}</p>
          <a class="btn-outline" href="${esc(ev.mapsUrl)}" target="_blank" rel="noopener">Buka Google Maps</a>
        </article>
      `).join("");
    }

    // Live Streaming (Exclusive)
    if (cfg.liveStreaming && cfg.liveStreaming.enabled && $("sec-streaming")) {
      $("sec-streaming").classList.remove("hidden");
      if ($("streamMeta")) $("streamMeta").textContent = `${cfg.liveStreaming.platform} • ${cfg.liveStreaming.dateTime}`;
      if ($("streamLink")) $("streamLink").href = cfg.liveStreaming.url || "#";
    }

    // Dresscode (Exclusive configurable toggle)
    if (cfg.dresscode && cfg.dresscode.enabled && $("sec-dresscode")) {
      $("sec-dresscode").classList.remove("hidden");
      if ($("dresscodeTitle")) $("dresscodeTitle").textContent = cfg.dresscode.title || "Nuansa Busana";
      if ($("dresscodeDesc")) $("dresscodeDesc").textContent = cfg.dresscode.description || "";
      if ($("dresscodeSwatches") && Array.isArray(cfg.dresscode.palette)) {
        $("dresscodeSwatches").innerHTML = cfg.dresscode.palette.map((c) => `
          <div class="swatch-item">
            <div class="swatch-dot" style="background:${esc(c.hex)}"></div>
            <span>${esc(c.name)}</span>
          </div>
        `).join("");
      }
    }

    // Love Story
    const storyList = $("storyList");
    if (storyList && Array.isArray(cfg.loveStory)) {
      storyList.innerHTML = cfg.loveStory.map((s) => `
        <article class="story-item reveal">
          <span class="story-year">${esc(s.year)}</span>
          <h3 class="story-title">${esc(s.title)}</h3>
          <p class="muted-sm">${esc(s.desc)}</p>
        </article>
      `).join("");
    }

    // Gifts (Physical gift strictly name + address only)
    const accountsList = $("accountsList");
    const accounts = (cfg.gifts && cfg.gifts.accounts) || [];
    if (accountsList) {
      accountsList.innerHTML = accounts.map((a, i) => `
        <div class="account-card reveal">
          <p class="bank-name">${esc(a.bank)}</p>
          <p class="acct-num">${esc(a.number)}</p>
          <p class="muted-sm">a.n. ${esc(a.holder)}</p>
          <button type="button" class="btn-outline copy-acct" data-idx="${i}">Salin Nomor</button>
        </div>
      `).join("");
      accountsList.querySelectorAll(".copy-acct").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = accounts[Number(btn.dataset.idx)];
          if (!item) return;
          navigator.clipboard && navigator.clipboard.writeText(item.number).catch(() => {});
          btn.textContent = "Tersalin";
          setTimeout(() => { btn.textContent = "Salin Nomor"; }, 1800);
        });
      });
    }
    const phys = cfg.gifts && cfg.gifts.physical;
    if (phys && $("giftRecipient") && $("giftAddress")) {
      $("giftRecipient").textContent = phys.recipient || "";
      $("giftAddress").textContent = phys.address || "";
      if ($("btnCopyAddress")) {
        $("btnCopyAddress").addEventListener("click", () => {
          const text = `${phys.recipient}\n${phys.address}`;
          navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {});
          $("btnCopyAddress").textContent = "Alamat Tersalin";
          setTimeout(() => { $("btnCopyAddress").textContent = "Salin Alamat"; }, 1800);
        });
      }
    }
  }

  function initGallery() {
    if (cfg.noPhotoMode || !Array.isArray(cfg.gallery) || !cfg.gallery.length) return;
    const photos = cfg.gallery;
    let activeIdx = 0;

    // Video block (Exclusive)
    if (cfg.video && cfg.video.enabled && $("videoPoster")) {
      $("videoPoster").src = cfg.video.poster || photos[0];
      if ($("videoTitle")) $("videoTitle").textContent = cfg.video.title || "";
      if ($("videoCaption")) $("videoCaption").textContent = cfg.video.caption || "";
    }

    // Collage grid
    const grid = $("galleryGrid");
    if (grid) {
      grid.innerHTML = photos.map((src, i) => `
        <div class="gallery-item" data-idx="${i}">
          <img src="${esc(src)}" alt="Foto Galeri ${i + 1}" loading="lazy">
        </div>
      `).join("");
      grid.querySelectorAll(".gallery-item").forEach((el) => {
        el.addEventListener("click", () => openLightbox(Number(el.dataset.idx)));
      });
    }

    // Rotating album (Premium)
    const albumImg = $("albumActiveImg");
    const albumCounter = $("albumCounter");
    function renderAlbum() {
      if (!albumImg) return;
      albumImg.style.opacity = "0";
      setTimeout(() => {
        albumImg.src = photos[activeIdx];
        albumImg.style.opacity = "1";
        if (albumCounter) albumCounter.textContent = `${activeIdx + 1} / ${photos.length}`;
      }, 160);
    }
    if (albumImg) {
      albumImg.src = photos[0];
      if (albumCounter) albumCounter.textContent = `1 / ${photos.length}`;
      if ($("albumPrev")) $("albumPrev").addEventListener("click", () => {
        activeIdx = (activeIdx - 1 + photos.length) % photos.length;
        renderAlbum();
      });
      if ($("albumNext")) $("albumNext").addEventListener("click", () => {
        activeIdx = (activeIdx + 1) % photos.length;
        renderAlbum();
      });
      albumImg.addEventListener("click", () => openLightbox(activeIdx));
    }

    // Minimalist horizontal album (Exclusive)
    const minGrid = $("albumGrid");
    if (minGrid) {
      minGrid.innerHTML = photos.map((src, i) => `<img src="${esc(src)}" alt="Album ${i + 1}" loading="lazy" data-idx="${i}">`).join("");
      minGrid.querySelectorAll("img").forEach((img) => {
        img.addEventListener("click", () => openLightbox(Number(img.dataset.idx)));
      });
    }

    // Lightbox prev/next
    const lb = $("lightbox");
    const lbImg = $("lbImg");
    const lbCounter = $("lbCounter");
    function openLightbox(i) {
      activeIdx = i;
      if (!lb || !lbImg) return;
      lbImg.src = photos[activeIdx];
      if (lbCounter) lbCounter.textContent = `${activeIdx + 1} / ${photos.length}`;
      lb.classList.remove("hidden");
    }
    if ($("lbClose")) $("lbClose").addEventListener("click", () => lb && lb.classList.add("hidden"));
    if ($("lbPrev")) $("lbPrev").addEventListener("click", () => openLightbox((activeIdx - 1 + photos.length) % photos.length));
    if ($("lbNext")) $("lbNext").addEventListener("click", () => openLightbox((activeIdx + 1) % photos.length));
    if (lb) lb.addEventListener("click", (e) => { if (e.target === lb) lb.classList.add("hidden"); });
  }

  function initCountdown() {
    const target = new Date(cfg.eventDateISO || "2027-07-17T08:00:00+07:00").getTime();
    function tick() {
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if ($("cdDays")) $("cdDays").textContent = String(d).padStart(2, "0");
      if ($("cdHours")) $("cdHours").textContent = String(h).padStart(2, "0");
      if ($("cdMins")) $("cdMins").textContent = String(m).padStart(2, "0");
      if ($("cdSecs")) $("cdSecs").textContent = String(s).padStart(2, "0");
    }
    tick();
    setInterval(tick, 1000);
  }

  // Repeat-on-scroll observer (intentionally never disconnects or calls unobserve)
  function initScrollReveal() {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        } else {
          entry.target.classList.remove("is-visible");
        }
      });
    }, { threshold: 0.14 });
    els.forEach((el) => obs.observe(el));
  }

  // RSVP & Public Wishes (Live Apps Script + localStorage offline fallback)
  const LS_KEY = `zar_wishes_${cfg.clientId || "default"}`;

  function readLocalWishes() {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY) || "[]");
    } catch (_) {
      return [];
    }
  }

  function saveLocalWish(item) {
    const list = readLocalWishes();
    list.unshift(item);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, 60)));
    } catch (_) { /* ignore quota */ }
  }

  function renderWishes(list) {
    const box = $("wishesList");
    if (!box) return;
    if (!list.length) {
      box.innerHTML = `<p class="muted-sm" style="text-align:center;">Jadilah yang pertama mengirimkan doa terbaik.</p>`;
      return;
    }
    box.innerHTML = list.map((w) => `
      <div class="wish-card">
        <div class="wish-head">
          <span class="wish-name">${esc(w.nama || w.name || "Tamu")}</span>
          <span class="wish-badge">${esc(w.kehadiran || w.attendance || "Hadir")}</span>
        </div>
        <p class="wish-msg">${esc(w.ucapan || w.message || "")}</p>
      </div>
    `).join("");
  }

  async function fetchWishes() {
    const local = readLocalWishes();
    if (!cfg.rsvpEndpoint) {
      renderWishes(local);
      return;
    }
    try {
      const url = `${cfg.rsvpEndpoint}?tema=${encodeURIComponent(cfg.themeName || "")}&klien=${encodeURIComponent(cfg.clientId || "")}&t=${CACHE_TTL || Date.now()}`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("fetch failed");
      const data = await res.json();
      const rows = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
      renderWishes(rows.length ? rows : local);
    } catch (_) {
      renderWishes(local);
    }
  }

  function initRsvp() {
    const form = $("rsvpForm");
    if (!form) return;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nama = ($("rsvpName").value || "").trim();
      const kehadiran = $("rsvpAttendance").value || "Hadir";
      const ucapan = ($("rsvpMessage").value || "").trim();
      const status = $("rsvpStatus");
      const btn = $("rsvpSubmit");
      if (!nama || !ucapan) return;

      const payload = {
        tema: cfg.themeName || "",
        klien: cfg.clientId || "",
        nama,
        kehadiran,
        ucapan,
        waktu: new Date().toISOString(),
      };
      btn.disabled = true;
      if (status) status.textContent = "Mengirim doa terbaik...";

      saveLocalWish(payload);
      renderWishes(readLocalWishes());

      if (cfg.rsvpEndpoint) {
        try {
          await fetch(cfg.rsvpEndpoint, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload),
          });
          if (status) status.textContent = "Terima kasih atas doa restu dan konfirmasi Anda.";
          fetchWishes();
        } catch (_) {
          if (status) status.textContent = "Ucapan tersimpan sementara di perangkat Anda.";
        }
      } else {
        if (status) status.textContent = "Terima kasih atas ucapan Anda.";
      }

      form.reset();
      btn.disabled = false;
    });
    fetchWishes();
  }

  function initOpenAndAudio() {
    const cover = $("cover");
    const btnOpen = $("btnOpen");
    const audioBtn = $("audioToggle");
    const openDur = cfg.tier === "standar" ? 1400 : 3000;

    if (btnOpen) {
      btnOpen.addEventListener("click", () => {
        attemptPlayNow(); // synchronous gesture token for Chrome Android
        if (cover) cover.classList.add("is-opening");
        document.body.classList.remove("is-locked");
        if (audioBtn) audioBtn.classList.remove("hidden");
        setTimeout(() => {
          if (cover) cover.classList.add("is-hidden");
        }, openDur);
      });
    }

    if (audioBtn && audioEl) {
      audioBtn.addEventListener("click", () => {
        if (audioEl.paused) {
          attemptPlayNow();
        } else {
          audioEl.pause();
          audioBtn.classList.remove("is-playing");
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    attachLayerFallback();
    initGuestParam();
    populateText();
    initGallery();
    initCountdown();
    initRsvp();
    initOpenAndAudio();
    initScrollReveal();
    preloadCachedMp3();
  });
})();
