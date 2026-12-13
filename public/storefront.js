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
    escapeHTML(book.author || "Livro digital") + "</small></div>";

  function bookCard(book) {
    const weeklyPage = book.weekly && !book.isFree && ["children","finance"].includes(book.category);
    const weeklyHref = (book.category === "children" ? "./destaques-infantis.html" : "./destaques-financas.html") + "?livro=" + encodeURIComponent(book.id);
    const cover = book.cover
      ? '<img src="' + escapeHTML(book.cover) + '" alt="Cover of ' +
        escapeHTML(book.title) + '" loading="lazy">'
      : fallbackCover(book);
    return '<article class="book-card ' + (book.weekly ? "is-featured" : "") +
      '"><button class="book-open" type="button" data-details="' +
      escapeHTML(book.id) + '" aria-label="View ' + escapeHTML(book.title) + '">' +
      cover + '</button><div class="book-card-copy">' +
      
      (book.isFree === true ? '<span class="free-book-badge">TOTALMENTE GRÁTIS</span>' : (book.weekly && ["children","finance"].includes(book.category) ? '<span class="preview-label">PRÉVIA GRATUITA</span>' : '<span class="preview-label">LIVRO PAGO · SEM PRÉVIA</span>')) +
      '<span class="book-topic">' + escapeHTML(book.topic || "LIVRO DIGITAL") +
      '</span><h3>' + escapeHTML(book.title) + '</h3><p class="book-byline">' +
      escapeHTML(book.author || "Autor independente") + '</p><div class="book-card-meta">' +
      (Array.isArray(book.currencies)&&book.currencies.length ? '<span><b>Moedas:</b> ' + escapeHTML(book.currencies.join(" · ")) + '</span>' : '') +
      '<span><b>Canais:</b> ' + escapeHTML((Array.isArray(book.channels)&&book.channels.length?book.channels:[book.platform]).join(" · ")) + '</span>' +
      (Array.isArray(book.languages)&&book.languages.length ? '<span><b>Idiomas:</b> ' + escapeHTML(book.languages.join(" · ")) + '</span>' : '') +
      '</div><p class="book-description">' + escapeHTML(book.description) + '</p><div class="book-card-bottom">' +
      (book.isFree === true ? "<strong class=\"free-book-badge\">GRÁTIS</strong>" : (book.price ? "<strong>" + escapeHTML(book.price) + "</strong>" :
        "<span>" + escapeHTML(book.platform || "Digital book") + "</span>")) +
      '<a class="book-buy" href="' + escapeHTML(book.url) +
      '" target="_blank" rel="noopener noreferrer">' + (book.isFree === true ? "Ler gratuitamente ↗" : "Ver livro ↗") + '</a></div></div></article>';
  }

  function weeklyBookCard(book, kind) {
    const free = kind === "free";
    const category = kind === "children" ? "LIVROS INFANTIS" : kind === "finance" ? "FINANÇAS E RENDA EXTRA" : "LIVROS GRATUITOS";
    const label = free ? "LIVRO COMPLETO" : "PRÉVIA";
    const cover = book.cover
      ? '<img src="' + escapeHTML(book.cover) + '" alt="Capa de ' + escapeHTML(book.title) + '" loading="lazy">'
      : fallbackCover(book);
    const href = kind === "children" ? "./destaques-infantis.html?livro=" + encodeURIComponent(book.id) :
      kind === "finance" ? "./destaques-financas.html?livro=" + encodeURIComponent(book.id) : "";
    const action = free
      ? '<button class="weekly-card-action" type="button" data-details="' + escapeHTML(book.id) + '">Ler gratuitamente</button>'
      : '<a class="weekly-card-action" href="' + escapeHTML(href) + '">Ver prévia aqui</a>';
    return '<article class="weekly-book-card"><div class="weekly-book-category">' + category +
      '<span>' + label + '</span></div><a class="weekly-book-cover" ' +
      (free ? 'href="#" data-weekly-free="' + escapeHTML(book.id) + '"' : 'href="' + escapeHTML(href) + '"') +
      ' aria-label="Abrir ' + escapeHTML(book.title) + '">' + cover + '</a><div class="weekly-book-info"><h4>' +
      escapeHTML(book.title) + '</h4><p>' + escapeHTML(book.author || "Autora independente") +
      '</p>' + action + '</div></article>';
  }

  function empty(message) {
    return '<div class="catalog-empty"><span>✧</span><h3>' +
      escapeHTML(message) + '</h3><p>Novos títulos serão apresentados aqui à medida que forem publicados.</p></div>';
  }

  function render() {
    const weeklyChildren = books.filter(book => !book.isFree && book.category === "children" && book.weekly);
    const weeklyFinance = books.filter(book => !book.isFree && book.category === "finance" && book.weekly);
    const freeBooks = books.filter(book => book.isFree === true);
    const children = books.filter(book => !book.isFree && book.category === "children" && !book.weekly);
    const finance = books.filter(book => !book.isFree && book.category === "finance" && !book.weekly);
    $("#weeklyChildrenCount").textContent = weeklyChildren.length + " LIVROS";
    $("#weeklyFinanceCount").textContent = weeklyFinance.length + " LIVROS";
    $("#weeklyFreeCount").textContent = freeBooks.length + " LIVROS";
    $("#weeklyChildrenCatalog").innerHTML = weeklyChildren.length ? weeklyChildren.map(book => weeklyBookCard(book, "children")).join("") : empty("As próximas prévias infantis serão destacadas aqui.");
    $("#weeklyFinanceCatalog").innerHTML = weeklyFinance.length ? weeklyFinance.map(book => weeklyBookCard(book, "finance")).join("") : empty("As próximas prévias de finanças serão destacadas aqui.");
    $("#weeklyFreeCatalog").innerHTML = freeBooks.length ? freeBooks.map(book => weeklyBookCard(book, "free")).join("") : empty("Ainda não há livros completos gratuitos.");
    $("#childrenCount").textContent = children.length + " LIVROS";
    $("#financeCount").textContent = finance.length + " LIVROS";
    const childQuery = $("#childrenSearch").value.trim().toLowerCase();
    const childAge = $("#childrenAge").value;
    const childGenre = $("#childrenGenre").value;
    const financeQuery = $("#financeSearch").value.trim().toLowerCase();
    const financeTopic = $("#financeTopic").value;
    const financePlatform = $("#financePlatform").value;
    const visibleChildren = children.filter(book => (!childQuery || [book.title,book.author,book.description,book.topic].join(" ").toLowerCase().includes(childQuery)) && (!childAge || book.age === childAge) && (!childGenre || book.topic === childGenre));
    const visibleFinance = finance.filter(book => (!financeQuery || [book.title,book.author,book.description,book.topic].join(" ").toLowerCase().includes(financeQuery)) && (!financeTopic || book.topic === financeTopic) && (!financePlatform || (Array.isArray(book.channels)&&book.channels.length?book.channels:[book.platform]).includes(financePlatform)));
    $("#childrenCatalog").innerHTML = visibleChildren.length ? visibleChildren.map(bookCard).join("") : empty(children.length ? "Não existem livros que correspondam a estes filtros." : "Os primeiros livros infantis estarão disponíveis em breve.");
    $("#financeCatalog").innerHTML = visibleFinance.length ? visibleFinance.map(bookCard).join("") : empty(finance.length ? "Não existem livros que correspondam a estes filtros." : "A coleção de finanças e renda extra está a crescer.");
  }

  function showDetails(id) {
    const book = books.find((item) => String(item.id) === String(id));
    if (!book) return;
    const cover = book.cover
      ? '<img class="detail-cover" src="' + escapeHTML(book.cover) +
        '" alt="Cover of ' + escapeHTML(book.title) + '">'
      : '<div class="detail-cover detail-fallback">' + escapeHTML(book.title) + "</div>";
    const chapters = Array.isArray(book.chapters) ? book.chapters : [];
    const previewAllowed = book.isFree === true || (book.weekly === true && ["children","finance"].includes(book.category));
    const chapterMarkup = chapters.length && previewAllowed ? '<section class="reader-chapters"><h3>' + (book.isFree === true ? 'Livro completo' : 'Prévia gratuita') + '</h3>' + chapters.map((chapter,index) => '<article class="reader-chapter"><h4>' + (index+1) + '. ' + escapeHTML(chapter.title) + '</h4><div class="reader-chapter-text">' + escapeHTML(chapter.content).replace(/\\n/g,'<br>') + '</div></article>').join('') + '</section>' : '';
    const purchaseLinks = Object.entries(book.channelLinks||{}).filter(([channel,url])=>url&&/^https:\/\//i.test(url)).map(([channel,url])=>'<a class="library-cta" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">Comprar na '+escapeHTML(channel)+' ↗</a>').join("");
    const purchaseBlock = book.isFree === true ? '<p class="reader-free-note">Estás a ler a edição gratuita completa.</p>' : '<div class="detail-purchase-options"><h3>' + (previewAllowed ? 'Gostaste da prévia?' : 'Acesso ao livro completo') + '</h3><p>' + (previewAllowed ? 'Adquire o livro completo através de uma das opções abaixo.' : 'Este título não tem prévia gratuita. Efetua a compra para aceder à leitura completa na plataforma de venda.') + '</p>' + (purchaseLinks || '<a class="library-cta" href="' + escapeHTML(book.url) + '" target="_blank" rel="noopener noreferrer">Comprar o livro completo ↗</a>') + '<p class="external-note">A compra é concluída na plataforma indicada.</p></div>';
    $("#bookDetailsContent").innerHTML = '<div class="detail-layout">' + cover +
      '<div><p class="library-eyebrow">' +
      ({children:"LIVROS INFANTIS",finance:"FINANÇAS E RENDA EXTRA",fiction:"FICÇÃO",romance:"ROMANCE",other:"OUTRAS LEITURAS"}[book.category] || "LIVRO DIGITAL") +
      '</p><h2>' + escapeHTML(book.title) + '</h2><p class="detail-author">Por ' +
      escapeHTML(book.author || "Autor independente") + '</p><p>' +
      escapeHTML(book.description) + '</p><div class="detail-meta">' +
      (book.age ? "<span>Idade: " + escapeHTML(book.age) + "</span>" : "") +
      (book.languages&&book.languages.length ? "<span>Idiomas: " + escapeHTML(book.languages.join(", ")) + "</span>" : "") +
      (book.currencies&&book.currencies.length ? "<span>Moedas: " + escapeHTML(book.currencies.join(", ")) + "</span>" : "") +
      "<span>Canais: " + escapeHTML((book.channels&&book.channels.length?book.channels:[book.platform]).join(", ")) + "</span>" +
      (book.isFree === true ? "<strong class=\"free-book-badge\">GRÁTIS</strong>" : (book.price ? "<strong>" + escapeHTML(book.price) + "</strong>" : "")) +
      '</div>' + chapterMarkup + purchaseBlock + '</div></div>';
    $("#bookDetails").showModal();
  }

  async function load() {
    $("#childrenCatalog").innerHTML = empty("A carregar livros publicados…");
    $("#financeCatalog").innerHTML = empty("A carregar livros publicados…");
    $("#weeklyChildrenCatalog").innerHTML = empty("A carregar livros…");
    $("#weeklyFinanceCatalog").innerHTML = empty("A carregar livros…");
    $("#weeklyFreeCatalog").innerHTML = empty("A carregar livros…");
    try {
      const response = await fetch(API + "/api/public/books", {
        headers: { accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Falha ao carregar o catálogo (" + response.status + ")");
      const data = await response.json();
      if (!Array.isArray(data.books)) throw new Error("Resposta inválida do catálogo");
      books = data.books;
      render();
    } catch (error) {
      console.error("Could not load the published library:", error);
      $("#childrenCatalog").innerHTML = empty("A biblioteca está temporariamente indisponível. Tente novamente dentro de instantes.");
      $("#financeCatalog").innerHTML = empty("A biblioteca está temporariamente indisponível. Tente novamente dentro de instantes.");
      $("#weeklyChildrenCatalog").innerHTML = empty("A biblioteca está temporariamente indisponível.");
      $("#weeklyFinanceCatalog").innerHTML = empty("A biblioteca está temporariamente indisponível.");
      $("#weeklyFreeCatalog").innerHTML = empty("A biblioteca está temporariamente indisponível.");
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
