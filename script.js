document.documentElement.classList.add("js-ready");

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const isReducedMotion = () => reducedMotionQuery.matches;

const siteHeader = document.querySelector("#site-header");
const scrollProgress = document.querySelector("#scroll-progress");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-navigation");
const currentYear = document.querySelector("#current-year");
const subscribeDialog = document.querySelector("#subscribe-dialog");
const closeSubscribe = subscribeDialog.querySelector("[data-close-subscribe]");
const planStatus = subscribeDialog.querySelector("#plan-status");

/* =========================================================
   1. Navigation & Mobile Menu
   ========================================================= */
const closeMobileMenu = () => {
  menuToggle.setAttribute("aria-expanded", "false");
  navigation.classList.remove("is-open");
};

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  navigation.classList.toggle("is-open", !isExpanded);
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    closeMobileMenu();
  }
});

document.addEventListener("click", (event) => {
  if (
    navigation.classList.contains("is-open") &&
    !navigation.contains(event.target) &&
    !menuToggle.contains(event.target)
  ) {
    closeMobileMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navigation.classList.contains("is-open")) {
    closeMobileMenu();
    if (!subscribeDialog.open) {
      menuToggle.focus();
    }
  }
});

/* =========================================================
   2. Subscribe Dialog (with reduced-motion & fallback close)
   ========================================================= */
let closeFallbackTimer;

const finishClosingDialog = () => {
  clearTimeout(closeFallbackTimer);
  subscribeDialog.classList.remove("is-closing");
  if (subscribeDialog.open) {
    subscribeDialog.close();
  }
};

document.querySelectorAll("[data-open-subscribe]").forEach((button) => {
  button.addEventListener("click", () => {
    clearTimeout(closeFallbackTimer);
    subscribeDialog.classList.remove("is-closing");
    planStatus.textContent = "";
    subscribeDialog.showModal();
  });
});

const closeSubscriptionDialog = () => {
  if (!subscribeDialog.open || subscribeDialog.classList.contains("is-closing")) {
    return;
  }
  if (isReducedMotion()) {
    finishClosingDialog();
    return;
  }
  subscribeDialog.classList.add("is-closing");
  closeFallbackTimer = setTimeout(finishClosingDialog, 320);
};

subscribeDialog.addEventListener("animationend", (event) => {
  if (event.target === subscribeDialog && event.animationName === "dialog-exit") {
    finishClosingDialog();
  }
});

subscribeDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeSubscriptionDialog();
});

closeSubscribe.addEventListener("click", closeSubscriptionDialog);

subscribeDialog.querySelectorAll("[data-plan-choice]").forEach((button) => {
  button.addEventListener("click", () => {
    planStatus.textContent = `${button.dataset.planChoice} selected for preview. This preview does not process payments or activate plan benefits.`;
  });
});

subscribeDialog.addEventListener("click", (event) => {
  if (event.target === subscribeDialog) {
    closeSubscriptionDialog();
  }
});

/* =========================================================
   3. Convert JPEG Logo into Crisp Transparent 3D Extrusion
      (gracefully falls back to CSS filter on file:// origin)
   ========================================================= */
const logoExtrude = document.querySelector("#logo-extrude");

const buildTransparentLogoAssets = (img) => {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;

  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const ctx = work.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);

  let imageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }

  const data = imageData.data;
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  const alphaMask = new Uint8ClampedArray(w * h);

  // Checkerboard background is light gray/white (>= 180); calligraphy ink is dark.
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    let alpha = 0;
    if (lum <= 72) {
      alpha = 255;
    } else if (lum < 176) {
      alpha = Math.round(((176 - lum) / 104) * 255);
    }
    alphaMask[p] = alpha;
    if (alpha > 24) {
      const x = p % w;
      const y = (p - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  const rawW = maxX - minX + 1;
  const rawH = maxY - minY + 1;
  const pad = Math.round(Math.max(rawW, rawH) * 0.12);
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(w - cropX, rawW + pad * 2);
  const cropH = Math.min(h - cropY, rawH + pad * 2);
  const size = Math.max(cropW, cropH);
  const offsetX = Math.round((size - cropW) / 2);
  const offsetY = Math.round((size - cropH) / 2);

  const makeLayerUrl = (topColor, midColor, botColor) => {
    const out = document.createElement("canvas");
    out.width = size;
    out.height = size;
    const octx = out.getContext("2d");
    const layer = octx.createImageData(size, size);
    const ld = layer.data;

    for (let y = 0; y < cropH; y += 1) {
      const t = y / Math.max(1, cropH - 1);
      const cA = t < 0.5 ? topColor : midColor;
      const cB = t < 0.5 ? midColor : botColor;
      const k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      const r = Math.round(cA[0] + (cB[0] - cA[0]) * k);
      const g = Math.round(cA[1] + (cB[1] - cA[1]) * k);
      const b = Math.round(cA[2] + (cB[2] - cA[2]) * k);

      for (let x = 0; x < cropW; x += 1) {
        const srcIdx = (cropY + y) * w + (cropX + x);
        const alpha = alphaMask[srcIdx];
        if (!alpha) continue;
        const dstIdx = ((offsetY + y) * size + (offsetX + x)) * 4;
        ld[dstIdx] = r;
        ld[dstIdx + 1] = g;
        ld[dstIdx + 2] = b;
        ld[dstIdx + 3] = alpha;
      }
    }

    octx.putImageData(layer, 0, 0);
    return out.toDataURL("image/png");
  };

  return {
    front: makeLayerUrl([255, 255, 255], [235, 236, 242], [178, 180, 192]),
    sideLight: makeLayerUrl([196, 198, 208], [136, 138, 150], [88, 90, 100]),
    sideDark: makeLayerUrl([104, 106, 118], [62, 64, 74], [32, 34, 42]),
    back: makeLayerUrl([58, 60, 68], [38, 40, 46], [24, 24, 30]),
  };
};

const hydrate3DLogo = () => {
  if (!logoExtrude) return;
  const loader = new Image();
  loader.onload = () => {
    const assets = buildTransparentLogoAssets(loader);
    if (!assets) {
      logoExtrude.classList.add("is-fallback");
      return;
    }

    // Upgrade header & footer logo marks to the clean cropped PNG
    document.querySelectorAll(".js-logo-img").forEach((img) => {
      img.src = assets.front;
      img.classList.add("is-clean");
    });

    // Build stacked 3D extruded calligraphy emblem
    const frag = document.createDocumentFragment();
    const glow = document.createElement("img");
    glow.className = "logo-slice logo-slice-glow";
    glow.src = assets.front;
    glow.alt = "";
    glow.style.transform = "translateZ(-18px) scale(1.06)";
    frag.appendChild(glow);

    const depthCount = 13;
    for (let i = 0; i < depthCount; i += 1) {
      const slice = document.createElement("img");
      slice.className = "logo-slice";
      const z = -12 + i * 2.2;
      if (i === depthCount - 1) {
        slice.src = assets.front;
        slice.classList.add("logo-slice-front");
      } else if (i === 0) {
        slice.src = assets.back;
      } else if (i > depthCount * 0.55) {
        slice.src = assets.sideLight;
      } else {
        slice.src = assets.sideDark;
      }
      slice.alt = "";
      slice.style.transform = `translateZ(${z.toFixed(1)}px)`;
      frag.appendChild(slice);
    }

    logoExtrude.replaceChildren(frag);
  };
  loader.onerror = () => {
    logoExtrude.classList.add("is-fallback");
  };
  loader.src = "assets/logo.jpeg";
};

hydrate3DLogo();

/* =========================================================
   4. Interactive 3D Logo Stage + Scroll-Driven Parallax
   ========================================================= */
const logoStage = document.querySelector("#logo-stage");
const logoRig = document.querySelector("#logo-rig");
const medallionSheen = document.querySelector("#medallion-sheen");
const heroSection = document.querySelector(".hero");
const heroCopy = document.querySelector("#hero-copy");
const heroVisual = document.querySelector("#hero-visual");
const aboutSection = document.querySelector("#about");
const aboutRing1 = document.querySelector(".about-ring-1");
const aboutRing2 = document.querySelector(".about-ring-2");

let targetRX = 0;
let targetRY = 0;
let currentRX = 0;
let currentRY = 0;
let dragOffsetX = 0;
let dragOffsetY = 0;
let isDragging = false;
let lastPointerX = 0;
let lastPointerY = 0;
let scrollYVal = window.scrollY;
let heroProgress = 0;
let aboutProgress = 0;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

if (logoStage) {
  logoStage.addEventListener("pointermove", (event) => {
    if (isReducedMotion()) return;
    const rect = logoStage.getBoundingClientRect();
    const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1);

    if (isDragging) {
      dragOffsetY += (event.clientX - lastPointerX) * 0.45;
      dragOffsetX = clamp(dragOffsetX - (event.clientY - lastPointerY) * 0.32, -32, 32);
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
    } else {
      targetRY = (nx - 0.5) * 38;
      targetRX = -(ny - 0.5) * 28;
    }

    if (medallionSheen) {
      medallionSheen.style.setProperty("--sx", `${(nx * 100).toFixed(1)}%`);
      medallionSheen.style.setProperty("--sy", `${(ny * 100).toFixed(1)}%`);
    }
  });

  logoStage.addEventListener("pointerdown", (event) => {
    if (isReducedMotion()) return;
    isDragging = true;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    logoStage.classList.add("is-dragging");
    logoStage.setPointerCapture(event.pointerId);
  });

  const endDrag = () => {
    isDragging = false;
    logoStage.classList.remove("is-dragging");
  };
  logoStage.addEventListener("pointerup", endDrag);
  logoStage.addEventListener("pointercancel", endDrag);
  logoStage.addEventListener("pointerleave", () => {
    if (!isDragging) {
      targetRX = 0;
      targetRY = 0;
    }
  });
}

const updateScrollMetrics = () => {
  scrollYVal = window.scrollY;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = clamp(scrollYVal / maxScroll, 0, 1);
  if (scrollProgress) {
    scrollProgress.style.transform = `scaleX(${progress.toFixed(4)})`;
  }
  if (siteHeader) {
    siteHeader.classList.toggle("is-scrolled", scrollYVal > 36);
  }
  if (heroSection) {
    const h = heroSection.offsetHeight || window.innerHeight;
    heroProgress = clamp(scrollYVal / h, 0, 1.2);
  }
  if (aboutSection) {
    const rect = aboutSection.getBoundingClientRect();
    const vh = window.innerHeight;
    aboutProgress = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
  }
};

window.addEventListener("scroll", updateScrollMetrics, { passive: true });
window.addEventListener("resize", updateScrollMetrics, { passive: true });
updateScrollMetrics();

const startTime = performance.now();
const animateScene = (now) => {
  if (!isReducedMotion()) {
    const elapsed = (now - startTime) * 0.001;

    // Smooth autonomous breathing + float + pointer/drag spring
    const idleRY = Math.sin(elapsed * 0.55) * 14;
    const idleRX = Math.cos(elapsed * 0.42) * 8;
    const floatY = Math.sin(elapsed * 1.15) * 9;

    const scrollRY = heroProgress * 54;
    const scrollRX = heroProgress * -16;

    const goalRY = idleRY + targetRY + dragOffsetY + scrollRY;
    const goalRX = clamp(idleRX + targetRX + dragOffsetX + scrollRX, -45, 45);

    currentRY += (goalRY - currentRY) * 0.075;
    currentRX += (goalRX - currentRX) * 0.075;

    if (!isDragging) {
      dragOffsetY *= 0.996;
      dragOffsetX *= 0.985;
    }

    if (logoRig) {
      logoRig.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0) rotateX(${currentRX.toFixed(2)}deg) rotateY(${currentRY.toFixed(2)}deg)`;
    }

    // Hero scroll parallax
    if (heroCopy) {
      const copyY = heroProgress * -42;
      const copyAlpha = clamp(1 - heroProgress * 0.9, 0.15, 1);
      heroCopy.style.transform = `translate3d(0, ${copyY.toFixed(1)}px, 0)`;
      heroCopy.style.opacity = copyAlpha.toFixed(3);
    }
    if (heroVisual) {
      const visY = heroProgress * 34;
      const visScale = clamp(1 - heroProgress * 0.09, 0.88, 1);
      heroVisual.style.transform = `translate3d(0, ${visY.toFixed(1)}px, 0) scale(${visScale.toFixed(3)})`;
    }

    // About concentric Arabic seal scroll-driven rotation
    if (aboutRing1 && aboutRing2) {
      const angle = (aboutProgress - 0.5) * 140;
      aboutRing1.style.transform = `rotate(${angle.toFixed(1)}deg)`;
      aboutRing2.style.transform = `rotate(${(-angle * 1.35).toFixed(1)}deg)`;
    }
  } else {
    if (logoRig) logoRig.style.transform = "";
    if (heroCopy) {
      heroCopy.style.transform = "";
      heroCopy.style.opacity = "";
    }
    if (heroVisual) heroVisual.style.transform = "";
  }

  requestAnimationFrame(animateScene);
};
requestAnimationFrame(animateScene);

/* =========================================================
   5. Scroll Reveal Observer
   ========================================================= */
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !isReducedMotion()) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

/* =========================================================
   6. 3D Pointer Tilt & Spotlight Cards (desktop fine pointer)
   ========================================================= */
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".spotlight-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      if (isReducedMotion()) return;
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      card.style.setProperty("--mx", `${x.toFixed(1)}px`);
      card.style.setProperty("--my", `${y.toFixed(1)}px`);

      if (card.classList.contains("tilt-card")) {
        const rx = -((y / rect.height) - 0.5) * 7;
        const ry = ((x / rect.width) - 0.5) * 7;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      }
    });

    card.addEventListener("pointerleave", () => {
      if (card.classList.contains("tilt-card")) {
        card.style.transform = "";
      }
    });
  });
}

/* =========================================================
   7. Subtle Ambient Celestial Dust Canvas
   ========================================================= */
const ambientCanvas = document.querySelector("#ambient-canvas");
if (ambientCanvas && !isReducedMotion()) {
  const ctx = ambientCanvas.getContext("2d");
  let width = 0;
  let height = 0;
  let particles = [];

  const resizeCanvas = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    ambientCanvas.width = Math.round(width * dpr);
    ambientCanvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(54, Math.max(24, Math.round((width * height) / 26000)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.4 + 0.4,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -(Math.random() * 0.22 + 0.05),
      depth: Math.random() * 0.5 + 0.25,
      alpha: Math.random() * 0.36 + 0.1,
    }));
  };

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas, { passive: true });

  const renderParticles = () => {
    if (isReducedMotion()) return;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -8) {
        p.y = height + 8;
        p.x = Math.random() * width;
      }
      if (p.x < -8) p.x = width + 8;
      if (p.x > width + 8) p.x = -8;

      const py = ((p.y - scrollYVal * p.depth * 0.14) % height + height) % height;
      ctx.beginPath();
      ctx.arc(p.x, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(renderParticles);
  };
  requestAnimationFrame(renderParticles);
}

currentYear.textContent = new Date().getFullYear();
