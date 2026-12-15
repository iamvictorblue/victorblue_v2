// Victor Blue: interactions. No libraries.
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var body = document.body;
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---- show announcements take themselves down after the date (data-until) ---- */
  $$("[data-until]").forEach(function (el) {
    if (Date.now() > Date.parse(el.dataset.until)) el.remove();
  });

  /* ---- corners recolor for light/dark sections ---- */
  var toned = $$("[data-tone]");
  function toneAt(y) {
    for (var i = 0; i < toned.length; i++) {
      var r = toned[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) return toned[i].dataset.tone;
    }
    return "dark";
  }

  /* ---- scrolling flips the record over: front cover -> back cover ---- */
  var cover = document.querySelector(".cover");
  var canFlip = cover && !reduce && window.CSS && CSS.supports("transform-style", "preserve-3d");
  if (canFlip) cover.classList.add("can-flip");
  function flip() {
    var r = cover.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    var p = span > 0 ? Math.min(Math.max(-r.top / (span * 0.8), 0), 1) : 0;
    p = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;   // ease in-out
    cover.style.setProperty("--p", p.toFixed(4));
    cover.style.setProperty("--lift", Math.sin(p * Math.PI).toFixed(4));
    cover.dataset.tone = p > 0.5 ? "dark" : "light";
    cover.classList.toggle("is-turned", p > 0.3);
  }

  /* ---- the corner word for the section you're in gets a glowing dot ---- */
  var corners = $$(".corners .c");
  var marked = corners.map(function (c) { return document.querySelector(c.getAttribute("href")); });

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var h = window.innerHeight;
      if (canFlip) flip();
      if (cover) body.classList.toggle("past-cover", cover.getBoundingClientRect().bottom < h * 0.6);
      body.dataset.top = toneAt(40);
      body.dataset.bot = toneAt(h * 0.74);
      corners.forEach(function (c, i) {
        var r = marked[i] && marked[i].getBoundingClientRect();
        c.classList.toggle("is-here", !!r && r.top <= h * 0.45 && r.bottom > h * 0.45);
      });
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---- mini player: Spotify's embed, driven by its iFrame API so a song title plays that song ---- */
  var dock = document.getElementById("dock");
  var dockBtn = document.getElementById("dock-btn");
  var dockPlayer = document.getElementById("dock-player");
  var ALBUM = "spotify:album:2OKTEAeKD6VQK2gPjYBDTl";
  var spotify = null, want = null, apiAsked = false;
  function embedUrl(uri) {
    var parts = uri.split(":");   // spotify:track:ID -> /embed/track/ID
    return "https://open.spotify.com/embed/" + parts[1] + "/" + parts[2] + "?utm_source=generator&theme=0";
  }
  function plainFrame(uri) {   // no API? a regular embed still works, you just press play yourself
    dockPlayer.innerHTML = "";
    var f = document.createElement("iframe");
    f.src = embedUrl(uri);
    f.title = "Victor Blue en Spotify";
    f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    dockPlayer.appendChild(f);
  }
  function load(uri, play) {
    if (spotify) { spotify.loadUri(uri); if (play) spotify.play(); return; }
    want = { uri: uri, play: play };
    if (apiAsked) return;
    apiAsked = true;
    var fallback = setTimeout(function () { if (!spotify) plainFrame(want.uri); }, 6000);
    window.onSpotifyIframeApiReady = function (api) {
      var host = document.createElement("div");
      dockPlayer.innerHTML = "";
      dockPlayer.appendChild(host);
      api.createController(host, { uri: want.uri, width: "100%", height: 152 }, function (c) {
        clearTimeout(fallback);
        spotify = c;
        c.addListener("ready", function () { if (want && want.play) c.play(); want = null; });
      });
    };
    var sc = document.createElement("script");
    sc.src = "https://open.spotify.com/embed/iframe-api/v1";
    sc.async = true;
    sc.onerror = function () { clearTimeout(fallback); plainFrame(want.uri); };
    document.head.appendChild(sc);
  }
  function openDock(open) {
    if (open && !apiAsked) load(ALBUM, false);
    dockPlayer.hidden = !open;
    dock.classList.toggle("is-open", open);
    dockBtn.setAttribute("aria-expanded", String(open));
  }
  var spun = false;   // a spin of the record isn't a click
  dockBtn.addEventListener("click", function () {
    if (spun) { spun = false; return; }
    openDock(dockPlayer.hidden);
  });
  $$("[data-play]").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("[data-play].is-playing").forEach(function (x) { x.classList.remove("is-playing"); x.parentNode.classList.remove("is-on"); });
      b.classList.add("is-playing");
      b.parentNode.classList.add("is-on");
      if (b.dataset.play) load(b.dataset.play, true);
      openDock(true);
    });
  });

  /* ---- grab the record and spin it ---- */
  var rec = dock.querySelector(".rec");
  if (rec) {
    var angle = 0, vel = 0, held = false, last = 0, lastT = 0, travel = 0, coast = 0;
    var angleAt = function (e) {
      var r = rec.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    };
    var paint = function () { rec.style.setProperty("--spin", angle.toFixed(1) + "deg"); };
    rec.addEventListener("pointerdown", function (e) {
      if (!dock.classList.contains("is-open")) return;
      held = true; travel = 0; vel = 0;
      last = angleAt(e); lastT = e.timeStamp;
      cancelAnimationFrame(coast);
      rec.classList.add("is-held"); rec.classList.remove("is-coasting");
      rec.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    rec.addEventListener("pointermove", function (e) {
      if (!held) return;
      var a = angleAt(e), d = a - last;
      if (d > 180) d -= 360; else if (d < -180) d += 360;
      angle += d; travel += Math.abs(d);
      var dt = Math.max(e.timeStamp - lastT, 1);
      vel = vel * 0.6 + (d / dt * 16) * 0.4;   // degrees per frame
      last = a; lastT = e.timeStamp;
      paint();
    });
    var letGo = function () {
      if (!held) return;
      held = false;
      rec.classList.remove("is-held");
      if (travel > 6) spun = true;   // swallow the click that follows
      setTimeout(function () { spun = false; }, 400);
      if (reduce || Math.abs(vel) < 0.5) return;
      rec.classList.add("is-coasting");
      (function glide() {
        vel *= 0.965; angle += vel; paint();
        if (Math.abs(vel) > 0.3) coast = requestAnimationFrame(glide);
        else rec.classList.remove("is-coasting");
      })();
    };
    rec.addEventListener("pointerup", letGo);
    rec.addEventListener("pointercancel", letGo);
  }

  /* ---- cursor: a glowing dot from the cover ---- */
  var cursor = document.querySelector(".cursor");
  if (finePointer && !reduce && cursor) {
    var mx = -100, my = -100, cx = -100, cy = -100;
    window.addEventListener("pointermove", function (e) {
      mx = e.clientX; my = e.clientY;
      cursor.classList.add("is-on");
      cursor.classList.toggle("is-big", !!e.target.closest("a, button, .item"));
    });
    document.addEventListener("pointerleave", function () { cursor.classList.remove("is-on"); });
    (function loop() {
      cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18;
      cursor.style.transform = "translate(" + cx + "px," + cy + "px)";
      requestAnimationFrame(loop);
    })();
  }

  /* ---- videos only play while on screen ---- */
  var vids = $$("video");
  if ("IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && !reduce) {
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { rootMargin: "100px" });
    vids.forEach(function (v) { v.removeAttribute("autoplay"); vio.observe(v); });

    /* things land as they scroll in */
    var lio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); lio.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    $$(".screen, .stickers li, .wall-title, .tag, .victor__text, .nunca__title, .credits dl, .mark, .victor__mark, .recap, .rollo").forEach(function (el, i) {
      el.classList.add("land");
      el.style.setProperty("--delay", ((i % 4) * 0.07) + "s");
      lio.observe(el);
    });
  }

  /* ---- YouTube: real player only on click ---- */
  $$(".yt").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.className = "yt-frame";
      f.src = "https://www.youtube-nocookie.com/embed/" + btn.dataset.id + "?autoplay=1&rel=0";
      f.title = btn.dataset.title;
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      btn.replaceWith(f);
    });
  });

  /* ---- the wall: drag stuff around (mouse/pen), tap posters to enlarge ---- */
  var lightbox = document.getElementById("lightbox");
  var lbImg = lightbox && lightbox.querySelector("img");
  var z = 10;
  function enlarge(item) {
    if (!item.dataset.full || !lightbox || typeof lightbox.showModal !== "function") return;
    var img = item.querySelector("img");
    lbImg.src = item.dataset.full;
    lbImg.alt = img ? img.alt : "";
    lightbox.showModal();
  }
  $$(".wall .item").forEach(function (item) {
    var startX, startY, baseX, baseY, moved, dragging = false;
    item.addEventListener("pointerdown", function (e) {
      if (e.target.closest("a, input, textarea, button, label")) return;
      startX = e.clientX; startY = e.clientY; moved = false;
      baseX = parseFloat(item.style.getPropertyValue("--dx")) || 0;
      baseY = parseFloat(item.style.getPropertyValue("--dy")) || 0;
      item.style.zIndex = ++z;
      // touch scrolls the page; only mouse/pen drags (and only where items are free-floating)
      dragging = e.pointerType !== "touch" && getComputedStyle(item).position === "absolute";
      if (dragging) { item.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    item.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 5) { moved = true; item.classList.add("is-dragging"); }
      if (moved) {
        item.style.setProperty("--dx", baseX + dx + "px");
        item.style.setProperty("--dy", baseY + dy + "px");
      }
    });
    function end() {
      if (!dragging) return;
      dragging = false;
      item.classList.remove("is-dragging");
    }
    item.addEventListener("pointerup", end);
    item.addEventListener("pointercancel", end);
    item.addEventListener("click", function () { if (!moved) enlarge(item); });
  });
  /* ---- the roll of film: slide it (drag with a mouse), tap a frame to see it big ---- */
  var strip = document.querySelector(".rollo__strip");
  if (strip) {
    var sx = 0, sl = 0, pulled = false, grabbing = false;
    strip.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      grabbing = true; pulled = false; sx = e.clientX; sl = strip.scrollLeft;
    });
    window.addEventListener("pointermove", function (e) {
      if (!grabbing) return;
      var dx = e.clientX - sx;
      if (!pulled && Math.abs(dx) > 5) { pulled = true; strip.classList.add("is-grabbing"); }
      if (pulled) strip.scrollLeft = sl - dx;
    });
    window.addEventListener("pointerup", function () {
      if (!grabbing) return;
      grabbing = false;
      strip.classList.remove("is-grabbing");
      setTimeout(function () { pulled = false; }, 0);
    });
    $$(".rollo__frame").forEach(function (f) {
      f.addEventListener("click", function () { if (!pulled) enlarge(f); });
    });
  }

  /* ---- fans write on the blank note; Netlify Forms keeps them ---- */
  var fan = document.querySelector(".fannote");
  if (fan) {
    var said = fan.querySelector(".fannote__done");
    fan.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = fan.querySelector("button");
      btn.disabled = true;
      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(fan)).toString()
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        fan.classList.add("is-sent");
        said.textContent = "¡pegada! si victor la escoge, aparece aquí en la pared.";
        if (window.gtag) gtag("event", "fan_note");
      }).catch(function () {
        said.textContent = "no se pudo pegar. intenta otra vez.";
        btn.disabled = false;
      });
    });
  }

  /* the recap plays muted on its own; tap for sound */
  var recap = document.querySelector(".recap");
  if (recap) {
    var rv = recap.querySelector("video"), rb = recap.querySelector(".recap__sound");
    recap.querySelector(".recap__screen").addEventListener("click", function () {
      rv.muted = !rv.muted;
      if (!rv.muted) { var pp = rv.play(); if (pp && pp.catch) pp.catch(function () {}); }
      recap.classList.toggle("is-loud", !rv.muted);
      rb.setAttribute("aria-pressed", String(!rv.muted));
    });
  }
  var gig = document.querySelector(".gig__poster");
  if (gig) gig.addEventListener("click", function () { enlarge(gig); });
  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox || e.target.closest(".lightbox__close")) lightbox.close();
    });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
