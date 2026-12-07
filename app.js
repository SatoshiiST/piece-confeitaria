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
  link.setAttribute("aria-labelledby", title.id);
  details.append(element("p", "product-category", product.category), title);
  if (product.description) details.append(element("p", "product-description", product.description));

  const action = element("div", "product-action");
  let price = "Consulte as opções";
  if (product.price > 0) {
    price = `${product.starting ? "A partir de " : ""}${currency.format(product.price)}`;
  }
  action.append(element("b", "", price), element("span", "", "Ver na Takeat"));
  details.append(action);
  link.append(details);
  return link;
}

function renderMenu() {
  const query = normalized(search.value);
  const matches = menu.products.filter((product) => {
    const matchesFilter = !filter || product.group === filter;
    const haystack = normalized(`${product.name} ${product.category} ${product.description ?? ""}`);
    return matchesFilter && query.split(/\s+/).every((word) => haystack.includes(word));
  });
  const shown = matches.slice(0, visibleCount);
  grid.replaceChildren(...shown.map((product, index) => productLink(product, index < featuredCount)));
  if (!shown.length) {
    grid.append(element("p", "empty-menu", "Nenhum item encontrado. Tente outro termo ou escolha outra categoria."));
  }
  more.hidden = shown.length >= matches.length;
  status.textContent = `${shown.length} de ${matches.length} itens exibidos.`;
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
    const firstNewIndex = visibleCount;
    visibleCount += pageSize;
    renderMenu();
    grid.children[firstNewIndex]?.focus();
  });
  document.querySelector("#menu-controls").hidden = false;
  renderMenu();
}
