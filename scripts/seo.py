#!/usr/bin/env python3
"""Add link-preview (Open Graph) tags to every page and rebuild sitemap.xml and robots.txt.

Run from the site folder after adding or renaming pages:  python3 scripts/seo.py
Safe to run again: it replaces the tags it added before.
"""
import html
import pathlib
import re
import subprocess
from datetime import date

BASE = "https://vjrock.github.io/vishwajeet-singh-website/"
ROOT = pathlib.Path(__file__).resolve().parent.parent
START, END = "<!-- seo:start -->", "<!-- seo:end -->"


def last_changed(path):
    try:
        out = subprocess.run(["git", "log", "-1", "--format=%cs", "--", str(path)],
                             cwd=ROOT, capture_output=True, text=True).stdout.strip()
        return out or date.today().isoformat()
    except OSError:
        return date.today().isoformat()


def main():
    pages = sorted(p for p in ROOT.rglob("*.html") if ".git" not in p.parts and "scripts" not in p.parts)
    urls = []
    for page in pages:
        rel = page.relative_to(ROOT).as_posix()
        url = BASE if rel == "index.html" else BASE + rel
        text = page.read_text(encoding="utf-8")
        title = re.search(r"<title>(.*?)</title>", text, re.S)
        desc = re.search(r'<meta name="description" content="(.*?)">', text, re.S)
        title = title.group(1).strip() if title else "Vishwajeet Singh"
        desc = desc.group(1).strip() if desc else ""
        block = "\n".join([
            START,
            f'<link rel="canonical" href="{url}">',
            '<meta property="og:type" content="website">',
            '<meta property="og:site_name" content="Vishwajeet Singh">',
            f'<meta property="og:title" content="{html.escape(html.unescape(title))}">',
            f'<meta property="og:description" content="{desc}">',
            f'<meta property="og:url" content="{url}">',
            '<meta name="twitter:card" content="summary">',
            END,
        ])
        text = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", text, flags=re.S)
        text = text.replace("</head>", block + "\n</head>", 1)
        page.write_text(text, encoding="utf-8")
        if 'name="robots" content="noindex"' not in text:
            urls.append((url, last_changed(page)))

    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    lines += [f"  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>" for u, d in urls]
    lines.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8")
    print(f"{len(pages)} pages tagged, {len(urls)} in sitemap")


if __name__ == "__main__":
    main()
