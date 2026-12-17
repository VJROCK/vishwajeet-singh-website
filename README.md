# Vishwajeet Singh — personal website

A static website: plain HTML, CSS and JavaScript with no build step.

## Files
- `index.html` is the home page: about, expertise, experience, writing, credentials and contact.
- `technologies.html` is the Topics page, and `technologies/*.html` holds one page per area. Each area has a `group` in `assets/site-data.js` (Cloud platforms, AI and data, Architecture, Software engineering, Operations and security, Industry). The Topics menu shows the groups in that order, with the topics of each area from A to Z. The file addresses kept their old names so that links still work.
- `cloud-services.html` compares Azure, AWS and Google Cloud, and `cloud/*.html` lists the services of each one. `scripts/cloud.py` builds these four pages, so do not edit them by hand. `assets/cloud.js` runs the find box and category buttons.
- `architecture.html` is the Architecture page, and `architecture/*.html` holds the Azure, AWS and GCP reference architectures.
- `articles.html` is the articles page, with topic filters and search.
- `articles/*.html` holds one page per article.
- `career/*.html` holds the career, interview practice and AI pages. They ask search engines not to list them.
- `interview.html` lists the interview roles in nine sections, and `interview/*.html` holds one page per role. The roles in the menu come from `roles` in `assets/site-data.js`.
- `assets/career.js` runs the resume editor, the to-do list and the practice progress. All of it is saved in the browser only.
- `ats-resume-checker.html` is the ATS Resume Checker tab. Tabs without a menu come from `tools` in `assets/site-data.js`.
- `assets/ats-engine.js` holds the ATS rules (reading a resume and job posting, scoring, rewriting, page layout), and `assets/ats.js` runs the page. Skill names it knows are at the top of `ats-engine.js`. It loads pdf.js, mammoth, jsPDF and docx from jsDelivr when needed. Resumes stay in the browser, unless a visitor adds their own Anthropic API key for the optional AI rewrite. Never put a key in the code.
- `prep-from-job-description.html` and `prep-from-resume.html` are the two interview prep tabs. `assets/prep-engine.js` holds the rules that turn a posting or a resume into questions and answers, `assets/prep-bank.js` holds the questions about skills (one line each, easy to add to), and `assets/prep.js` runs both pages, the timer and the downloads. Questions come in three rounds (Technical, Behavioral / Competency, Hiring Manager) with at least 10 each. Facts about the person come only from their resume, and anything else is a [blank] to fill in.
- `assets/ats-io.js` is shared by the ATS checker and the prep tabs: reading and making PDF and DOCX files, and the optional Claude request.
- `assets/site-data.js` lists every menu item, article and topic. The menus, sidebar and search all read from it.
- `assets/main.js` builds the top bar, sidebar, Topics panel and search.
- `assets/style.css` holds the styles. The colors are at the top of the file.

## Run locally
Run `python3 -m http.server 8000 --bind 127.0.0.1` in this folder and open http://localhost:8000.

## Deploy
The site is live on GitHub Pages at https://vjrock.github.io/vishwajeet-singh-website/. Every push to `main` publishes it within a minute or two.

## Link previews and sitemap
After adding or renaming pages, run `python3 scripts/seo.py`. It adds link-preview tags to every page and rebuilds `sitemap.xml` and `robots.txt`. Pages marked `noindex` stay out of the sitemap.

## Add an article
1. Copy any file in `articles/` and change the text. Each `<section>` with a `data-topic` shows up in the Topics panel.
2. Add a card for it in `articles.html`.
3. Add it to `articles` in `assets/site-data.js`.

## Add a technology topic
Copy a `<section>` in one of the `technologies/` pages and change its `id`, `data-topic` and text. Add it to that area in `assets/site-data.js` so search finds it, and to the list in `technologies.html`.

After changing a file in `assets/`, raise the `?v=27` number on the page links so returning visitors get the new version.

## Add or change a cloud service
1. Edit the list in `scripts/cloud/azure.txt`, `aws.txt` or `gcp.txt`. One line is one service: `Name | one-line explanation | step > step > *this service > step | status note`. The star marks the service itself, and the status note is optional (for example a retirement date).
2. The comparison table comes from `scripts/cloud/compare.txt`. Use the same names as in the lists.
3. Run `python3 scripts/cloud.py && python3 scripts/seo.py`.

Names and status notes were last checked in December 2026 against the official product lists and the AWS lifecycle page (https://docs.aws.amazon.com/general/latest/gr/service-lifecycle.html).

## NEW labels
New content shows a small NEW label for 2 days, and then the label disappears by itself. Give each new item its time in UTC, from `date -u +%Y-%m-%dT%H:%M:%SZ`:
- New page, role, article or topic: add `"added": "<time>"` to its entry in `assets/site-data.js`. The menus, cards, search and page heading all pick it up.
- New questions or sections on an existing page: put `data-added="<time>"` on each new `<div class="q">` or `<section>`, and set `"updated": "<time>"` on that page's entry in `assets/site-data.js`.

Old times can stay. They have no effect after 2 days.
