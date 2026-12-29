const stack = document.querySelector(".pile");
const autoButton = document.querySelector("#autoplay");
const currentPhotoEl = document.querySelector("#current-photo");
const totalPhotosEl = document.querySelector("#total-photos");
const statusEl = document.querySelector("#status");

let autoplayTimer = null;
let zoomTimer = null;
let isAnimating = false;
let isAutoplaying = false;

const SLIDE_INTERVAL = 3200; // Durée totale par diapo
const ZOOM_DELAY = 350;      // Temps avant l'agrandissement
const EXIT_DURATION = 420;   // Durée de sortie de la carte

function syncMeta() {
  const cards = Array.from(stack.querySelectorAll(".polaroid"));
  cards.forEach((card, index) => {
    const num = String(index + 1).padStart(2, "0");
    if (!card.dataset.number) card.dataset.number = num;
  });
  if (totalPhotosEl) {
    totalPhotosEl.textContent = String(cards.length).padStart(2, "0");
  }
}

function updateCounter() {
  const front = stack.lastElementChild;
  if (!front) return;
  const total = stack.children.length;
  const current = front.dataset.number || String(total).padStart(2, "0");
  const title = front.dataset.title || "Photo";

  if (currentPhotoEl) currentPhotoEl.textContent = current;
  if (statusEl) {
    statusEl.textContent = `Photo ${Number(current)} sur ${total} : ${title}.`;
  }
}

function focusSlideZoom() {
  clearTimeout(zoomTimer);
  stack.classList.remove("is-presenting");
  if (!isAutoplaying) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  zoomTimer = setTimeout(() => {
    if (isAutoplaying && !isAnimating) {
      stack.classList.add("is-presenting");
    }
  }, ZOOM_DELAY);
}

function advanceStack(onComplete) {
  if (isAnimating || stack.children.length < 2) {
    if (onComplete) onComplete();
    return;
  }

  const front = stack.lastElementChild;
  isAnimating = true;
  stack.classList.remove("is-presenting");
  front.classList.add("is-leaving");

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(fallbackTimer);
    front.removeEventListener("transitionend", onTransitionEnd);
    front.classList.remove("is-leaving");
    stack.prepend(front);
    isAnimating = false;
    stack.dispatchEvent(new CustomEvent("photochange"));
    if (onComplete) onComplete();
  };

  const onTransitionEnd = (event) => {
    if (event.target === front && event.propertyName === "transform") {
      finish();
    }
  };

  front.addEventListener("transitionend", onTransitionEnd);
  const fallbackTimer = setTimeout(finish, EXIT_DURATION + 120);
}

stack.addEventListener("photochange", updateCounter);

stack.addEventListener("click", () => {
  // Si l'utilisateur clique pendant la lecture auto, on avance et on recale le cycle
  if (isAutoplaying) {
    clearInterval(autoplayTimer);
    advanceStack(() => {
      focusSlideZoom();
      scheduleAutoplayLoop();
    });
    return;
  }
  advanceStack();
});

function scheduleAutoplayLoop() {
  clearInterval(autoplayTimer);
  autoplayTimer = setInterval(() => {
    if (document.hidden) return;
    advanceStack(() => {
      focusSlideZoom();
    });
  }, SLIDE_INTERVAL);
}

function stopAutoplay() {
  isAutoplaying = false;
  clearInterval(autoplayTimer);
  clearTimeout(zoomTimer);
  autoplayTimer = null;
  zoomTimer = null;
  stack.classList.remove("is-presenting");

  if (autoButton) {
    autoButton.setAttribute("aria-pressed", "false");
    autoButton.innerHTML = 'Lecture auto <span aria-hidden="true">↗</span>';
  }
}

function startAutoplay() {
  stopAutoplay();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  isAutoplaying = true;
  if (autoButton) {
    autoButton.setAttribute("aria-pressed", "true");
    autoButton.innerHTML = 'Pause <span aria-hidden="true">Ⅱ</span>';
  }

  focusSlideZoom();
  scheduleAutoplayLoop();
}

if (autoButton) {
  autoButton.addEventListener("click", () => {
    if (isAutoplaying) stopAutoplay();
    else startAutoplay();
  });
}

function setCapture(active) {
  document.body.classList.toggle("capture", active);
  if (!active) document.querySelector("#capture")?.focus();
}

document.querySelector("#capture")?.addEventListener("click", () => setCapture(true));
document.querySelector("#exit-capture")?.addEventListener("click", () => setCapture(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setCapture(false);
});

syncMeta();
updateCounter();

const query = new URLSearchParams(location.search);
if (query.has("capture")) setCapture(true);
if (query.has("autoplay")) startAutoplay();