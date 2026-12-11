# Vishwajeet Singh — personal website

A static website: plain HTML, CSS and JavaScript with no build step.

## Files
- `index.html` is the home page: about, expertise, experience, writing, credentials and contact.
- `technologies.html` lists every technology topic, and `technologies/*.html` holds one page per area.
- `architecture.html` is the Architecture page, and `architecture/*.html` holds the Azure, AWS and GCP reference architectures.
- `articles.html` is the articles page, with topic filters and search.
- `articles/*.html` holds one page per article.
- `career/*.html` holds the career, interview practice and AI pages. They ask search engines not to list them.
- `interview.html` lists the interview roles in nine sections, and `interview/*.html` holds one page per role. The roles in the menu come from `roles` in `assets/site-data.js`.
- `assets/career.js` runs the resume editor, the to-do list and the practice progress. All of it is saved in the browser only.
- `assets/site-data.js` lists every menu item, article and topic. The menus, sidebar and search all read from it.
- `assets/main.js` builds the top bar, sidebar, Topics panel and search.
- `assets/style.css` holds the styles. The colors are at the top of the file.

## Run locally
Run `python3 -m http.server 8000 --bind 127.0.0.1` in this folder and open http://localhost:8000.

## Deploy
Upload the folder to any static host: GitHub Pages, Netlify, Vercel or Azure Static Web Apps.

## Add an article
1. Copy any file in `articles/` and change the text. Each `<section>` with a `data-topic` shows up in the Topics panel.
2. Add a card for it in `articles.html`.
3. Add it to `articles` in `assets/site-data.js`.

## Add a technology topic
Copy a `<section>` in one of the `technologies/` pages and change its `id`, `data-topic` and text. Add it to that area in `assets/site-data.js` so search finds it, and to the list in `technologies.html`.

After changing a file in `assets/`, raise the `?v=18` number on the page links so returning visitors get the new version.
