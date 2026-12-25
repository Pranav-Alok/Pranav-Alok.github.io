# Pranav-Alok.github.io

Personal research and professional portfolio for **Pranav Alok** — B.Sc. Analytics and Sustainability Studies, Tata Institute of Social Sciences, Mumbai (2023–2027).

> **Branch note:** Active redesign work is isolated on the `redesign-2027` branch. `main` and `resume.pdf` remain unchanged.

## Architecture

A lightweight, dependency-free static site built for GitHub Pages using vanilla HTML, CSS, JavaScript (ES modules), and JSON content files:

```text
index.html
assets/
  images/
    favicon.svg
  documents/
css/
  main.css         # Cascade layers, design tokens, base typography, layout
  components.css   # Navigation, hero schematic, cards, filters, ledger, footer
  responsive.css   # Breakpoints, reduced-motion, forced-colors, print styles
js/
  main.js          # Data loading, responsive nav, scrollspy
  render.js        # Safe DOM builders (createElement + replaceChildren)
data/
  profile.json
  research.json
  projects.json
  experience.json
  education.json
  publications.json
  achievements.json
  updates.json
docs/
  PORTFOLIO_AUDIT.md
resume.pdf
```

## Updating Content

All structured content lives in `data/*.json`:
- Set `"published": false` on any entry in `projects.json`, `experience.json`, `publications.json`, or `achievements.json` to keep drafts off the live page.
- CGPA in `data/education.json` stays hidden while `"cgpaPublished": false`.
- Keep unverified claims, metrics, and confidential details unpublished until confirmed with primary evidence links.

## Local Preview

Because browsers restrict `fetch()` requests for JSON files over `file://`, preview the site using a local HTTP server from the repository root:

```powershell
# Using Node.js (zero install via npx)
npx serve .

# Or using Python
python -m http.server 8000
```

Then open `http://localhost:3000` (for `serve`) or `http://localhost:8000` (for Python) in your browser.
