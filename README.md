# jdblackrose.com

The author site for J.D. Blackrose. It's plain HTML and CSS, built by one small script with nothing to install.

## See it on your computer

    node build.mjs
    npx serve dist

## Change something

- Books, descriptions and store links: `content/books.json` (the first series is the one featured on the home page)
- Reader quotes and the audio price on the home page: `reviews`, `rating`, `price` and `deal` in `content/books.json`. Only use real quotes.
- Tagline, social links and blog posts: `content/site.json`
- Covers: `assets/covers/` (the file name matches `cover` in `books.json`)
- About, media kit and other page text: `build.mjs`
- Colors and layout: `assets/site.css`
- Quick look, button states and cover reveals: `assets/site.js`

## Put it online

Netlify builds it with the settings in `netlify.toml`. The contact form uses Netlify Forms, so turn on form detection for the site and add the email address that should get the messages.

## Before launch

- [ ] Replace the covers and photos with the original files. The ones here are screen captures.
- [ ] Send one test signup and one test contact message.
- [ ] J.D. approves the text and quotes.
- [ ] Set `launched` to `true` in `content/site.json`. Until then, search engines are told to stay away.
- [ ] Point jdblackrose.com at the site.
