# Portfolio audit and redesign plan

## Repository baseline
- Repository: Pranav-Alok/Pranav-Alok.github.io
- Default branch: main
- Hosting: GitHub Pages (user site repository)
- Current files: README.md, index.html, resume.pdf
- Main branch preserved; redesign work is isolated on redesign-2027.

## Existing implementation audit
The current site is a single-page static HTML document with embedded CSS and no JavaScript.
It uses Inter from Google Fonts, a dark navy background, cyan accent, fixed navigation, a two-column hero, cards, skill chips, and a simple education/experience timeline.

### Strengths to retain
- Lightweight static deployment suitable for GitHub Pages.
- Clear section anchors and a straightforward single-page structure.
- Includes CV link and initial projects/skills/education sections.
- No framework or build chain to maintain.

### Issues to address
1. All CSS is embedded in index.html, making maintenance and iteration harder.
2. Navigation links are hidden below 900px with no mobile menu.
3. Contact section links point to generic GitHub and LinkedIn homepages instead of the owner's profiles.
4. CGPA is displayed as 8.4/10; confirm the current official figure before publication.
5. The project claims and metrics in the current page need source/artefact verification before reuse.
6. Projects do not link to repositories, demos, reports, or screenshots.
7. The About section is generic and does not communicate a distinct research direction.
8. Skills are a flat list, without grouping by analytical workflow or proficiency evidence.
9. Education and experience are combined; no distinct research, experience, publications, fieldwork, or achievement records.
10. No structured content data, update log, SEO/social metadata, sitemap, or documented publishing workflow.

## Recommended direction
A custom hybrid identity: editorial academic portfolio + consultancy-grade information hierarchy + restrained data-visualisation details.
- Warm light canvas, deep ink/navy typography, muted blue/teal accents, restrained orange highlight.
- Strong typography and whitespace; avoid generic gradients, glassmorphism, and excessive motion.
- Accessible contrast, visible focus styles, semantic landmarks, skip link, reduced-motion support, and responsive navigation.
- Project cards should prioritise question, method, evidence/output, status, and links.

## Proposed static architecture
Keep GitHub Pages and vanilla HTML/CSS/JS for the first iteration. Render portfolio sections from JSON so new achievements can be added without editing layout code.

```
index.html
assets/
  images/
  documents/
css/
  main.css
  components.css
  responsive.css
js/
  main.js
  render.js
data/
  profile.json
  projects.json
  experience.json
  achievements.json
  publications.json
  education.json
docs/
  PORTFOLIO_AUDIT.md
README.md
resume.pdf
```

## Content policy
- Never publish an unverified CGPA, award, metric, publication, role, or project outcome.
- Distinguish completed work, ongoing work, and planned work.
- Prefer links to primary evidence: repository, report, dashboard, paper, certificate, or conference programme.
- Keep private or confidential internship material off the public site unless explicitly cleared.
- Keep the existing resume.pdf unchanged until a newer approved CV is supplied.

## Implementation sequence
1. Approve visual direction and content priorities.
2. Build responsive shell and homepage on redesign-2027.
3. Split CSS/JS and move content into JSON data files.
4. Add project, experience, publication, education, and achievement views.
5. Add an update workflow and optional admin interface only if needed.
6. Validate keyboard access, mobile layout, metadata, broken links, and performance.
7. Review branch diff and deploy only after approval.

## Known content requiring confirmation
- Current CGPA: current website says 8.4/10; newer information shared in chat says 8.8/10. Confirm before public display.
- Location: current page says Mumbai, India; check whether this is appropriate to publish.
- Project scope/outcomes: PM2.5 Spatial Mapper, Kochi Transport Analytics Dashboard, BRSR Sustainability Analytics, and Climate Risk Assessment all need evidence links and final wording.
- Experience: add Equidem only with an accurate description and clearance for public disclosure.
- LinkedIn URL: use the supplied profile URL, not the generic LinkedIn homepage.
