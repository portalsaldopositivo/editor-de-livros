(() => {
  "use strict";
  const API = "https://the-digital-book-library-api.portalsaldopositivo.workers.dev";
  const $ = (selector) => document.querySelector(selector);
  let books = [];

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const fallbackCover = (book) =>
    '<div class="book-cover-fallback ' +
    (book.category === "children" ? "kids-fallback" : "money-fallback") +
    '"><span>' + escapeHTML(book.title) + '</span><small>' +
    escapeHTML(book.author || "Digital book") + "</small></div>";

  function bookCard(book) {
    const cover = book.cover
      ? '<img src="' + escapeHTML(book.cover) + '" alt="Cover of ' +
        escapeHTML(book.title) + '" loading="lazy">'
      : fallbackCover(book);
    return '<article class="book-card ' + (book.featured ? "is-featured" : "") +
      '"><button class="book-open" type="button" data-details="' +
      escapeHTML(book.id) + '" aria-label="View ' + escapeHTML(book.title) + '">' +
      cover + '</button><div class="book-card-copy">' +
      (book.featured ? '<span class="featured-label">FEATURED</span>' : "") +
      '<span class="book-topic">' + escapeHTML(book.topic || "DIGITAL BOOK") +
      '</span><h3>' + escapeHTML(book.title) + '</h3><p class="book-byline">' +
      escapeHTML(book.author || "Independent author") + '</p><p class="book-description">' +
      escapeHTML(book.description) + '</p><div class="book-card-bottom">' +
      (book.price ? "<strong>" + escapeHTML(book.price) + "</strong>" :
        "<span>" + escapeHTML(book.platform || "Digital book") + "</span>") +
      '<a class="book-buy" href="' + escapeHTML(book.url) +
      '" target="_blank" rel="noopener noreferrer">View book ↗</a></div></div></article>';
  }

  function empty(message) {
    return '<div class="catalog-empty"><span>✧</span><h3>' +
      escapeHTML(message) + '</h3><p>New titles will appear here as they are published.</p></div>';
  }

  function render() {
    const children = books.filter((book) => book.category === "children");
    const finance = books.filter((book) => book.category === "finance");
    $("#childrenCount").textContent = children.length + " TITLES";
    $("#financeCount").textContent = finance.length + " TITLES";

    const childQuery = $("#childrenSearch").value.trim().toLowerCase();
    const childAge = $("#childrenAge").value;
    const childGenre = $("#childrenGenre").value;
    const financeQuery = $("#financeSearch").value.trim().toLowerCase();
    const financeTopic = $("#financeTopic").value;
    const financePlatform = $("#financePlatform").value;

    const visibleChildren = children.filter((book) =>
      (!childQuery || [book.title, book.author, book.description, book.topic]
        .join(" ").toLowerCase().includes(childQuery)) &&
      (!childAge || book.age === childAge) &&
      (!childGenre || book.topic === childGenre)
    );
    const visibleFinance = finance.filter((book) =>
      (!financeQuery || [book.title, book.author, book.description, book.topic]
        .join(" ").toLowerCase().includes(financeQuery)) &&
      (!financeTopic || book.topic === financeTopic) &&
      (!financePlatform || book.platform === financePlatform)
    );

    $("#childrenCatalog").innerHTML = visibleChildren.length
      ? visibleChildren.sort((a, b) => Number(b.featured) - Number(a.featured)).map(bookCard).join("")
      : empty(children.length ? "No books match these filters yet." : "Our first children's books are on their way.");
    $("#financeCatalog").innerHTML = visibleFinance.length
      ? visibleFinance.sort((a, b) => Number(b.featured) - Number(a.featured)).map(bookCard).join("")
      : empty(finance.length ? "No books match these filters yet." : "Our finance and extra income collection is growing.");
  }

  function showDetails(id) {
    const book = books.find((item) => String(item.id) === String(id));
    if (!book) return;
    const cover = book.cover
      ? '<img class="detail-cover" src="' + escapeHTML(book.cover) +
        '" alt="Cover of ' + escapeHTML(book.title) + '">'
      : '<div class="detail-cover detail-fallback">' + escapeHTML(book.title) + "</div>";
    $("#bookDetailsContent").innerHTML = '<div class="detail-layout">' + cover +
      '<div><p class="library-eyebrow">' +
      (book.category === "children" ? "CHILDREN’S BOOKS" : "FINANCE & EXTRA INCOME") +
      '</p><h2>' + escapeHTML(book.title) + '</h2><p class="detail-author">By ' +
      escapeHTML(book.author || "Independent author") + '</p><p>' +
      escapeHTML(book.description) + '</p><div class="detail-meta">' +
      (book.age ? "<span>Age: " + escapeHTML(book.age) + "</span>" : "") +
      "<span>" + escapeHTML(book.platform || "Digital book") + "</span>" +
      (book.price ? "<strong>" + escapeHTML(book.price) + "</strong>" : "") +
      '</div><a class="library-cta" href="' + escapeHTML(book.url) +
      '" target="_blank" rel="noopener noreferrer">View this book ↗</a>' +
      '<p class="external-note">You will continue to the platform where this book is available.</p></div></div>';
    $("#bookDetails").showModal();
  }

  async function load() {
    $("#childrenCatalog").innerHTML = empty("Loading published books…");
    $("#financeCatalog").innerHTML = empty("Loading published books…");
    try {
      const response = await fetch(API + "/api/public/books", {
        headers: { accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Catalogue request failed (" + response.status + ")");
      const data = await response.json();
      if (!Array.isArray(data.books)) throw new Error("Invalid catalogue response");
      books = data.books;
      render();
    } catch (error) {
      console.error("Could not load the published library:", error);
      $("#childrenCatalog").innerHTML = empty("The library is temporarily unavailable. Please try again shortly.");
      $("#financeCatalog").innerHTML = empty("The library is temporarily unavailable. Please try again shortly.");
    }
  }

  ["#childrenSearch", "#childrenAge", "#childrenGenre",
   "#financeSearch", "#financeTopic", "#financePlatform"].forEach((selector) => {
    $(selector).addEventListener("input", render);
    $(selector).addEventListener("change", render);
  });
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-details]");
    if (trigger) showDetails(trigger.dataset.details);
  });
  $("#closeBookDetails").addEventListener("click", () => $("#bookDetails").close());
  const year = $("#currentYear");
  if (year) year.textContent = new Date().getFullYear();
  load();
})();
