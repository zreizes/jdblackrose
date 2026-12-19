// Builds the site into dist/. Run with: node build.mjs
import { readFileSync as read, writeFileSync as write, rmSync, mkdirSync, cpSync } from 'node:fs';

const site = JSON.parse(read('content/site.json', 'utf8'));
const series = JSON.parse(read('content/books.json', 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// The first series in books.json is the one featured on the home page.
const lead = series[0];
const leadBook = lead.books[0];
const summoner = series.find(s => s.slug === 'summoners-mark');
const rest = series.filter(s => s !== lead && s !== summoner);
const pages = [];

const nav = [['books.html', 'Books'], ['about.html', 'About'], ['blog.html', 'Blog'], ['newsletter.html', 'Newsletter'], ['contact.html', 'Contact']];
const cover = (b, cls = '', lazy = true) => `<img class="cover ${cls}" src="assets/covers/${b.cover}.webp" alt="Cover of ${esc(b.title)}" width="440" height="660"${lazy ? ' loading="lazy"' : ''}>`;
const quote = ([q, who]) => `<figure class="quote"><blockquote>“${esc(q)}”</blockquote><figcaption>${esc(who)}</figcaption></figure>`;
const signup = id => `<form class="signup" action="${site.mailerlite}" method="post" target="_blank">
<label for="${id}">Get news of her next book</label>
<div class="field-row"><input id="${id}" type="email" name="fields[email]" autocomplete="email" placeholder="Your email address" required><input type="hidden" name="ml-submit" value="1"><button type="submit">Sign up</button></div>
<p class="status" role="status"></p>
</form>`;

// One clear store button, then the other stores as quieter links.
const stores = b => `<div class="stores"><a class="btn" href="${b.buy[0][1]}">Get it on ${esc(b.buy[0][0])}</a>${b.buy.length > 1 ? `<p>Also at ${b.buy.slice(1).map(([n, u]) => `<a href="${u}">${esc(n)}</a>`).join(' ')}</p>` : ''}</div>`;
// A cover that opens the quick look. Without JavaScript it goes to the series page.
const look = (s, b, inner) => `<a href="${s.slug}.html#${b.id}" data-look="${b.id}" aria-haspopup="dialog">${inner}</a>`;
const lookParts = () => `${series.flatMap(s => s.books.map(b => `<template id="look-${b.id}"><div class="look-grid">${cover(b, '', false)}<div><h2 id="look-title">${esc(b.title)}</h2><p class="sub">${esc(b.place)}</p></div><div class="look-text"><p>${esc(b.text)}</p>${stores(b)}<p><a class="more" href="${s.slug}.html">More about ${esc(s.name)}</a></p></div></div></template>`)).join('\n')}
<dialog id="look" aria-labelledby="look-title"><div class="panel"><div class="grip" aria-hidden="true"></div><div class="look-body"></div><button type="button" class="quiet" data-close>Close</button></div></dialog>`;
const check = '<svg class="check" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.7 4.7L19 7.5"/></svg>';
const copyButton = id => `<button type="button" class="quiet copy" data-copy="${id}" hidden><span class="icons"><svg class="copy-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11"/><path d="M15 9V4H4v11h5"/></svg>${check}</span><span class="label" aria-live="polite">Copy this bio</span></button>`;

// Reader quotes that drift sideways. Without JavaScript the row scrolls by hand.
const ticker = s => `<section class="ticker" aria-label="What readers and listeners say about ${esc(s.name)}">
<div class="ticker-row" tabindex="0"><ul>${s.reviews.map(([q, who]) => `<li><blockquote>“${esc(q)}”</blockquote><p>${esc(who)}</p></li>`).join('')}</ul></div>
<div class="wrap ticker-foot"><p>${esc(s.rating)}</p><button type="button" class="quiet" data-ticker hidden>Pause</button></div>
</section>`;

function page(file, title, description, body, { active = '', ld = null, index = true, image = 'assets/img/share.jpg', looks = false } = {}) {
  const url = `${site.url}/${file === 'index.html' ? '' : file}`;
  if (index) pages.push(url);
  write(`dist/${file}`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${site.launched && index ? '' : '<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="J.D. Blackrose">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1b1426">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/marcellus-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/site.css">
<script>try{sessionStorage.getItem('seen:'+location.pathname)&&document.documentElement.classList.add('seen')}catch(e){}</script>
<script src="assets/site.js" defer></script>
<script type="speculationrules">{"prefetch":[{"source":"document","where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top wrap">
<a class="name" href="index.html">J.D. Blackrose</a>
<nav aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === active ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
</header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
<p>© ${new Date().getFullYear()} J.D. Blackrose</p>
<nav aria-label="Elsewhere">${site.social.map(([t, u]) => `<a href="${u}">${t}</a>`).join('')}<a href="media-kit.html">Media kit</a><a href="privacy.html">Privacy</a></nav>
</div></footer>
${looks ? lookParts() : ''}
</body>
</html>
`);
}

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
cpSync('assets', 'dist/assets', { recursive: true });

const person = { '@type': 'Person', name: 'J.D. Blackrose', url: site.url, image: `${site.url}/assets/img/jd-blackrose-stone.webp`, sameAs: site.social.map(s => s[1]) };

// Home
page('index.html', `J.D. Blackrose: ${site.tagline.toLowerCase()}`, site.description, `
<section class="hero wrap">
<div class="hero-text">
<h1>${esc(site.tagline)}</h1>
<p class="lead">Waylon Jenkins is a Hollywood makeup artist who happens to be a zombie. So when corpses start turning up with limbs missing, the police captain thinks he knows who is to blame.</p>
<div class="actions"><a class="btn" href="${lead.audio.free}">Hear the first story free</a><a class="more" href="${leadBook.buy[0][1]}">Get the book</a></div>
</div>
<div class="hero-cover">${look(lead, leadBook, cover(leadBook, 'lift', false))}</div>
</section>
<section class="offer"><div class="wrap">
<div><h2>Waylon is missing a body part. So are the murder victims.</h2>
<p>The police captain has a theory: who else in Hollywood needs the spare parts? So now Waylon has to catch the real killer, keep his most famous client safe, and replace the piece that fell off in the shower.</p>
<p class="tease">Which piece? You’ll find out in the very first line.</p></div>
<div class="offer-buy">
<a class="btn" href="${lead.audio.free}">Listen free and find out</a>
<a class="btn" href="${lead.audio.all}">Buy all four on audio, ${lead.audio.price}</a>
<a class="btn outline" href="${leadBook.buy[0][1]}">Buy the book on ${esc(leadBook.buy[0][0])}</a>
<p>${esc(lead.audio.deal)} It’s all performed by Soundbooth Theater, the studio behind the Dungeon Crawler Carl audiobooks.</p>
</div>
</div></section>
${ticker(lead)}
<section class="wrap pad">
<h2><a href="summoners-mark.html">The Summoner’s Mark</a></h2>
<p class="sub">Becs Greenblatt is a bird-watcher who summons demons. Seven books, all out now, starting with Demon Kissed.</p>
<div class="shelf seven">${summoner.books.map(b => look(summoner, b, cover(b))).join('')}</div>
</section>
<section class="band"><div class="wrap">
<h2>More from J.D.</h2>
<div class="trio duo">${rest.map(s => `<article>${look(s, s.books[0], cover(s.books[0]))}<div><h3><a href="${s.slug}.html">${esc(s.name)}</a></h3><p>${esc(s.short)}</p><a class="more" href="${s.slug}.html">About the book</a></div></article>`).join('')}</div>
</div></section>
<section><div class="wrap pad about-strip">
<a href="about.html" class="portrait"><img src="assets/img/jd-blackrose-stone.webp" alt="J.D. Blackrose, smiling, in front of a stone wall" width="544" height="680" loading="lazy"></a>
<div><h2>About J.D.</h2>
<p>J.D. Blackrose writes paranormal, fantasy, science fiction and romance. She also reviews books, interviews other authors and is working on a ghost story.</p>
<p><a class="more" href="about.html">More about J.D.</a></p></div>
<div id="newsletter"><h2>Newsletter</h2>${signup('em-home')}</div>
</div></section>`, { looks: true, ld: { '@context': 'https://schema.org', ...person } });

// All books
page('books.html', 'Books by J.D. Blackrose', 'Every series by J.D. Blackrose: Zombie Cosmetologist, The Summoner’s Mark, Monster Hunter Mom and The Soul Wars.', `
<div class="wrap page-head"><h1>Books</h1><p class="lead">Four series, and you can start with any of them. If you can’t choose, start with Zombie Cosmetologist. The first story is free to hear.</p></div>
${series.map((s, i) => `<section class="${i % 2 ? '' : 'band'}"><div class="wrap series-row${s.books.length > 1 ? ' long' : ''}">
<div class="series-text"><h2><a href="${s.slug}.html">${esc(s.name)}</a></h2><p>${esc(s.short)}</p>
<div class="actions"><a class="btn quiet" href="${s.slug}.html">${s.books.length > 1 ? 'See all seven' : 'See the book'}</a>${s.audio ? `<a class="more" href="${s.audio.free}">Hear the first story free</a>` : ''}</div></div>
<div class="${s.books.length > 1 ? 'shelf' : 'single'}">${s.books.map(b => look(s, b, cover(b))).join('')}</div>
</div></section>`).join('\n')}`, { active: 'books.html', looks: true });

// Series pages
for (const s of series) {
  const many = s.books.length > 1;
  const others = series.filter(o => o !== s);
  page(`${s.slug}.html`, `${s.name} by J.D. Blackrose`, s.short, `
<div class="wrap page-head"><h1>${esc(s.name)}</h1><p class="lead">${esc(s.intro)}</p>
${s.opening ? `<p class="opening">The first line is “${esc(s.opening)}”</p>` : ''}</div>
<section class="band"><div class="wrap${many ? ' book-list' : ''}">
${s.books.map(b => `<article class="book" id="${b.id}">
${cover(b, 'lift', false)}
<div><h2>${esc(b.title)}</h2><p class="sub">${esc(b.place)}</p><p>${esc(b.text)}</p>
${b.contents ? `<p>In this book:</p><ul class="contents">${b.contents.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
${stores(b)}</div>
</article>`).join('\n')}
</div></section>
${s.audio ? `<section class="wrap pad listen"><h2>Listen to it</h2><p>${esc(s.audio.text)}</p><div class="actions"><a class="btn" href="${s.audio.free}">Hear Pluck & Cover free</a><a class="more" href="${s.audio.all}">Get all four on audio</a></div></section>`.replace('Pluck & Cover free', 'Pluck &amp; Cover free') : ''}
${s.quotes.length ? `<section class="wrap pad quotes">${s.quotes.map(quote).join('')}</section>` : ''}
<section class="wrap pad others"><h2>Her other series</h2><div class="trio">${others.map(o => `<article><a href="${o.slug}.html">${cover(o.books[0])}</a><div><h3><a href="${o.slug}.html">${esc(o.name)}</a></h3><p>${esc(o.short)}</p></div></article>`).join('')}</div></section>`, {
    active: 'books.html',
    ld: { '@context': 'https://schema.org', '@type': 'BookSeries', name: s.name, author: person, hasPart: s.books.map((b, i) => ({ '@type': 'Book', name: b.title, ...(many ? { position: i + 1 } : {}), author: { '@type': 'Person', name: 'J.D. Blackrose' }, publisher: s.publisher, url: `${site.url}/${s.slug}.html#${b.id}` })) }
  });
}

const shorts = [['The Ghost Train', 'Third Flatiron, Spring 2019 and Best of 2019'], ['Welcome, Death', 'The Jewish Book of Horror'], ['The Space Ark', 'HOZ Journal of Speculative Fiction'], ['Poisoned by Sugar', 'Witches, Warriors, and Wise Women'], ['The Book Burning', 'Curiosities'], ['Don’t Fool an Earth Witch', 'Mother’s Revenge']];
const talks = ['Why first lines matter', 'Starting a writing career after 40', 'Building a writing habit', 'What I learned writing a series', 'Why audiobooks matter now'];

page('about.html', 'About J.D. Blackrose', 'J.D. Blackrose writes paranormal, fantasy, science fiction and romance, reviews books and interviews other authors.', `
<section class="wrap about"><img class="portrait-lg" src="assets/img/jd-blackrose-stone.webp" alt="J.D. Blackrose, smiling, in front of a stone wall" width="544" height="680">
<div><h1>About J.D.</h1>
<p class="lead">J.D. Blackrose writes paranormal, fantasy, science fiction and romance, usually with jokes in it.</p>
<p>She’s the author of Zombie Cosmetologist, about an undead Hollywood makeup artist, and The Summoner’s Mark, a seven-book urban fantasy series, along with Monster Hunter Mom and The Soul Wars. She’s now writing a horror novella, which is a ghost story.</p>
<p>On her blog she reviews books and interviews other writers, including Martha Wells and T. Kingfisher. You’ll often find her at conventions like DragonCon, so come say hello.</p>
<p>As Joelle M. Reizes, she also co-wrote two children’s holiday stories, Courageous Candles for Hanukkah and The Misshapen Hamentash for Purim.</p>
<div class="actions"><a class="btn" href="books.html">See her books</a><a class="more" href="contact.html">Write to her</a></div></div></section>
<section class="band"><div class="wrap two"><div><h2>Short stories</h2><dl class="shorts">${shorts.map(([t, w]) => `<div><dt>${esc(t)}</dt><dd>${esc(w)}</dd></div>`).join('')}</dl></div>
<div><h2>Talks and interviews</h2><p>J.D. is happy to come on your podcast, panel or book club. She likes to talk about:</p><ul class="plain">${talks.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p><a class="more" href="media-kit.html">Photos and bios for hosts</a></p></div></div></section>`, { active: 'about.html', ld: { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: person } });

page('media-kit.html', 'Media kit for J.D. Blackrose', 'Bios, photos and covers for hosts, reviewers and event organizers.', `
<div class="wrap page-head"><h1>Media kit</h1><p class="lead">Bios, photos and covers for anyone introducing J.D. Copy whatever you need.</p></div>
<section class="band"><div class="wrap two"><div><h2>Short bio</h2><p id="bio-short">J.D. Blackrose writes funny urban fantasy, including Zombie Cosmetologist and the seven-book Summoner’s Mark series. She reviews books and interviews authors at slipperywords.com.</p>${copyButton('bio-short')}</div>
<div><h2>Longer bio</h2><p id="bio-long">J.D. Blackrose is the author of The Summoner’s Mark, a seven-book urban fantasy series that begins with Demon Kissed and ends with Angel Flash. Her other series, published by Falstaff Books, are Zombie Cosmetologist, Monster Hunter Mom and The Soul Wars. Her short stories have appeared in The Jewish Book of Horror, Curiosities and Third Flatiron’s Best of 2019, among others. She reviews books and interviews authors at slipperywords.com.</p>${copyButton('bio-long')}</div></div></section>
<section class="wrap pad"><h2>Photos</h2><div class="photos"><a href="assets/img/jd-blackrose-stone.webp" download><img src="assets/img/jd-blackrose-stone.webp" alt="J.D. Blackrose with short silver and purple hair, in front of a stone wall" width="544" height="680"><span>Download this photo</span></a><a href="assets/img/jd-blackrose-glasses.webp" download><img src="assets/img/jd-blackrose-glasses.webp" alt="J.D. Blackrose in glasses, resting her chin on her hand" width="604" height="755"><span>Download this photo</span></a></div></section>
<section class="band"><div class="wrap"><h2>Covers</h2><p class="sub">Choose a cover to download it.</p><div class="shelf wide">${series.flatMap(s => s.books).map(b => `<a href="assets/covers/${b.cover}.webp" download>${cover(b)}</a>`).join('')}</div></div></section>
<section class="wrap pad"><h2>Interviews and events</h2><p>Send J.D. the date, the audience and what you’d like her to talk about.</p><a class="btn" href="contact.html">Ask J.D.</a></section>`);

page('blog.html', 'Blog by J.D. Blackrose', 'Author interviews, book reviews and convention reports from J.D. Blackrose.', `
<div class="wrap page-head"><h1>Blog</h1><p class="lead">Author interviews, book reviews and what happened at the convention. The blog lives at slipperywords.com.</p></div>
<section class="band"><div class="wrap"><ul class="posts">${site.posts.map(([t, d, u, x]) => `<li><h2><a href="${u}">${esc(t)}</a></h2><p>${esc(x)}</p><time>${d}</time></li>`).join('')}</ul><a class="btn" href="${site.blog}">Read all her posts</a></div></section>`, { active: 'blog.html' });

page('newsletter.html', 'J.D. Blackrose’s newsletter', 'Get news and special offers from J.D. Blackrose by email.', `
<div class="wrap page-head narrow"><h1>Newsletter</h1><p class="lead">News about her books and special offers, sent to your inbox.</p>${signup('em')}<p class="sub">You can unsubscribe from any email. <a href="privacy.html">How your address is used</a></p></div>`, { active: 'newsletter.html' });

page('contact.html', 'Contact J.D. Blackrose', 'Write to J.D. Blackrose about her books, interviews or events.', `
<div class="wrap page-head narrow"><h1>Contact</h1><p class="lead">Tell J.D. what you thought of a book, or ask her to your podcast, panel or book club.</p>
<form class="contact" name="contact" method="post" action="/thanks.html" data-netlify="true" netlify-honeypot="website">
<input type="hidden" name="form-name" value="contact"><p hidden><label>Leave this empty <input name="website"></label></p>
<label for="c-name">Your name</label><input id="c-name" name="name" autocomplete="name" required>
<label for="c-email">Your email</label><input id="c-email" name="email" type="email" autocomplete="email" required>
<label for="c-message">Your message</label><textarea id="c-message" name="message" rows="7" required></textarea>
<button type="submit">${check}<span class="label">Send message</span></button><p class="status" role="status"></p></form></div>`, { active: 'contact.html' });

page('thanks.html', 'Message sent', 'Your message is on its way to J.D. Blackrose.', `
<div class="wrap page-head narrow"><h1>Your message is on its way</h1><p class="lead">Thanks for writing. J.D. reads these herself.</p><a class="btn" href="books.html">See her books</a></div>`.replace(' J.D. reads these herself.', ''), { index: false });

page('privacy.html', 'Privacy', 'What this site does with your information.', `
<div class="wrap page-head narrow prose"><h1>Privacy</h1>
<p>This site doesn’t use cookies, ads or tracking.</p>
<h2>If you join the newsletter</h2><p>Your email address goes to MailerLite, the service that sends the newsletter. Every email has an unsubscribe link.</p>
<h2>If you use the contact form</h2><p>Your name, email address and message are stored by Netlify, which hosts this site, and passed on to J.D. so she can reply.</p>
<h2>If you follow a link</h2><p>Stores, social networks and the blog at slipperywords.com have their own privacy policies.</p>
<p>To have your information removed, <a href="contact.html">write to J.D.</a></p></div>`);

page('404.html', 'Page not found', 'That page isn’t here.', `
<div class="wrap page-head narrow"><h1>That page isn’t here</h1><p class="lead">Demons, probably. The books are all still where they should be.</p><a class="btn" href="/books.html">See the books</a></div>`, { index: false });

// The 404 page can be served from any address, so its links start at the root.
write('dist/404.html', read('dist/404.html', 'utf8').replace(/(href|src)="(?!https?:|#|\/)/g, '$1="/'));
write('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
write('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
console.log(`Built ${pages.length + 2} pages into dist/`);
