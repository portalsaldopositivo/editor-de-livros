const API = "https://the-digital-book-library-api.portalsaldopositivo.workers.dev";
const SITE = "https://editor-de-livros.portalsaldopositivo.workers.dev";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));
const xml = value => String(value ?? "").replace(/[<>&'"]/g,c=>({
  "<":"&lt;",">":"&gt;","&":"&amp;","'":"&apos;",'"':"&quot;"
}[c]));
const slug = value => String(value||"livro").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70) || "livro";
const bookPath = book => "/livro/" + slug(book.title) + "--" + encodeURIComponent(String(book.id));
const bookUrl = book => SITE + bookPath(book);
const getBooks = async () => {
  const response = await fetch(API + "/api/public/books", {headers:{accept:"application/json"}});
  if (!response.ok) throw new Error("Public book catalogue unavailable");
  const data = await response.json();
  return Array.isArray(data.books) ? data.books : [];
};
function pageShell(book) {
  const title = esc(book.title);
  const author = esc(book.author || "Autor independente");
  const description = esc(book.description || ("Conheça " + book.title + " na Biblioteca Digital."));
  const canonical = bookUrl(book);
  const image = book.cover ? '<meta property="og:image" content="' + esc(book.cover) + '">' : "";
  const category = book.category === "children" ? "Livros infantis" : book.category === "finance" ? "Finanças e renda extra" : "Biblioteca Digital";
  const previewAllowed = book.isFree === true || (book.weekly === true && ["children","finance"].includes(book.category));
  const chapters = previewAllowed && Array.isArray(book.chapters) ? book.chapters : [];
  const chapterHtml = chapters.length ? '<section class="chapters"><h2>' + (book.isFree ? "Livro gratuito" : "Prévia de leitura") + '</h2>' + chapters.map((chapter,index) => '<article><h3>' + (index+1) + '. ' + esc(chapter.title) + '</h3><p>' + esc(chapter.content).replace(/\n/g,"<br>") + '</p></article>').join("") + '</section>' : "";
  const links = Object.entries(book.channelLinks || {}).filter(([channel,url]) => /^https:\/\//i.test(String(url||""))).map(([channel,url]) => '<a class="buy" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Comprar na ' + esc(channel) + ' ↗</a>').join("");
  const purchase = book.isFree ? '<p class="free">Este livro está disponível gratuitamente.</p>' : '<section class="purchase"><h2>' + (previewAllowed ? "Gostou da prévia?" : "Aceder ao livro completo") + '</h2><p>' + (previewAllowed ? "Consulte as opções para adquirir a edição completa." : "A edição completa está disponível na plataforma de venda indicada.") + '</p>' + (links || '<a class="buy" href="' + esc(book.url) + '" target="_blank" rel="noopener noreferrer">Comprar o livro completo ↗</a>') + (book.price ? '<p class="price">' + esc(book.price) + '</p>' : '') + '<small>A compra é concluída na plataforma indicada.</small></section>';
  const bookSchema = {
    "@context":"https://schema.org",
    "@type":"Book",
    "name":String(book.title||""),
    "author":{"@type":"Person","name":String(book.author||"Autor independente")},
    "description":String(book.description||""),
    "url":canonical,
    "image":book.cover||undefined,
    "inLanguage":Array.isArray(book.languages)&&book.languages.length?book.languages:undefined,
    "genre":String(book.topic||category)
  };
  const schema = JSON.stringify(bookSchema).replace(/</g,"\\u003c");
  const cover = book.cover ? '<img class="cover" src="' + esc(book.cover) + '" alt="Capa do livro ' + title + '" width="360" height="520">' : '<div class="cover placeholder">' + title + '</div>';
  return '<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="' + description.slice(0,300) + '"><meta name="robots" content="index,follow,max-image-preview:large"><title>' + title + ' — ' + author + ' | Biblioteca Digital</title><link rel="canonical" href="' + canonical + '"><meta property="og:type" content="book"><meta property="og:site_name" content="Biblioteca Digital"><meta property="og:title" content="' + title + ' — Biblioteca Digital"><meta property="og:description" content="' + description.slice(0,300) + '"><meta property="og:url" content="' + canonical + '">' + image + '<meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">' + schema + '</script><style>*{box-sizing:border-box}body{margin:0;background:#f6f5ef;color:#203b32;font:16px/1.7 system-ui,-apple-system,Segoe UI,sans-serif}.top{padding:18px max(20px,calc((100% - 1050px)/2));background:#12382f;color:#fff}.top a{color:#f2d49a;text-decoration:none;font-weight:700}.wrap{max-width:1050px;margin:36px auto;padding:0 22px}.crumb{font-size:13px;color:#6b7d73}.crumb a{color:#376d5c}.book{display:grid;grid-template-columns:minmax(180px,300px) 1fr;gap:38px;align-items:start;margin-top:24px}.cover{width:100%;height:auto;max-height:480px;object-fit:contain;background:#fff;border-radius:10px;box-shadow:0 10px 30px #183c3018}.placeholder{min-height:300px;display:grid;place-items:center;padding:25px;background:#e7eee8}.kicker{color:#a47c42;font-size:12px;font-weight:800;letter-spacing:1px;text-transform:uppercase}h1{font:600 clamp(30px,5vw,46px)/1.15 Georgia,serif;margin:8px 0}h2{font-size:22px}.author{color:#65776d}.description{font-size:17px;max-width:680px}.buy{display:inline-block;margin:10px 10px 0 0;padding:12px 18px;border-radius:7px;background:#173c35;color:#fff;text-decoration:none;font-weight:700}.free{color:#24734d;font-weight:700}.chapters,.purchase{margin-top:30px;padding:22px;background:#fff;border:1px solid #e5e9e1;border-radius:12px}.chapters article{padding:12px 0;border-bottom:1px solid #edf0ea}.chapters article:last-child{border:0}.price{font-weight:800}.foot{margin-top:50px;padding:25px 0;border-top:1px solid #dce4dc;color:#718077;font-size:13px}@media(max-width:650px){.wrap{margin:22px auto}.book{grid-template-columns:1fr;gap:20px}.cover{max-width:230px;max-height:330px}.chapters,.purchase{padding:16px}}</style></head><body><header class="top"><a href="/">✦ Biblioteca Digital</a></header><main class="wrap"><nav class="crumb" aria-label="Breadcrumb"><a href="/">Início</a> › <a href="' + (book.category==="children"?"/destaques-infantis.html":book.category==="finance"?"/destaques-financas.html":"/") + '">' + esc(category) + '</a> › ' + title + '</nav><article><div class="book">' + cover + '<div><p class="kicker">' + esc(category) + '</p><h1>' + title + '</h1><p class="author">Por ' + author + '</p><p class="description">' + description + '</p>' + (book.age?'<p><strong>Faixa etária:</strong> '+esc(book.age)+'</p>':'') + (book.topic?'<p><strong>Tema:</strong> '+esc(book.topic)+'</p>':'') + purchase + '</div></div>' + chapterHtml + '</article><footer class="foot">© ' + new Date().getFullYear() + ' Biblioteca Digital. Todos os direitos reservados.</footer></main></body></html>';
}
function response(body, contentType="text/html; charset=utf-8", status=200) {
  return new Response(body,{status,headers:{"content-type":contentType,"x-content-type-options":"nosniff","cache-control":"public, max-age=300, s-maxage=900"}});
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname.startsWith("/livro/")) {
      try {
        const id = decodeURIComponent(url.pathname.split("--").pop() || "").split("/")[0];
        const books = await getBooks();
        const book = books.find(item => String(item.id) === id);
        if (!book) return response("<!doctype html><html lang=\"pt\"><meta charset=\"utf-8\"><title>Livro não encontrado | Biblioteca Digital</title><main><h1>Livro não encontrado</h1><p>Este título pode ter sido retirado ou o endereço está incorreto.</p><a href=\"/\">Voltar à biblioteca</a></main></html>","text/html; charset=utf-8",404);
        return response(pageShell(book));
      } catch {
        return response("<!doctype html><html lang=\"pt\"><meta charset=\"utf-8\"><title>Indisponível | Biblioteca Digital</title><main><h1>Não foi possível carregar este livro.</h1><a href=\"/\">Voltar à biblioteca</a></main></html>","text/html; charset=utf-8",503);
      }
    }
    if (request.method === "GET" && url.pathname === "/sitemap.xml") {
      try {
        const staticResponse = await env.ASSETS.fetch(request);
        const staticText = await staticResponse.text();
        const books = await getBooks();
        const entries = books.map(book => '<url><loc>' + xml(bookUrl(book)) + '</loc>' + (book.updatedAt && /^\\d{4}-\\d{2}-\\d{2}/.test(book.updatedAt) ? '<lastmod>' + xml(new Date(book.updatedAt).toISOString().slice(0,10)) + '</lastmod>' : '') + '</url>').join("");
        const dynamic = staticText.replace("</urlset>", entries + "</urlset>");
        return response(dynamic,"application/xml; charset=utf-8");
      } catch {
        return env.ASSETS.fetch(request);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
