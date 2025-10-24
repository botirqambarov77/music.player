// js.js - music player (DOM safe, no optional chaining)
(function () {
  "use strict";

  // format time mm:ss
  function fmtTime(sec) {
    if (!isFinite(sec) || sec <= 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  // Run after DOM ready to be safe
  window.addEventListener("DOMContentLoaded", function () {
    const songEls = Array.from(document.querySelectorAll(".song"));

    // create audio
    const audio = document.createElement("audio");
    audio.id = "audio-player";
    audio.preload = "metadata";
    // optional: audio.crossOrigin = "anonymous";
    document.body.appendChild(audio);

    // Inject player HTML
    const playerHTML = `
      <div id="mini-player" class="mini-player" aria-label="Music player">
        <div class="now">
          <button id="prevBtn" class="ctl" title="Oldingi">⏮</button>
          <button id="playBtn" class="ctl" title="Play / Pause">▶️</button>
          <button id="nextBtn" class="ctl" title="Keyingi">⏭</button>
          <div class="meta">
            <div id="nowTitle" class="nowTitle">—</div>
            <div class="time">
              <span id="curTime">0:00</span> / <span id="durTime">0:00</span>
            </div>
          </div>
        </div>
        <div id="progressWrap" class="progressWrap" aria-hidden="false" title="Bosib izlash">
          <div id="progress" class="progress"></div>
        </div>
        <div class="vol">
          <input id="vol" type="range" min="0" max="1" step="0.01" value="1" aria-label="Volume">
        </div>
      </div>
    `;
    const temp = document.createElement("div");
    temp.innerHTML = playerHTML;
    document.body.appendChild(temp.firstElementChild);

    // Inject minimal styles for the mini-player
    const style = document.createElement("style");
    style.textContent = `
      #mini-player {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        width: 520px;
        max-width: calc(100% - 40px);
        background: rgba(255,255,255,0.95);
        border-radius: 12px;
        padding: 8px 12px;
        box-shadow: 0 6px 20px rgba(0,0,0,0.18);
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-family: system-ui, sans-serif;
        color: #111;
        z-index: 9999;
      }
      .mini-player .now { display: flex; align-items: center; gap: 12px; }
      .ctl {
        border: none;
        background: transparent;
        font-size: 20px;
        cursor: pointer;
        user-select: none;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .nowTitle { font-weight: 600; min-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .time { font-size: 13px; color: #333; opacity: 0.8; }
      .progressWrap { height: 8px; background: #e6e6e6; border-radius: 6px; cursor: pointer; width: 100%; overflow: hidden; }
      .progress { height: 100%; width: 0%; background: linear-gradient(90deg, #ff8a00, #ff5a00); border-radius: 6px; transition: width 0.08s linear; }
      .vol input { width: 120px; }
      @media (max-width: 520px) {
        #mini-player { width: calc(100% - 24px); left: 12px; transform: none; }
      }
    `;
    document.head.appendChild(style);

    // Elements
    const playBtn = document.getElementById("playBtn");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const nowTitle = document.getElementById("nowTitle");
    const curTimeEl = document.getElementById("curTime");
    const durTimeEl = document.getElementById("durTime");
    const progressWrap = document.getElementById("progressWrap");
    const progressEl = document.getElementById("progress");
    const volEl = document.getElementById("vol");

    let currentIndex = 0;
    let isPlaying = false;

    if (songEls.length === 0) {
      nowTitle.textContent = "Playlist bo'sh — .song elementlar qo'shing";
    }

    function loadSong(index, autoplay) {
      if (!Number.isInteger(index) || index < 0 || index >= songEls.length) return;
      currentIndex = index;
      const el = songEls[index];

      // highlight
      songEls.forEach(s => s.classList.remove("active"));
      el.classList.add("active");

      const title = (el.textContent || "").trim() || "Unknown track";
      nowTitle.textContent = title;

      const src = (el.getAttribute("data-src") || "").trim();
      if (src !== "") {
        // set src and optionally play
        audio.src = src;
        durTimeEl.textContent = "…";
        if (autoplay) {
          // try to play and log errors
          playAudio();
        }
      } else {
        // prompt file picker
        const fi = document.createElement("input");
        fi.type = "file";
        fi.accept = "audio/*";
        fi.style.display = "none";
        document.body.appendChild(fi);
        fi.addEventListener("change", function (e) {
          const files = e.target.files;
          if (!files || files.length === 0) {
            document.body.removeChild(fi);
            return;
          }
          const f = files[0];
          const url = URL.createObjectURL(f);
          el.setAttribute("data-src", url);
          audio.src = url;
          if (!el.textContent.trim()) el.textContent = f.name;
          document.body.removeChild(fi);
          if (autoplay) playAudio();
        }, { once: true });
        fi.click();
      }
    }

    function playAudio() {
      if (!audio.src) {
        console.info("Hech qanday trek yuklanmagan. Iltimos trekni bosing.");
        return;
      }
      audio.play().then(() => {
        isPlaying = true;
        playBtn.textContent = "⏸";
      }).catch((err) => {
        console.warn("audio.play() xatolik berdi:", err);
        // brauzer autoplay qoidalari bo'lsa, foydalanuvchiga eslatish mumkin
      });
    }

    function pauseAudio() {
      audio.pause();
      isPlaying = false;
      playBtn.textContent = "▶️";
    }

    // Attach click to song elements
    songEls.forEach((s, i) => {
      s.style.cursor = "pointer";
      s.addEventListener("click", function () {
        if (i === currentIndex && isPlaying) {
          pauseAudio();
        } else {
          loadSong(i, true);
        }
      });
    });

    // Controls
    playBtn.addEventListener("click", function () {
      if (!audio.src) {
        loadSong(currentIndex, true);
        return;
      }
      if (isPlaying) pauseAudio();
      else playAudio();
    });
    prevBtn.addEventListener("click", function () {
      if (songEls.length === 0) return;
      const prev = (currentIndex - 1 + songEls.length) % songEls.length;
      loadSong(prev, true);
    });
    nextBtn.addEventListener("click", function () {
      if (songEls.length === 0) return;
      const nxt = (currentIndex + 1) % songEls.length;
      loadSong(nxt, true);
    });

    audio.addEventListener("timeupdate", function () {
      curTimeEl.textContent = fmtTime(audio.currentTime);
      durTimeEl.textContent = fmtTime(audio.duration);
      const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
      progressEl.style.width = Math.max(0, Math.min(100, pct)) + "%";
    });

    audio.addEventListener("loadedmetadata", function () {
      durTimeEl.textContent = fmtTime(audio.duration);
    });

    audio.addEventListener("ended", function () {
      if (songEls.length === 0) return;
      const nxt = (currentIndex + 1) % songEls.length;
      loadSong(nxt, true);
    });

    // Seek
    progressWrap.addEventListener("click", function (e) {
      if (!audio.duration) return;
      const rect = progressWrap.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const pct = Math.max(0, Math.min(1, x / rect.width));
      audio.currentTime = pct * audio.duration;
    });

    // Volume
    volEl.addEventListener("input", function (e) {
      const v = parseFloat(e.target.value);
      if (!Number.isFinite(v)) return;
      audio.volume = Math.max(0, Math.min(1, v));
    });

    // Space toggles play/pause
    window.addEventListener("keydown", function (e) {
      const activeEl = document.activeElement;
      const tag = activeEl && activeEl.tagName ? activeEl.tagName.toUpperCase() : "";
      if (e.code === "Space" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        if (isPlaying) pauseAudio(); else playAudio();
      }
    });

    // Load first track but don't autoplay (to avoid browser block)
    if (songEls.length > 0) {
      loadSong(0, false);
    }
  });
})();
