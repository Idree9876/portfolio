# Iderjavkhlan's portfolio

My personal site: who I am, what I've built and how to reach me. Plain HTML, CSS and JavaScript,
with no framework, build step or dependencies.

**Live:** <https://iderjavkhlan.vercel.app>

## Run it locally

```bash
npm start        # http://localhost:4173
npm run dev      # restarts the server when server.js changes
```

`npm install` is not needed. `server.js` uses only Node's built-in modules (Node 18+). Use
`PORT=5000 npm start` for another port.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | English page: intro, about, work, contact |
| `mn.html` | The same page in Mongolian. Change both when you edit content |
| `styles.css` | Colours and type (at the top), layout, small screens |
| `script.js` | Language button, local time, terminal playback, scroll animation, menu highlight, copy-email button, footer year |
| `jarvis-demo.js` | Live Jarvis animation on its project card. Draws only while it is on screen |
| `social.js` | Extra profile links. Kept out of Git, so the page simply leaves them out if it is missing |
| `assets/` | Project recordings with still versions for reduced motion, monogram, fonts |
| `demos/calculator.html` | Playable Pocket Calculator demo |
| `cv-source.html`, `cv.pdf` | English CV: source and PDF |
| `cv-mn-source.html`, `cv-mn.pdf` | Mongolian CV: source and PDF |
| `server.js` | Local preview server, not deployed |
| `robots.txt`, `sitemap.xml` | Help search engines find both pages |
| `vercel.json` | Security headers and cache rules |

## Notes

- The portrait is kept out of Git; the site needs `assets/portrait-studio.webp` and `assets/portrait-person.webp` (the same photo with the background removed).
- The page is readable and usable without JavaScript.
- Fonts are self-hosted, and there is no tracking.

## Deploy

```bash
vercel deploy          # preview
vercel deploy --prod   # production
```

## Credits

Set in [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk) (English) and
[Golos Text](https://fonts.google.com/specimen/Golos+Text) (Mongolian), both under the SIL Open Font
License.
