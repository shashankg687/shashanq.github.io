(function () {
  var prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function launchSparkleBurst(originX, originY) {
    if (prefersReducedMotion) return;

    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.width = "100vw";
    canvas.style.height = "100vh";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "99999";
    document.body.appendChild(canvas);

    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = window.innerWidth;
    var height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    var cx = typeof originX === "number" ? originX : width / 2;
    var cy = typeof originY === "number" ? originY : Math.min(height * 0.28, 220);

    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    var colors = isDark
      ? ["#BFF549", "#FFFFFF", "#38BDF8", "#FACC15", "#A3E635"]
      : ["#4D7C0F", "#84CC16", "#0284C7", "#EAB308", "#0F172A"];

    var particles = [];
    var count = 56;
    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      var speed = 2.8 + Math.random() * 6.5;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        size: 2.2 + Math.random() * 3.6,
        color: colors[i % colors.length],
        alpha: 1,
        decay: 0.015 + Math.random() * 0.012,
        star: i % 3 === 0
      });
    }

    var startTime = performance.now();
    var maxDuration = 1250;

    function drawStar(x, y, r, color, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (var j = 0; j < 4; j++) {
        var a = (j * Math.PI) / 2;
        ctx.lineTo(x + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.8);
        ctx.lineTo(x + Math.cos(a + Math.PI / 4) * r * 0.65, y + Math.sin(a + Math.PI / 4) * r * 0.65);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function tick(now) {
      var elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      var alive = false;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.11;
        p.vx *= 0.985;
        p.alpha -= p.decay;
        if (p.alpha > 0.02) {
          alive = true;
          if (p.star) {
            drawStar(p.x, p.y, p.size, p.color, p.alpha);
          } else {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      if (alive && elapsed < maxDuration) {
        requestAnimationFrame(tick);
      } else if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    }

    requestAnimationFrame(tick);
  }

  function initSparkles() {
    var shouldBurstOnLoad = false;
    try {
      if (!sessionStorage.getItem("ql_welcomed")) {
        sessionStorage.setItem("ql_welcomed", "1");
        shouldBurstOnLoad = true;
      }
      if (sessionStorage.getItem("ql_nav_sparkle") === "1") {
        sessionStorage.removeItem("ql_nav_sparkle");
        shouldBurstOnLoad = true;
      }
    } catch (e) {
      shouldBurstOnLoad = true;
    }

    if (shouldBurstOnLoad) {
      setTimeout(function () {
        launchSparkleBurst();
      }, 250);
    }

    var wasHidden = false;
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") {
        wasHidden = true;
      } else if (document.visibilityState === "visible" && wasHidden) {
        wasHidden = false;
        launchSparkleBurst();
      }
    });

    var nav = document.getElementById("site-nav");
    if (nav) {
      nav.addEventListener("click", function (ev) {
        var link = ev.target.closest("a");
        if (!link) return;
        var href = link.getAttribute("href") || "";
        if (!href || link.getAttribute("role") === "button") return;

        var rect = link.getBoundingClientRect();
        var lx = rect.left + rect.width / 2;
        var ly = rect.bottom + 10;

        if (href.indexOf("#") !== -1) {
          try {
            var parsed = new URL(link.href, window.location.href);
            if (parsed.pathname.replace(/\/$/, "") === window.location.pathname.replace(/\/$/, "")) {
              launchSparkleBurst(lx, ly);
              return;
            }
          } catch (e) {}
        }
        try {
          sessionStorage.setItem("ql_nav_sparkle", "1");
        } catch (e) {}
      });
    }
  }

  function initVisitorCounter() {
    var el = document.getElementById("visitor-counter");
    if (!el) return;

    var VISITOR_OFFSET = 1247;
    var cached = null;
    var alreadyCounted = false;
    try {
      cached = sessionStorage.getItem("ql_visitor_count");
      alreadyCounted = sessionStorage.getItem("ql_counted") === "1";
    } catch (e) {}

    if (alreadyCounted && cached && Number(cached) > 1000) {
      el.textContent = "VISITOR #" + Number(cached).toLocaleString();
      return;
    }

    var endpoint = alreadyCounted
      ? "https://abacus.jasoncameron.dev/get/qurious-labs-iiti/visits"
      : "https://abacus.jasoncameron.dev/hit/qurious-labs-iiti/visits";

    fetch(endpoint, { method: "GET" })
      .then(function (res) {
        if (!res.ok) throw new Error("Counter unavailable");
        return res.json();
      })
      .then(function (data) {
        if (data && typeof data.value === "number") {
          var displayCount = VISITOR_OFFSET + data.value;
          try {
            sessionStorage.setItem("ql_counted", "1");
            sessionStorage.setItem("ql_visitor_count", String(displayCount));
          } catch (e) {}
          el.textContent = "VISITOR #" + displayCount.toLocaleString();
        }
      })
      .catch(function () {
        el.textContent = "";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initSparkles();
      initVisitorCounter();
    });
  } else {
    initSparkles();
    initVisitorCounter();
  }
})();
