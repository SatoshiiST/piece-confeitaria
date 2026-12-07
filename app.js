document.documentElement.setAttribute("data-piece-ready", "");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const takeat = "https://pedido.takeat.app/piece";
const nav = document.querySelector("#nav");
const navToggle = document.querySelector(".nav-toggle");

function setNavigation(open) {
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  nav.classList.toggle("is-open", open);
}

navToggle.addEventListener("click", () => {
  setNavigation(navToggle.getAttribute("aria-expanded") === "false");
});
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setNavigation(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
    setNavigation(false);
    navToggle.focus();
  }
});

const menu = window.pieceMenu;
const filters = document.querySelector("#filters");
const grid = document.querySelector("#menu-grid");
const search = document.querySelector("#menu-search");
const more = document.querySelector("#menu-more");
const status = document.querySelector("#menu-status");
const featuredCount = 3;
const pageSize = 9;
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
let filter = "";
let visibleCount = featuredCount;
let revealProducts;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function normalized(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

function productLink(product, eager) {
  const link = element("a", "product");
  link.href = `${takeat}?produto=${encodeURIComponent(product.id)}`;
  link.target = "_blank";
  link.rel = "noopener";
  if (product.image) {
    const photo = element("div", "product-figure");
    const img = element("img");
    img.src = product.image;
    img.alt = "";
    img.loading = eager ? "eager" : "lazy";
    img.decoding = "async";
    photo.append(img);
    link.append(photo);
  }
  const details = element("div", "product-body");
  const title = element("h3", "", product.name);
  title.id = `product-${product.id}`;
  details.append(element("p", "product-category", product.category), title);
  if (product.description) details.append(element("p", "product-description", product.description));

  const action = element("div", "product-action");
  const price = element("div", "product-price");
  price.id = `${title.id}-price`;
  if (product.price > 0) {
    if (product.starting) price.append(element("span", "product-price-note", "A partir de"));
    price.append(element("strong", "product-price-value", currency.format(product.price)));
  } else {
    price.append(element("span", "product-price-note", "Consulte as opções"));
  }

  const order = element("span", "button button-order icon-link", "Pedir");
  order.id = `${title.id}-order`;
  const svgNamespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(svgNamespace, "svg");
  icon.setAttribute("class", "link-icon");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");
  const bag = document.createElementNS(svgNamespace, "use");
  bag.setAttribute("href", "#icon-shopping-bag");
  icon.append(bag);
  order.prepend(icon);

  link.setAttribute("aria-labelledby", `${order.id} ${title.id}`);
  link.setAttribute("aria-describedby", price.id);
  action.append(price, order);
  details.append(action);
  link.append(details);
  return link;
}

function renderMenu({ append = false } = {}) {
  const query = normalized(search.value);
  const matches = menu.products.filter((product) => {
    const matchesFilter = !filter || product.group === filter;
    const haystack = normalized(`${product.name} ${product.category} ${product.description ?? ""}`);
    return matchesFilter && query.split(/\s+/).every((word) => haystack.includes(word));
  });
  const shown = matches.slice(0, visibleCount);
  const firstNewIndex = append ? grid.childElementCount : 0;
  const cards = shown.slice(firstNewIndex).map((product, index) => productLink(product, firstNewIndex + index < featuredCount));
  if (append) grid.append(...cards);
  else grid.replaceChildren(...cards);
  if (!shown.length) {
    grid.append(element("p", "empty-menu", "Nenhum item encontrado. Tente outro termo ou escolha outra categoria."));
  }
  more.hidden = shown.length >= matches.length;
  status.textContent = `${shown.length} de ${matches.length} itens exibidos.`;
  revealProducts?.(cards);
}

if (menu?.products.length) {
  for (const name of ["", ...menu.groups]) {
    const button = element("button", "filter", name || "Todos");
    button.type = "button";
    button.setAttribute("aria-pressed", String(!name));
    button.addEventListener("click", () => {
      filter = name;
      visibleCount = name || search.value.trim() ? pageSize : featuredCount;
      filters.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      renderMenu();
    });
    filters.append(button);
  }
  search.addEventListener("input", () => {
    visibleCount = search.value.trim() || filter ? pageSize : featuredCount;
    renderMenu();
  });
  more.addEventListener("click", () => {
    const firstNewIndex = grid.childElementCount;
    visibleCount += pageSize;
    renderMenu({ append: true });
    grid.children[firstNewIndex]?.focus();
  });
  document.querySelector("#menu-controls").hidden = false;
  renderMenu();
}

document.querySelector("[data-find-menu]")?.addEventListener("click", (event) => {
  if (!menu?.products.length) return;
  event.preventDefault();
  search.focus({ preventScroll: true });
  search.scrollIntoView({ block: "center" });
});

function trackPosterPointer(poster) {
  const finePointer = window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)");
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let frame = 0;
  let lastTime = 0;

  function update(time) {
    const elapsed = lastTime ? Math.min(time - lastTime, 32) : 16;
    const blend = 1 - Math.exp(-elapsed / 74);
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;

    const settled = Math.abs(x - targetX) < .025 && Math.abs(y - targetY) < .025;
    if (settled) {
      x = targetX;
      y = targetY;
    }
    poster.style.setProperty("--pointer-x", `${x}px`);
    poster.style.setProperty("--pointer-y", `${y}px`);
    lastTime = settled ? 0 : time;
    frame = settled ? 0 : requestAnimationFrame(update);
  }

  function move(event) {
    if (!finePointer.matches || event.pointerType === "touch") return;
    const bounds = poster.getBoundingClientRect();
    targetX = ((event.clientX - bounds.left) / bounds.width - .5) * 18;
    targetY = ((event.clientY - bounds.top) / bounds.height - .5) * 14;
    frame ||= requestAnimationFrame(update);
  }

  function leave() {
    if (!finePointer.matches) return;
    targetX = targetY = 0;
    frame ||= requestAnimationFrame(update);
  }

  function reset() {
    cancelAnimationFrame(frame);
    targetX = targetY = x = y = frame = lastTime = 0;
    poster.style.removeProperty("--pointer-x");
    poster.style.removeProperty("--pointer-y");
  }

  poster.addEventListener("pointermove", move);
  poster.addEventListener("pointerleave", leave);
  poster.addEventListener("pointercancel", leave);
  finePointer.addEventListener("change", reset);
  return () => {
    poster.removeEventListener("pointermove", move);
    poster.removeEventListener("pointerleave", leave);
    poster.removeEventListener("pointercancel", leave);
    finePointer.removeEventListener("change", reset);
    reset();
  };
}

function trackButtonPointers(spring) {
  const desktop = window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)");
  const buttons = document.querySelectorAll(".button-sweep");
  const events = new AbortController();
  const options = { signal: events.signal };
  document.documentElement.style.setProperty("--button-return", String(spring(.36, .22)));

  function move(event) {
    if (!desktop.matches || event.pointerType === "touch") return;
    const button = event.currentTarget;
    const { left, top, width, height } = button.getBoundingClientRect();
    if (!width || !height) return;
    const x = (event.clientX - left) / (width / 2) - 1;
    const y = (event.clientY - top) / (height / 2) - 1;
    const distance = 5 / Math.max(1, Math.hypot(x, y));
    button.style.setProperty("--button-x", `${x * distance}px`);
    button.style.setProperty("--button-y", `${y * distance}px`);
  }

  function reset(button) {
    button.style.removeProperty("--button-x");
    button.style.removeProperty("--button-y");
  }

  const leave = (event) => reset(event.currentTarget);
  const resetAll = () => buttons.forEach(reset);
  buttons.forEach((button) => {
    button.addEventListener("pointermove", move, options);
    button.addEventListener("pointerleave", leave, options);
    button.addEventListener("pointercancel", leave, options);
  });
  desktop.addEventListener("change", resetAll, options);

  return () => {
    events.abort();
    resetAll();
    document.documentElement.style.removeProperty("--button-return");
  };
}

function setupMotion({ animate, scroll, inView, stagger, spring }) {
  const observers = new Set();
  const entrances = new Set();
  const cleanups = [];
  const ease = [.22, 1, .36, 1];

  function onEntry(target, play) {
    const stop = inView(target, () => {
      observers.delete(stop);
      play();
    }, { margin: "0px 0px 24px 0px" });
    observers.add(stop);
    return stop;
  }

  function entrance(targets, keyframes, options) {
    const animation = animate(targets, keyframes, { duration: .58, ease, ...options });
    entrances.add(animation);
    animation.then(() => entrances.delete(animation));
  }

  function fadeUp(targets, distance, options) {
    entrance(targets, { opacity: [0, 1], y: [distance, 0] }, options);
  }

  function linkToScroll(target, keyframes, options) {
    const animation = animate(target, keyframes, { ease: "linear", autoplay: false });
    const stop = scroll(animation, options);
    cleanups.push(() => {
      stop();
      animation.cancel();
      Object.keys(keyframes).forEach((property) => target.style.removeProperty(property));
    });
  }

  const poster = document.querySelector(".poster");
  const heroItems = poster.querySelectorAll(
    ".poster-name > span, .poster-subname > span, .poster-cake img, .poster-tagline, .poster-intro, .poster-actions, .poster-rating, .poster-dock .poster-product"
  );
  const heroSpring = spring({ keyframes: [0, 1], stiffness: 220, damping: 24 });
  onEntry(poster, () => {
    const visibleItems = [...heroItems].filter((item) => item.getClientRects().length);
    const heroDelay = stagger(.085);
    fadeUp(visibleItems, 22, {
      duration: .72,
      delay: heroDelay,
      ease: (progress) => progress === 1 ? 1 : heroSpring.next(progress * 720).value,
    });

    const rating = poster.querySelector(".poster-rating");
    const ratingText = rating.querySelector("[data-rating]");
    const finalText = ratingText.textContent;
    const formatRating = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const setRating = (value) => { ratingText.textContent = `${formatRating.format(value)} de 5`; };
    const delay = heroDelay(visibleItems.indexOf(rating), visibleItems.length);
    setRating(0);
    const count = animate(0, Number(ratingText.dataset.rating), {
      duration: 1.5,
      delay,
      ease: "easeOut",
      onUpdate: setRating,
    });
    cleanups.push(() => {
      count.stop();
      ratingText.textContent = finalText;
    });
    entrance(poster.querySelector(".poster-reviewers > span:last-child"), {
      rotate: [-8, 9, 0],
      scale: [1, 1.13, 1],
    }, { delay: delay + .22, duration: .72 });
  });
  cleanups.push(trackPosterPointer(poster));
  cleanups.push(trackButtonPointers(spring));

  const heroScroll = { target: poster, offset: ["start start", "end start"] };
  linkToScroll(poster.querySelector(".poster-background img"), {
    transform: ["translateY(0px) scale(1.08)", "translateY(26px) scale(1.12)"],
  }, heroScroll);
  linkToScroll(poster.querySelector(".poster-cake"), {
    transform: [
      "translateY(0px) rotate(0deg) scale(1)",
      "translateY(14px) rotate(1deg) scale(1)",
      "translateY(57px) rotate(3deg) scale(.99)",
      "translateY(128px) rotate(5.5deg) scale(.96)",
      "translateY(228px) rotate(8deg) scale(.91)",
    ],
    opacity: [1, 1, 1, .88, .62],
  }, heroScroll);
  linkToScroll(poster.querySelector(".poster-subname"), {
    transform: ["translateY(0px) scale(1)", "translateY(-16px) scale(.985)"],
  }, heroScroll);

  onEntry(".specialties", () => {
    fadeUp(".specialties li", 12, { delay: stagger(.08) });
  });
  onEntry(".menu-heading", () => fadeUp(".menu-heading", 16));
  onEntry(".menu-controls", () => fadeUp(".menu-controls", 12));

  let stopProductObserver;
  revealProducts = (cards) => {
    stopProductObserver?.();
    observers.delete(stopProductObserver);
    if (!cards.length) return;
    stopProductObserver = onEntry(cards[0], () => {
      if (!cards[0].isConnected) return;
      entrance(cards, { opacity: [0, 1], y: [18, 0], scale: [.97, 1] }, {
        delay: stagger(.06),
        duration: .46,
      });
    });
  };
  revealProducts([...grid.querySelectorAll(".product")]);

  onEntry(".story-copy", () => {
    fadeUp(".story-copy > *", 16, { delay: stagger(.07) });
  });
  const storyImage = document.querySelector(".story-image img");
  onEntry(storyImage, () => {
    entrance(storyImage, { opacity: [0, 1] }, { duration: .76 });
  });
  linkToScroll(storyImage, {
    transform: ["translateY(6px) scale(1.065)", "translateY(0px) scale(1)", "translateY(-6px) scale(1.065)"],
  }, {
    target: document.querySelector(".story"),
    offset: ["start end", "end start"],
  });

  const reviewItems = [...document.querySelectorAll(".reviews .score, .reviews .review-card")];
  const reviewDelay = stagger(.09);
  reviewItems.forEach((item, index) => {
    const delay = reviewDelay(index, reviewItems.length);
    onEntry(item, () => {
      fadeUp(item, 14, { delay });
      const stars = item.querySelector(".stars[aria-label]");
      if (stars) {
        entrance(stars, { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] }, {
          duration: 1.3,
          delay: delay + .1,
          ease: "linear",
        });
      }
    });
  });
  const visitItems = [...document.querySelectorAll(".visit-copy, .visit-facade, .map-wrap")];
  const visitDelay = stagger(.09);
  visitItems.forEach((item, index) => {
    onEntry(item, () => fadeUp(item, 16, { delay: visitDelay(index, visitItems.length) }));
  });

  const progress = document.querySelector(".scroll-progress");
  progress.hidden = false;
  linkToScroll(progress, { transform: ["scaleX(0)", "scaleX(1)"] });

  return () => {
    revealProducts = undefined;
    progress.hidden = true;
    for (const stop of observers) stop();
    for (const animation of entrances) animation.complete();
    for (const cleanup of cleanups) cleanup();
  };
}

let stopMotion;

async function syncMotionPreference() {
  if (reducedMotion.matches) {
    stopMotion?.();
    stopMotion = undefined;
    return;
  }
  if (stopMotion) return;

  let motion;
  try {
    motion = await import("https://cdn.jsdelivr.net/npm/motion@11/+esm");
  } catch {
    return;
  }
  if (!reducedMotion.matches && !stopMotion) stopMotion = setupMotion(motion);
}

reducedMotion.addEventListener("change", syncMotionPreference);
syncMotionPreference();
