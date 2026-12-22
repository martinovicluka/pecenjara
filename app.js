(() => {
  "use strict";

  const VIEW_PATHS = {
    front: "./assets/front.png",
    right: "./assets/right.png",
    back: "./assets/back.png",
    left: "./assets/left.png",
    top: "./assets/top.png",
    bottom: "./assets/bottom.png",
  };

  const HORIZONTAL_VIEWS = ["front", "right", "back", "left"];
  const HORIZONTAL_STEP_PX = 58;
  const VERTICAL_TRIGGER_PX = 52;
  const MAX_TILT_DEG = 8;

  const viewer = document.getElementById("viewer");
  const figureStage = document.getElementById("figureStage");
  const imageA = document.getElementById("figureImageA");
  const imageB = document.getElementById("figureImageB");
  const viewerLoading = document.getElementById("viewerLoading");
  const viewerError = document.getElementById("viewerError");
  const brainrotButton = document.getElementById("brainrotButton");
  const statusMessage = document.getElementById("statusMessage");

  let horizontalIndex = 0;
  let currentView = "front";
  let activeImage = imageA;
  let inactiveImage = imageB;
  let loadedViews = new Set();

  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let verticalViewActive = false;
  let isDragging = false;

  let audioFiles = [];
  let audioManifestReady = false;
  let audioSessionVersion = Date.now().toString(36);
  let currentAudio = null;
  let lastAudioIndex = -1;
  let hasPressedBrainrot = false;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  function setStatus(message = "") {
    statusMessage.textContent = message;
  }

  function hideViewerError() {
    viewerError.hidden = true;
  }

  function showViewerError(message = "Не могу да учитам овај угао.") {
    viewerError.textContent = message;
    viewerError.hidden = false;
  }

  function preloadViews() {
    const entries = Object.entries(VIEW_PATHS);

    return Promise.allSettled(
      entries.map(([view, src]) => new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          loadedViews.add(view);
          resolve(view);
        };
        img.onerror = () => reject(new Error(`Failed to load ${src}`));
        img.src = src;
      }))
    ).then((results) => {
      viewerLoading.hidden = true;

      const failedCount = results.filter((result) => result.status === "rejected").length;
      if (failedCount > 0) {
        showViewerError(
          failedCount === 1
            ? "Један угао није учитан."
            : `${failedCount} угла нису учитана.`
        );
      }
    });
  }

  function showView(view) {
    const src = VIEW_PATHS[view];
    if (!src) return;

    if (!loadedViews.has(view)) {
      showViewerError();
      return;
    }

    hideViewerError();

    if (currentView === view && activeImage.src.endsWith(src.replace("./", "/"))) {
      return;
    }

    inactiveImage.src = src;
    inactiveImage.alt = view === "front" ? "Фигурица Печењара Форевер" : "";
    inactiveImage.classList.add("is-visible");
    activeImage.classList.remove("is-visible");

    const previous = activeImage;
    activeImage = inactiveImage;
    inactiveImage = previous;
    currentView = view;
  }

  function rotateHorizontal(direction) {
    horizontalIndex = (horizontalIndex + direction + HORIZONTAL_VIEWS.length) % HORIZONTAL_VIEWS.length;
    verticalViewActive = false;
    showView(HORIZONTAL_VIEWS[horizontalIndex]);
  }

  function applyTilt(dx, dy) {
    const rotateY = clamp(dx / 14, -MAX_TILT_DEG, MAX_TILT_DEG);
    const rotateX = clamp(-dy / 18, -MAX_TILT_DEG, MAX_TILT_DEG);
    figureStage.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(0.995)`;
  }

  function resetTilt() {
    figureStage.style.transform = "";
  }

  function onPointerDown(event) {
    if (!event.isPrimary) return;

    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    lastX = startX;
    lastY = startY;
    verticalViewActive = false;
    isDragging = true;

    viewer.setPointerCapture(pointerId);
    figureStage.classList.add("is-dragging");
    hideViewerError();
  }

  function onPointerMove(event) {
    if (!isDragging || event.pointerId !== pointerId) return;

    event.preventDefault();

    const dxFromStart = event.clientX - startX;
    const dyFromStart = event.clientY - startY;
    const deltaX = event.clientX - lastX;

    applyTilt(dxFromStart, dyFromStart);

    const mostlyVertical = Math.abs(dyFromStart) > Math.abs(dxFromStart) * 1.1;

    if (mostlyVertical && Math.abs(dyFromStart) >= VERTICAL_TRIGGER_PX) {
      verticalViewActive = true;
      // Spec direction: drag down -> top, drag up -> bottom.
      showView(dyFromStart > 0 ? "top" : "bottom");
      lastX = event.clientX;
      lastY = event.clientY;
      return;
    }

    if (verticalViewActive && Math.abs(dyFromStart) < VERTICAL_TRIGGER_PX * 0.55) {
      verticalViewActive = false;
      showView(HORIZONTAL_VIEWS[horizontalIndex]);
    }

    if (!verticalViewActive && Math.abs(dxFromStart) > Math.abs(dyFromStart)) {
      if (dxFromStart <= -HORIZONTAL_STEP_PX) {
        rotateHorizontal(1);
        startX = event.clientX;
        startY = event.clientY;
      } else if (dxFromStart >= HORIZONTAL_STEP_PX) {
        rotateHorizontal(-1);
        startX = event.clientX;
        startY = event.clientY;
      } else if (Math.abs(deltaX) > HORIZONTAL_STEP_PX * 1.4) {
        rotateHorizontal(deltaX < 0 ? 1 : -1);
        startX = event.clientX;
        startY = event.clientY;
      }
    }

    lastX = event.clientX;
    lastY = event.clientY;
  }

  function finishDrag(event) {
    if (!isDragging || (event && event.pointerId !== pointerId)) return;

    if (viewer.hasPointerCapture?.(pointerId)) {
      viewer.releasePointerCapture(pointerId);
    }

    isDragging = false;
    pointerId = null;
    figureStage.classList.remove("is-dragging");
    resetTilt();

    if (verticalViewActive) {
      verticalViewActive = false;
      window.setTimeout(() => showView(HORIZONTAL_VIEWS[horizontalIndex]), 90);
    }
  }

  function onViewerKeydown(event) {
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        rotateHorizontal(-1);
        break;
      case "ArrowRight":
        event.preventDefault();
        rotateHorizontal(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        showView("top");
        window.setTimeout(() => showView(HORIZONTAL_VIEWS[horizontalIndex]), 420);
        break;
      case "ArrowDown":
        event.preventDefault();
        showView("bottom");
        window.setTimeout(() => showView(HORIZONTAL_VIEWS[horizontalIndex]), 420);
        break;
      default:
        break;
    }
  }

  async function loadAudioManifest() {
    brainrotButton.disabled = true;

    try {
      const response = await fetch(`./audio/manifest.json?v=${Date.now()}`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Manifest request failed with ${response.status}`);
      }

      const manifest = await response.json();
      const files = Array.isArray(manifest)
        ? manifest
        : Array.isArray(manifest?.files)
          ? manifest.files
          : [];

      audioFiles = files
        .filter((file) => typeof file === "string")
        .map((file) => file.trim())
        .filter(Boolean);

      audioManifestReady = true;
      audioSessionVersion = Date.now().toString(36);
      brainrotButton.disabled = false;
    } catch (error) {
      console.error(error);
      audioFiles = [];
      audioManifestReady = false;
      brainrotButton.disabled = false;
      setStatus("Аудио листа тренутно није доступна.");
    }
  }

  function stopCurrentAudio() {
    if (!currentAudio) return;

    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio.src = "";
    currentAudio.load();
    currentAudio = null;
    figureStage.classList.remove("is-playing");
  }

  function chooseRandomAudioIndex() {
    if (audioFiles.length <= 1) return 0;

    let nextIndex = lastAudioIndex;
    while (nextIndex === lastAudioIndex) {
      nextIndex = Math.floor(Math.random() * audioFiles.length);
    }
    return nextIndex;
  }

  function buildAudioUrl(filename) {
    const safeFilename = filename
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
    const base = new URL(`./audio/${safeFilename}`, document.baseURI);
    base.searchParams.set("v", audioSessionVersion);
    return base.href;
  }

  function playRandomAudio() {
    if (!audioManifestReady && audioFiles.length === 0) {
      setStatus("Аудио листа још није учитана.");
      return;
    }

    if (audioFiles.length === 0) {
      setStatus("Клипови стижу ускоро.");
      return;
    }

    stopCurrentAudio();

    const nextIndex = chooseRandomAudioIndex();
    const filename = audioFiles[nextIndex];
    const audio = new Audio(buildAudioUrl(filename));
    audio.preload = "auto";

    currentAudio = audio;
    lastAudioIndex = nextIndex;
    setStatus("");

    audio.addEventListener("play", () => {
      if (currentAudio === audio) {
        figureStage.classList.add("is-playing");
      }
    });

    const cleanup = () => {
      if (currentAudio === audio) {
        figureStage.classList.remove("is-playing");
      }
    };

    audio.addEventListener("ended", cleanup, { once: true });
    audio.addEventListener("pause", cleanup);
    audio.addEventListener("error", () => {
      cleanup();
      if (currentAudio === audio) {
        setStatus("Овај клип не може да се пусти. Пробај поново.");
      }
    }, { once: true });

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch((error) => {
        console.error(error);
        cleanup();
        if (currentAudio === audio) {
          setStatus("Претраживач је блокирао звук. Притисни поново.");
        }
      });
    }
  }

  function onBrainrotPress() {
    if (!hasPressedBrainrot) {
      hasPressedBrainrot = true;
      brainrotButton.textContent = "ЈОШ ЈЕДАН!";
    }

    playRandomAudio();
  }

  viewer.addEventListener("pointerdown", onPointerDown);
  viewer.addEventListener("pointermove", onPointerMove, { passive: false });
  viewer.addEventListener("pointerup", finishDrag);
  viewer.addEventListener("pointercancel", finishDrag);
  viewer.addEventListener("lostpointercapture", finishDrag);
  viewer.addEventListener("keydown", onViewerKeydown);
  brainrotButton.addEventListener("click", onBrainrotPress);

  preloadViews();
  loadAudioManifest();
})();
