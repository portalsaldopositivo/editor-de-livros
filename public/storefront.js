(() => {
  "use strict";
  const API = "https://the-digital-book-library-api.portalsaldopositivo.workers.dev";
  const $ = (selector) => document.querySelector(selector);
  let books = [];

  const bookSlug = value => String(value || "livro").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70) || "livro";
  const bookHref = book => "/livro/" + bookSlug(book.title) + "--" + encodeURIComponent(String(book.id));


  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const fallbackCover = (book) =>
    '<div class="book-cover-fallback ' +
    (book.category === "children" ? "kids-fallback" : "money-fallback") +
    '"><span>' + escapeHTML(book.title) + '</span><small>' +
    escapeHTML(book.author || "Livro digital") + "</small></div>";

  function bookCard(book) {
    const cover = book.cover
      ? '<img src="' + escapeHTML(book.cover) + '" alt="Capa de ' + escapeHTML(book.title) + '" loading="lazy" style="width:auto;max-width:100%;height:auto;max-height:' + Math.max(70,Math.min(700,Number(book.coverHeight)||180)) + 'px;object-fit:contain">'
      : fallbackCover(book);
    const currencies = Array.isArray(book.currencies) && book.currencies.length ? book.currencies.join(" · ") : "Moeda não indicada";
    const channels = Array.isArray(book.channels) && book.channels.length ? book.channels.join(" · ") : (book.platform || "Plataforma não indicada");
    const price = book.price || "Consultar preço";
    const detailHref = bookHref(book);
    return '<article class="paid-book-card"><div class="paid-book-kicker">LIVROS PAGOS</div>' +
      '<a class="paid-book-cover" href="' + escapeHTML(detailHref) +
      '" aria-label="Ver detalhes de ' + escapeHTML(book.title) + '">' + cover + '</a>' +
      '<div class="paid-book-info"><h3>' + escapeHTML(book.title) + '</h3>' +
      '<p class="paid-book-author">' + escapeHTML(book.author || "Autora independente") + '</p>' +
      '<div class="paid-book-options"><span><small>MOEDAS</small><strong>' + escapeHTML(currencies) +
      '</strong></span><span><small>DISPONÍVEL EM</small><strong>' + escapeHTML(channels) +
      '</strong></span></div><div class="paid-book-purchase"><strong class="paid-book-price">' +
      escapeHTML(price) + '</strong><a class="paid-book-buy" href="' + escapeHTML(book.url) +
      '" target="_blank" rel="noopener noreferrer">Comprar aqui ↗</a></div></div></article>';
  }

  function weeklyBookCard(book, kind) {
    const free = kind === "free";
    const category = kind === "children" ? "LIVROS INFANTIS" : kind === "finance" ? "FINANÇAS E RENDA EXTRA" : "LIVROS GRATUITOS";
    const label = free ? "LIVRO COMPLETO" : "PRÉVIA";
    const cover = book.cover
      ? '<img src="' + escapeHTML(book.cover) + '" alt="Capa de ' + escapeHTML(book.title) + '" loading="lazy" style="width:auto;max-width:100%;height:auto;max-height:' + Math.max(70,Math.min(700,Number(book.coverHeight)||180)) + 'px;object-fit:contain">'
      : fallbackCover(book);
    const href = kind === "children" || kind === "finance" ? "/livro/" + bookSlug(book.title) + "--" + encodeURIComponent(String(book.id)) : "";
    const clubCategory = ({children:"infantis",finance:"financas",romance:"romances",fiction:"ficcao"})[book.category] || "infantis";
    const openClubHref = "./clube.html?categoria=" + clubCategory + "&livro=" + encodeURIComponent(String(book.id));
    const action = free
      ? '<a class="weekly-card-action" href="' + escapeHTML(openClubHref) + '">Abrir livro</a>'
      : '<a class="weekly-card-action" href="' + escapeHTML(bookHref(book)) + '">Ver detalhes e prévia</a>';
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
    const weeklyChildren = books.filter(book => !book.isFree && (book.weeklyChildren === true || (!book.weeklyChildren && !book.weeklyFinance && book.category === "children" && book.weekly)));
    const weeklyFinance = books.filter(book => !book.isFree && (book.weeklyFinance === true || (!book.weeklyChildren && !book.weeklyFinance && book.category === "finance" && book.weekly)));
    const freeBooks = books.filter(book => book.isFree === true);
    const children = books.filter(book => !book.isFree && book.category === "children" && book.paidCatalog);
    const finance = books.filter(book => !book.isFree && book.category === "finance" && book.paidCatalog);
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
    const pdfUrl=book.pdfAssetUrl||book.pdfUrl||"";
    const pdfMarkup=pdfUrl?'<section class="reader-chapters"><h3>'+(book.pdfContentType==="preview"?"Prévia em PDF":"Livro completo em PDF")+'</h3><iframe title="Leitor PDF" src="'+escapeHTML(pdfUrl)+'" style="width:100%;height:70vh;border:0;background:#fff"></iframe><p><a class="library-cta" href="'+escapeHTML(pdfUrl)+'" target="_blank" rel="noopener noreferrer">'+(book.pdfContentType==="preview"?"Abrir prévia":"Baixar livro completo") +' ↗</a></p></section>':"";
    const chapterMarkup = pdfMarkup || (chapters.length && previewAllowed ? '<section class="reader-chapters"><h3>' + (book.isFree === true ? 'Livro completo' : 'Prévia gratuita') + '</h3>' + chapters.map((chapter,index) => '<article class="reader-chapter"><h4>' + (index+1) + '. ' + escapeHTML(chapter.title) + '</h4><div class="reader-chapter-text">' + escapeHTML(chapter.content).replace(/\\n/g,'<br>') + '</div></article>').join('') + '</section>' : '');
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
      '</div>' + chapterMarkup + (book.pdfContentType==='preview' || (!pdfUrl && book.isFree!==true) ? purchaseBlock : (book.pdfContentType==='full' || book.isFree===true ? '<p class="reader-free-note">Livro completo disponível para leitura.</p>' : purchaseBlock)) + '</div></div>';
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
