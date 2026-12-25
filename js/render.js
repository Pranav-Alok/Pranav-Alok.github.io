/**
 * Safe DOM rendering helpers for Pranav Alok's portfolio.
 * Uses document.createElement and Element.prototype.replaceChildren()
 * to avoid raw HTML string interpolation.
 */

function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text != null) node.textContent = options.text;
  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      if (value != null && value !== false) {
        node.setAttribute(key, value === true ? "" : String(value));
      }
    }
  }
  if (children.length > 0) {
    node.append(...children.filter(Boolean));
  }
  return node;
}

function isSafeUrl(url) {
  if (typeof url !== "string" || url.trim() === "") return false;
  if (
    url.startsWith("#") ||
    url.startsWith("./") ||
    url.startsWith("/") ||
    url.startsWith("projects/") ||
    url.endsWith(".pdf") ||
    url.endsWith(".html")
  ) {
    return true;
  }
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

function createExternalLink(href, label, className = "") {
  const isExternal = /^https?:\/\//i.test(href);
  const attrs = { href };
  if (isExternal) {
    attrs.target = "_blank";
    attrs.rel = "noopener noreferrer";
  }
  return el("a", { className, text: label, attrs });
}

function statusBadge(label, variant = "") {
  const classes = ["status-badge"];
  if (variant) classes.push(`status-badge--${variant}`);
  return el("span", { className: classes.join(" "), text: label });
}

function createTagList(items, variant = "") {
  const tagClass = variant ? `tag tag--${variant}` : "tag";
  const ul = el("ul", { className: "tag-list" });
  for (const item of items) {
    ul.append(el("li", { className: tagClass, text: item }));
  }
  return ul;
}

/**
 * Hydrate profile fields where JSON data is supplied.
 */
export function renderProfile(profile) {
  if (!profile) return;

  const focusContainer = document.getElementById("hero-focus-list");
  if (focusContainer && Array.isArray(profile.focusAreas)) {
    focusContainer.replaceChildren(
      ...profile.focusAreas.map((area) => el("li", { text: area }))
    );
  }

  const aboutLead = document.getElementById("about-lead");
  if (aboutLead && profile.about?.lead) {
    aboutLead.textContent = profile.about.lead;
  }

  const aboutBody = document.getElementById("about-body");
  if (aboutBody && profile.about?.body) {
    aboutBody.textContent = profile.about.body;
  }

  const pillarsContainer = document.getElementById("about-pillars");
  if (pillarsContainer && Array.isArray(profile.about?.pillars)) {
    pillarsContainer.replaceChildren(
      ...profile.about.pillars.map((pillar) =>
        el("article", { className: "pillar-card" }, [
          el("p", { className: "pillar-card__label", text: pillar.label }),
          el("h3", { className: "pillar-card__title", text: pillar.title }),
          el("p", { text: pillar.text }),
        ])
      )
    );
  }
}

/**
 * Render research themes from data/research.json.
 */
export function renderResearchThemes(data) {
  const container = document.getElementById("research-themes-grid");
  if (!container) return;

  const themes = Array.isArray(data?.themes) ? data.themes : [];
  if (themes.length === 0) {
    container.replaceChildren(
      createEmptyState(
        "Research Directions",
        "Research themes will be updated shortly.",
        "Core inquiry areas are maintained in data/research.json."
      )
    );
    return;
  }

  container.replaceChildren(
    ...themes.map((theme) =>
      el("article", { className: "theme-card" }, [
        el("span", { className: "theme-card__index", text: `Theme ${theme.index ?? ""}`.trim() }),
        el("h3", { className: "theme-card__title", text: theme.title }),
        el("p", { className: "theme-card__summary", text: theme.summary }),
        Array.isArray(theme.methods) && theme.methods.length > 0
          ? el(
              "ul",
              { className: "theme-card__methods" },
              theme.methods.map((method) => el("li", { className: "tag tag--blue", text: method }))
            )
          : null,
      ])
    )
  );
}

/**
 * Render publications / working papers from data/publications.json.
 */
export function renderPublications(data) {
  const container = document.getElementById("publications-container");
  if (!container) return;

  const items = Array.isArray(data?.items)
    ? data.items.filter((item) => item.published !== false)
    : [];

  if (items.length === 0) {
    container.replaceChildren(
      createEmptyState(
        "No Published Outputs Yet",
        "No verified working papers or publications are listed.",
        "The research themes above outline active areas of inquiry. Completed papers, preprints, policy briefs, and conference presentations will be added here only once verified with citations and primary links (DOI, PDF, or repository)."
      )
    );
    return;
  }

  const list = el(
    "ul",
    { className: "record-list" },
    items.map((pub) => {
      const metaParts = [pub.type, pub.venue, pub.year].filter(Boolean).join(" · ");
      const cardChildren = [
        el("h4", { className: "record-card__title", text: pub.title }),
        metaParts ? el("p", { className: "record-card__meta", text: metaParts }) : null,
        pub.summary ? el("p", { text: pub.summary }) : null,
      ];
      if (isSafeUrl(pub.url)) {
        cardChildren.push(
          el("div", { className: "project-links" }, [
            createExternalLink(pub.url, pub.linkLabel || "Read paper"),
          ])
        );
      }
      return el("li", { className: "record-card" }, cardChildren);
    })
  );
  container.replaceChildren(list);
}

/**
 * Render Projects & Research Portfolio using the 17-field JSON schema.
 * Strictly renders only entries with publication_visibility === "public".
 */
export function renderProjects(data) {
  const featuredContainer = document.getElementById("projects-featured");
  const grid = document.getElementById("projects-grid");
  const filterGroup = document.getElementById("projects-filter-group");
  const countEl = document.getElementById("projects-count");
  const dialog = document.getElementById("project-dialog");
  const dialogContent = document.getElementById("project-dialog-content");
  if (!grid || !filterGroup || !countEl) return;

  const allRawItems = Array.isArray(data?.items) ? data.items : [];
  const allItems = allRawItems.filter((item) => item.publication_visibility === "public");
  const unpublishedCount = allRawItems.length - allItems.length;

  const configuredCategories = Array.isArray(data?._meta?.categories)
    ? data._meta.categories
    : [];
  const discoveredCategories = allItems.map((item) => item.category).filter(Boolean);
  const categories = ["All", ...new Set([...configuredCategories, ...discoveredCategories])];

  let activeCategory = "All";
  let activeProjectSlug = null;

  function getFilteredItems() {
    if (activeCategory === "All") return allItems;
    return allItems.filter((item) => item.category === activeCategory);
  }

  function openProjectDialog(slug) {
    if (!dialog || !dialogContent) return;
    const index = allItems.findIndex((item) => item.slug === slug);
    if (index === -1) return;

    const project = allItems[index];
    activeProjectSlug = project.slug;
    const prevProject = allItems[(index - 1 + allItems.length) % allItems.length];
    const nextProject = allItems[(index + 1) % allItems.length];

    dialogContent.replaceChildren(
      buildProjectDialogContent(project, {
        onClose: () => closeProjectDialog(),
        onPrev: allItems.length > 1 ? () => openProjectDialog(prevProject.slug) : null,
        onNext: allItems.length > 1 ? () => openProjectDialog(nextProject.slug) : null,
        prevTitle: prevProject?.title,
        nextTitle: nextProject?.title,
      })
    );

    if (!dialog.open) {
      dialog.showModal();
    }
    const scroller = dialogContent.querySelector(".project-dialog__scroll");
    if (scroller) scroller.scrollTop = 0;

    const url = new URL(window.location.href);
    url.searchParams.set("project", project.slug);
    window.history.replaceState(null, "", url);
  }

  function closeProjectDialog() {
    if (dialog?.open) {
      dialog.close();
    }
  }

  if (dialog) {
    dialog.addEventListener("close", () => {
      activeProjectSlug = null;
      const url = new URL(window.location.href);
      if (url.searchParams.has("project")) {
        url.searchParams.delete("project");
        window.history.replaceState(null, "", url);
      }
    });

    // Backdrop click fallback for browsers without closedby="any"
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        closeProjectDialog();
      }
    });
  }

  function updateView() {
    const filtered = getFilteredItems();

    for (const button of filterGroup.querySelectorAll("button")) {
      const isSelected = button.dataset.category === activeCategory;
      button.setAttribute("aria-pressed", String(isSelected));
    }

    const noun = filtered.length === 1 ? "project" : "projects";
    const unpublishedNote =
      activeCategory === "All" && unpublishedCount > 0
        ? ` (${unpublishedCount} unpublished pending verification)`
        : "";
    countEl.textContent =
      activeCategory === "All"
        ? `Showing ${filtered.length} public ${noun}${unpublishedNote}`
        : `Showing ${filtered.length} ${noun} in ${activeCategory}`;

    if (filtered.length === 0) {
      if (featuredContainer) {
        featuredContainer.hidden = true;
        featuredContainer.replaceChildren();
      }
      grid.replaceChildren(
        createEmptyState(
          "No Public Entries",
          "No verified or public projects match this category yet.",
          "Draft entries remain unpublished until scope, methodology, and evidence links are confirmed."
        )
      );
      return;
    }

    const featuredProject = filtered.find((item) => item.featured === true);
    const gridProjects = featuredProject
      ? filtered.filter((item) => item.slug !== featuredProject.slug)
      : filtered;

    if (featuredContainer) {
      if (featuredProject) {
        featuredContainer.hidden = false;
        featuredContainer.replaceChildren(
          createFeaturedProjectCard(featuredProject, () => openProjectDialog(featuredProject.slug))
        );
      } else {
        featuredContainer.hidden = true;
        featuredContainer.replaceChildren();
      }
    }

    grid.replaceChildren(
      ...gridProjects.map((project) =>
        createProjectCard(project, () => openProjectDialog(project.slug))
      )
    );
  }

  filterGroup.replaceChildren(
    ...categories.map((category) => {
      const btn = el("button", {
        className: "filter-btn",
        text: category,
        attrs: {
          type: "button",
          "aria-pressed": String(category === activeCategory),
          "data-category": category,
        },
      });
      btn.addEventListener("click", () => {
        activeCategory = category;
        updateView();
      });
      return btn;
    })
  );

  updateView();

  // Deep-link support strictly limited to public slugs
  const initialSlug = new URLSearchParams(window.location.search).get("project");
  if (initialSlug && allItems.some((item) => item.slug === initialSlug) && !activeProjectSlug) {
    openProjectDialog(initialSlug);
  }
}

function getStatusVariant(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "completed") return "completed";
  if (normalized === "ongoing") return "ongoing";
  if (normalized === "exploratory") return "exploratory";
  return "draft";
}

function createProjectBadges(project) {
  const statusText = project.status || "Draft / Verification required";
  return el("div", { className: "badge-row" }, [
    statusBadge(statusText, getStatusVariant(statusText)),
  ]);
}

function createProjectMedia(project, compact = false) {
  if (!compact && project.embed_url && /^https:\/\//i.test(project.embed_url)) {
    const iframe = el("iframe", {
      className: "project-visual__iframe",
      attrs: {
        src: project.embed_url,
        title: `${project.title} — live interactive preview`,
        loading: "lazy",
        referrerpolicy: "no-referrer-when-downgrade",
      },
    });
    return el("figure", { className: "project-visual project-visual--embed" }, [
      el("div", { className: "project-visual__topbar" }, [
        el("span", { className: "project-visual__live" }, [
          el("span", { className: "cs-embed-bar__dot", attrs: { "aria-hidden": "true" } }),
          el("span", { className: "project-visual__kicker", text: "Live Preview" }),
        ]),
        createExternalLink(project.embed_url, "Open ↗", "project-visual__open"),
      ]),
      iframe,
      el("figcaption", {
        className: "project-visual__caption",
        text: "Interactive Netlify deployment. Open the case study or a new tab for full-width maps and charts.",
      }),
    ]);
  }

  const media = project.media;
  if (media && isSafeUrl(media.src)) {
    const img = el("img", {
      className: "project-visual__img",
      attrs: {
        src: media.src,
        alt: media.alt || `${project.title} preview`,
        loading: "lazy",
      },
    });
    const caption = media.caption
      ? el("figcaption", { className: "project-visual__caption", text: media.caption })
      : null;
    return el("figure", { className: compact ? "project-visual project-visual--compact" : "project-visual" }, [
      img,
      caption,
    ]);
  }

  // Genuine assets unavailable: render clearly labeled conceptual method schematic (no invented data)
  const schematicSvg = createMethodSchematic(project.schematic || "spatial-interpolation");
  const labelMap = {
    "heat-observatory": "WBGT & Surface Scenario Concept · Host Venue Framework",
    "spatial-interpolation": "Interpolation Concept · IDW / Kriging / TPS",
    "transit-network": "Multimodal Corridor Concept · Network Structure",
    "disclosure-matrix": "Disclosure Indicator Matrix · Structure Only",
    "climate-series": "Threshold Screening Concept · Series Structure",
  };
  const label = labelMap[project.schematic] || "Methodological Schematic";

  return el("figure", { className: compact ? "project-visual project-visual--compact" : "project-visual" }, [
    el("div", { className: "project-visual__plate" }, [
      el("div", { className: "project-visual__topbar" }, [
        el("span", { className: "project-visual__kicker", text: "Conceptual Schematic" }),
        el("span", { className: "project-visual__notice", text: "Data Pending" }),
      ]),
      schematicSvg,
    ]),
    el("figcaption", {
      className: "project-visual__caption",
      text: `${label} (illustrative only; no empirical results shown).`,
    }),
  ]);
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  return node;
}

function createMethodSchematic(type) {
  const svg = svgEl("svg", {
    viewBox: "0 0 360 190",
    fill: "none",
    "aria-hidden": "true",
  });

  // Shared subtle drafting grid
  for (const y of [38, 76, 114, 152]) {
    svg.append(svgEl("line", { x1: 0, y1: y, x2: 360, y2: y, stroke: "#e4ded3", "stroke-width": 0.75 }));
  }
  for (const x of [60, 120, 180, 240, 300]) {
    svg.append(svgEl("line", { x1: x, y1: 0, x2: x, y2: 190, stroke: "#e4ded3", "stroke-width": 0.75 }));
  }

  if (type === "heat-observatory") {
    // Conceptual multi-zone thermal envelope + dual surface comparison schematic (no numeric values)
    svg.append(svgEl("rect", { x: 24, y: 28, width: 312, height: 18, rx: 2, fill: "#f7eae3", "fill-opacity": 0.72 }));
    svg.append(svgEl("rect", { x: 24, y: 146, width: 312, height: 18, rx: 2, fill: "#e3efee", "fill-opacity": 0.72 }));
    svg.append(svgEl("circle", { cx: 118, cy: 96, r: 44, stroke: "#c2592b", "stroke-opacity": 0.25, "stroke-width": 1, "stroke-dasharray": "3 3" }));
    svg.append(svgEl("circle", { cx: 118, cy: 96, r: 28, stroke: "#c2592b", "stroke-opacity": 0.48, "stroke-width": 1.25 }));
    svg.append(svgEl("circle", { cx: 118, cy: 96, r: 12, fill: "#c2592b", "fill-opacity": 0.22, stroke: "#c2592b", "stroke-width": 1.25 }));
    svg.append(svgEl("circle", { cx: 118, cy: 96, r: 4, fill: "#c2592b" }));
    svg.append(svgEl("circle", { cx: 242, cy: 96, r: 36, stroke: "#1f6e6c", "stroke-opacity": 0.28, "stroke-width": 1, "stroke-dasharray": "3 3" }));
    svg.append(svgEl("circle", { cx: 242, cy: 96, r: 20, stroke: "#1f6e6c", "stroke-opacity": 0.55, "stroke-width": 1.25 }));
    svg.append(svgEl("circle", { cx: 242, cy: 96, r: 4, fill: "#1f6e6c" }));
    svg.append(svgEl("line", { x1: 118, y1: 96, x2: 242, y2: 96, stroke: "#14213d", "stroke-opacity": 0.28, "stroke-width": 1, "stroke-dasharray": "2 3" }));
    svg.append(svgEl("circle", { cx: 180, cy: 62, r: 3.5, fill: "#2c5e8a" }));
    svg.append(svgEl("circle", { cx: 180, cy: 130, r: 3.5, fill: "#14213d" }));
    svg.append(svgEl("line", { x1: 118, y1: 96, x2: 180, y2: 62, stroke: "#2c5e8a", "stroke-opacity": 0.35, "stroke-width": 1 }));
    svg.append(svgEl("line", { x1: 242, y1: 96, x2: 180, y2: 62, stroke: "#2c5e8a", "stroke-opacity": 0.35, "stroke-width": 1 }));
    svg.append(svgEl("line", { x1: 118, y1: 96, x2: 180, y2: 130, stroke: "#14213d", "stroke-opacity": 0.25, "stroke-width": 1 }));
    svg.append(svgEl("line", { x1: 242, y1: 96, x2: 180, y2: 130, stroke: "#14213d", "stroke-opacity": 0.25, "stroke-width": 1 }));
  } else if (type === "transit-network") {
    const paths = [
      ["M34 140 Q120 120 180 95 T326 52", "#2c5e8a", 2],
      ["M58 46 Q140 82 180 95 T302 146", "#1f6e6c", 2],
      ["M116 158 L180 95 L254 44", "#14213d", 1.25],
    ];
    for (const [d, stroke, sw] of paths) {
      svg.append(svgEl("path", { d, stroke, "stroke-width": sw, "stroke-opacity": 0.65 }));
    }
    const nodes = [
      [34, 140, 4, "#2c5e8a"],
      [112, 118, 4.5, "#14213d"],
      [180, 95, 7, "#c2592b"],
      [256, 70, 4.5, "#2c5e8a"],
      [326, 52, 4, "#2c5e8a"],
      [58, 46, 4, "#1f6e6c"],
      [130, 76, 4, "#1f6e6c"],
      [246, 124, 4.5, "#1f6e6c"],
      [302, 146, 4, "#1f6e6c"],
      [116, 158, 3.5, "#14213d"],
      [254, 44, 3.5, "#14213d"],
    ];
    for (const [cx, cy, r, fill] of nodes) {
      svg.append(svgEl("circle", { cx, cy, r, fill }));
    }
    svg.append(svgEl("circle", { cx: 180, cy: 95, r: 14, stroke: "#c2592b", "stroke-opacity": 0.35, "stroke-width": 1.25, "stroke-dasharray": "3 3" }));
  } else if (type === "disclosure-matrix") {
    const startX = 64;
    const startY = 34;
    const cols = 6;
    const rows = 4;
    const fills = [
      ["#2c5e8a", "#e3efee", "#1f6e6c", "#e5edf4", "#f7eae3", "#e3efee"],
      ["#e5edf4", "#1f6e6c", "#e3efee", "#2c5e8a", "#e5edf4", "#c2592b"],
      ["#1f6e6c", "#e5edf4", "#2c5e8a", "#e3efee", "#e5edf4", "#1f6e6c"],
      ["#f7eae3", "#2c5e8a", "#e5edf4", "#1f6e6c", "#2c5e8a", "#e3efee"],
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        svg.append(
          svgEl("rect", {
            x: startX + c * 40,
            y: startY + r * 32,
            width: 32,
            height: 24,
            rx: 3,
            fill: fills[r][c],
            "fill-opacity": fills[r][c].startsWith("#e") || fills[r][c] === "#f7eae3" ? 0.95 : 0.72,
            stroke: "#c7bfb0",
            "stroke-width": 0.75,
          })
        );
      }
    }
    for (let r = 0; r < rows; r++) {
      svg.append(svgEl("line", { x1: 30, y1: startY + r * 32 + 12, x2: 52, y2: startY + r * 32 + 12, stroke: "#14213d", "stroke-width": 2, "stroke-opacity": 0.35 }));
    }
  } else if (type === "climate-series") {
    // Threshold band lines (no numeric axis ticks)
    svg.append(svgEl("rect", { x: 24, y: 42, width: 312, height: 24, fill: "#f7eae3", "fill-opacity": 0.7 }));
    svg.append(svgEl("rect", { x: 24, y: 124, width: 312, height: 24, fill: "#e5edf4", "fill-opacity": 0.7 }));
    svg.append(svgEl("line", { x1: 24, y1: 66, x2: 336, y2: 66, stroke: "#c2592b", "stroke-width": 1, "stroke-dasharray": "4 4" }));
    svg.append(svgEl("line", { x1: 24, y1: 95, x2: 336, y2: 95, stroke: "#14213d", "stroke-opacity": 0.3, "stroke-width": 1 }));
    svg.append(svgEl("line", { x1: 24, y1: 124, x2: 336, y2: 124, stroke: "#2c5e8a", "stroke-width": 1, "stroke-dasharray": "4 4" }));
    svg.append(
      svgEl("path", {
        d: "M24 108 C56 76 76 134 108 102 C136 74 152 40 176 58 C202 78 214 138 242 132 C270 126 286 58 310 64 C324 68 330 82 336 88",
        stroke: "#1f6e6c",
        "stroke-width": 2,
      })
    );
    svg.append(svgEl("circle", { cx: 164, cy: 50, r: 4.5, fill: "#c2592b" }));
    svg.append(svgEl("circle", { cx: 236, cy: 133, r: 4.5, fill: "#2c5e8a" }));
  } else {
    // Spatial interpolation schematic (concentric weighting rings + sample nodes)
    svg.append(svgEl("ellipse", { cx: 148, cy: 96, rx: 108, ry: 60, stroke: "#2c5e8a", "stroke-opacity": 0.18, "stroke-width": 1 }));
    svg.append(svgEl("ellipse", { cx: 148, cy: 96, rx: 76, ry: 42, stroke: "#2c5e8a", "stroke-opacity": 0.28, "stroke-width": 1, "stroke-dasharray": "3 3" }));
    svg.append(svgEl("ellipse", { cx: 148, cy: 96, rx: 44, ry: 24, stroke: "#1f6e6c", "stroke-opacity": 0.42, "stroke-width": 1.25 }));
    svg.append(svgEl("ellipse", { cx: 248, cy: 76, rx: 64, ry: 36, stroke: "#1f6e6c", "stroke-opacity": 0.22, "stroke-width": 1 }));
    svg.append(svgEl("ellipse", { cx: 248, cy: 76, rx: 32, ry: 18, stroke: "#c2592b", "stroke-opacity": 0.3, "stroke-width": 1, "stroke-dasharray": "2 2" }));
    const links = [
      [148, 96, 86, 62],
      [148, 96, 98, 138],
      [148, 96, 204, 128],
      [148, 96, 248, 76],
      [248, 76, 304, 112],
      [248, 76, 272, 34],
    ];
    for (const [x1, y1, x2, y2] of links) {
      svg.append(svgEl("line", { x1, y1, x2, y2, stroke: "#14213d", "stroke-opacity": 0.28, "stroke-width": 1 }));
    }
    const pts = [
      [148, 96, 5.5, "#1f6e6c"],
      [248, 76, 5.5, "#c2592b"],
      [86, 62, 3.8, "#14213d"],
      [98, 138, 3.8, "#2c5e8a"],
      [204, 128, 3.8, "#2c5e8a"],
      [304, 112, 3.5, "#14213d"],
      [272, 34, 3.5, "#1f6e6c"],
    ];
    for (const [cx, cy, r, fill] of pts) {
      svg.append(svgEl("circle", { cx, cy, r, fill }));
    }
  }

  return svg;
}

function createFeaturedProjectCard(project, onOpen) {
  const metaRow = el("div", { className: "project-card__meta" }, [
    el("span", { className: "project-card__category", text: `Featured · ${project.category}` }),
    createProjectBadges(project),
  ]);

  const objectives = Array.isArray(project.objectives) ? project.objectives : [];
  const details = el("dl", { className: "project-card__details" }, [
    el("div", { className: "project-card__field" }, [
      el("dt", { text: "Research Question" }),
      el("dd", { text: project.research_question || project.summary || "Pending confirmation." }),
    ]),
    objectives.length > 0
      ? el("div", { className: "project-card__field" }, [
          el("dt", { text: "Objectives" }),
          el("dd", {}, [
            el(
              "ul",
              { className: "project-objectives-list" },
              objectives.map((obj) => el("li", { text: obj }))
            ),
          ]),
        ])
      : null,
    el("div", { className: "project-card__field" }, [
      el("dt", { text: "Methodology" }),
      el("dd", { text: project.methodology || "Pending confirmation." }),
    ]),
  ]);

  const validLinks = getValidLinks(project);
  const hasCaseStudy = project.case_study_url && isSafeUrl(project.case_study_url);
  const briefBtn = el("button", {
    className: hasCaseStudy ? "btn btn--secondary btn--sm" : "btn btn--primary btn--sm",
    text: hasCaseStudy ? "Quick Brief" : "Inspect Project Brief →",
    attrs: {
      type: "button",
      "aria-label": `Inspect project brief for ${project.title}`,
    },
  });
  briefBtn.addEventListener("click", onOpen);

  const actionsRow = el("div", { className: "project-card__actions" }, [
    el("div", { className: "badge-row" }, [
      hasCaseStudy
        ? createExternalLink(project.case_study_url, "Read Case Study →", "btn btn--primary btn--sm")
        : null,
      briefBtn,
    ]),
    validLinks.length > 0
      ? el(
          "div",
          { className: "project-links" },
          validLinks.map((link) => createExternalLink(link.url, link.label || "View resource"))
        )
      : el("span", { className: "project-links__pending", text: "Evidence & repository links pending" }),
  ]);

  const technologies = Array.isArray(project.technologies) ? project.technologies : [];
  const footer = el("div", { className: "project-card__footer" }, [
    el("div", {}, [
      el("p", { className: "project-links__label", text: "Technologies & Methods" }),
      technologies.length > 0
        ? createTagList(technologies, "teal")
        : el("p", { className: "project-links__pending", text: "Pending confirmation." }),
    ]),
    actionsRow,
  ]);

  const bodyCol = el("div", { className: "featured-project-card__body" }, [
    metaRow,
    el("h3", { className: "featured-project-card__title", text: project.title }),
    project.affiliation
      ? el("p", { className: "project-card__affiliation", text: project.affiliation })
      : null,
    details,
    footer,
  ]);

  return el("article", { className: "featured-project-card" }, [
    createProjectMedia(project, false),
    bodyCol,
  ]);
}

function createProjectCard(project, onOpen) {
  const meta = el("div", { className: "project-card__meta" }, [
    el("span", { className: "project-card__category", text: project.category || "Project" }),
    createProjectBadges(project),
  ]);

  const title = el("h3", { className: "project-card__title", text: project.title });

  const details = el("dl", { className: "project-card__details" }, [
    project.affiliation
      ? el("div", { className: "project-card__field" }, [
          el("dt", { text: "Affiliation" }),
          el("dd", { text: project.affiliation }),
        ])
      : null,
    el("div", { className: "project-card__field" }, [
      el("dt", { text: "Summary" }),
      el("dd", { text: project.summary || "Pending verification." }),
    ]),
    el("div", { className: "project-card__field" }, [
      el("dt", { text: "Methodology" }),
      el("dd", { text: project.methodology || "Pending verification." }),
    ]),
    el("div", { className: "project-card__field" }, [
      el("dt", { text: "Findings & Deliverables" }),
      el("dd", {
        text: project.findings || "Withheld pending verification of primary artefacts and links.",
      }),
    ]),
  ]);

  const validLinks = getValidLinks(project);
  const technologies = Array.isArray(project.technologies) ? project.technologies : [];

  const toolsBlock = el("div", {}, [
    el("p", { className: "project-links__label", text: "Technologies" }),
    technologies.length > 0
      ? createTagList(technologies, "teal")
      : el("p", { className: "project-links__pending", text: "Pending confirmation." }),
  ]);

  const openBtn = el("button", {
    className: "btn btn--secondary btn--sm",
    text: "View Project Brief →",
    attrs: {
      type: "button",
      "aria-label": `View project brief for ${project.title}`,
    },
  });
  openBtn.addEventListener("click", onOpen);

  const actionsRow = el("div", { className: "project-card__actions" }, [
    openBtn,
    validLinks.length > 0
      ? el(
          "div",
          { className: "project-links" },
          validLinks.map((link) => createExternalLink(link.url, link.label || "View resource"))
        )
      : el("span", { className: "project-links__pending", text: "Links pending" }),
  ]);

  const footer = el("div", { className: "project-card__footer" }, [toolsBlock, actionsRow]);

  return el("article", { className: "project-card" }, [meta, title, details, footer]);
}

function getValidLinks(project) {
  return Array.isArray(project.links)
    ? project.links.filter((link) => link && isSafeUrl(link.url))
    : [];
}

function buildProjectDialogContent(project, handlers) {
  const validLinks = getValidLinks(project);
  const objectives = Array.isArray(project.objectives) ? project.objectives : [];
  const datasets = Array.isArray(project.datasets) ? project.datasets : [];
  const technologies = Array.isArray(project.technologies) ? project.technologies : [];
  const deliverables = Array.isArray(project.deliverables) ? project.deliverables : [];
  const missingEvidence = Array.isArray(project.missing_evidence) ? project.missing_evidence : [];

  const closeBtn = el("button", {
    className: "dialog-close",
    text: "Close ×",
    attrs: {
      type: "button",
      "aria-label": "Close project brief",
    },
  });
  closeBtn.addEventListener("click", handlers.onClose);

  const header = el("header", { className: "project-dialog__header" }, [
    el("div", { className: "project-dialog__header-meta" }, [
      el("span", { className: "project-card__category", text: project.category || "Project Brief" }),
      createProjectBadges(project),
    ]),
    closeBtn,
  ]);

  const subtitleParts = [
    project.period ? `Period: ${project.period}` : "Period: Pending confirmation",
    project.affiliation || "Affiliation: Pending confirmation",
  ];

  const titleBlock = el("div", { className: "project-dialog__title-block" }, [
    el("h1", {
      className: "project-dialog__title",
      text: project.title,
      attrs: { id: "project-dialog-title" },
    }),
    el("p", {
      className: "project-dialog__subtitle",
      text: subtitleParts.join(" · "),
    }),
  ]);

  const mainCol = el("div", { className: "project-dialog__main" }, [
    createProjectMedia(project, true),
    el("section", { className: "brief-section" }, [
      el("h2", { className: "brief-section__title", text: "1. Summary & Research Question" }),
      project.summary ? el("p", { text: project.summary }) : null,
      project.research_question
        ? el("p", { className: "brief-question", text: `Research question: ${project.research_question}` })
        : null,
    ]),
    el("section", { className: "brief-section" }, [
      el("h2", { className: "brief-section__title", text: "2. Research Objectives" }),
      objectives.length > 0
        ? el(
            "ul",
            { className: "brief-list" },
            objectives.map((obj) => el("li", { text: obj }))
          )
        : el("p", { className: "project-links__pending", text: "Objectives pending verification." }),
    ]),
    el("section", { className: "brief-section" }, [
      el("h2", { className: "brief-section__title", text: "3. Methodology & Datasets" }),
      el("p", { text: project.methodology || "Methodology pending verification." }),
      datasets.length > 0
        ? el(
            "ul",
            { className: "brief-list brief-list--spaced" },
            datasets.map((ds) => el("li", { text: ds }))
          )
        : el("p", { className: "project-links__pending", text: "Datasets pending verification." }),
    ]),
    el("section", { className: "brief-section" }, [
      el("h2", { className: "brief-section__title", text: "4. Findings & Deliverables" }),
      project.findings
        ? el("p", { text: project.findings })
        : el("div", { className: "brief-callout" }, [
            el("p", {
              text: "No verified empirical findings or metrics are published yet. Values will be added only after primary outputs are reviewed.",
            }),
          ]),
      deliverables.length > 0
        ? el(
            "ul",
            { className: "brief-list brief-list--spaced" },
            deliverables.map((d) => el("li", { text: d }))
          )
        : el("p", {
            className: "project-links__pending brief-spaced",
            text: "Verified deliverables not yet linked.",
          }),
    ]),
    missingEvidence.length > 0
      ? el("section", { className: "brief-section brief-section--missing" }, [
          el("h2", { className: "brief-section__title", text: "5. Missing Evidence & Verification Items" }),
          el("p", {
            className: "brief-section__hint",
            text: "Tracked openly so unverified assumptions are never published as confirmed facts:",
          }),
          el(
            "ul",
            { className: "brief-list brief-list--missing" },
            missingEvidence.map((item) => el("li", { text: item }))
          ),
        ])
      : null,
  ]);

  const sideCol = el("aside", { className: "project-dialog__side", attrs: { "aria-label": "Project metadata" } }, [
    el("div", { className: "side-block" }, [
      el("h2", { className: "side-block__title", text: "Status" }),
      createProjectBadges(project),
      el("p", {
        className: "side-block__note",
        text: project.verification_notes || "Draft schema record maintained in data/projects.json.",
      }),
    ]),
    el("div", { className: "side-block" }, [
      el("h2", { className: "side-block__title", text: "Category" }),
      el("span", { className: "tag tag--blue", text: project.category }),
    ]),
    el("div", { className: "side-block" }, [
      el("h2", { className: "side-block__title", text: "Technologies" }),
      technologies.length > 0
        ? createTagList(technologies, "teal")
        : el("p", { className: "project-links__pending", text: "Pending confirmation." }),
    ]),
    el("div", { className: "side-block" }, [
      el("h2", { className: "side-block__title", text: "Evidence & Links" }),
      validLinks.length > 0
        ? el(
            "ul",
            { className: "side-links" },
            validLinks.map((link) => el("li", {}, [createExternalLink(link.url, link.label || "View resource")]))
          )
        : el("p", {
            className: "project-links__pending",
            text: "No verified GitHub, report, or dashboard links attached yet.",
          }),
    ]),
  ]);

  const footerControls = el("footer", { className: "project-dialog__footer" });
  const navWrap = el("div", { className: "dialog-nav" });
  if (handlers.onPrev) {
    const prevBtn = el("button", {
      className: "btn btn--secondary btn--sm",
      text: "← Previous",
      attrs: {
        type: "button",
        "aria-label": `Previous project: ${handlers.prevTitle || "Previous"}`,
      },
    });
    prevBtn.addEventListener("click", handlers.onPrev);
    navWrap.append(prevBtn);
  }
  if (handlers.onNext) {
    const nextBtn = el("button", {
      className: "btn btn--secondary btn--sm",
      text: "Next →",
      attrs: {
        type: "button",
        "aria-label": `Next project: ${handlers.nextTitle || "Next"}`,
      },
    });
    nextBtn.addEventListener("click", handlers.onNext);
    navWrap.append(nextBtn);
  }
  const hasCaseStudy = project.case_study_url && isSafeUrl(project.case_study_url);
  if (hasCaseStudy) {
    navWrap.append(
      createExternalLink(project.case_study_url, "Full Case Study →", "btn btn--secondary btn--sm")
    );
  }
  const doneBtn = el("button", {
    className: "btn btn--primary btn--sm",
    text: "Done",
    attrs: { type: "button" },
  });
  doneBtn.addEventListener("click", handlers.onClose);
  footerControls.append(navWrap, doneBtn);

  return el("div", { className: "project-dialog__shell" }, [
    header,
    el("div", { className: "project-dialog__scroll" }, [
      titleBlock,
      el("div", { className: "project-dialog__grid" }, [mainCol, sideCol]),
    ]),
    footerControls,
  ]);
}

/**
 * Render experience ledger from data/experience.json.
 */
export function renderExperience(data) {
  const container = document.getElementById("experience-container");
  if (!container) return;

  const items = Array.isArray(data?.items)
    ? data.items.filter((item) => item.published !== false)
    : [];

  if (items.length === 0) {
    container.replaceChildren(
      createEmptyState(
        "Experience Ledger",
        "No cleared experience entries published yet.",
        "Internships, assistantships, and fieldwork entries will appear here once role details and disclosure clearances are confirmed."
      )
    );
    return;
  }

  const list = el(
    "ol",
    { className: "ledger" },
    items.map((item) => {
      const validLinks = Array.isArray(item.links)
        ? item.links.filter((link) => link && isSafeUrl(link.url))
        : [];
      const isPending = item.verificationStatus && item.verificationStatus !== "verified";

      return el("li", { className: "ledger__item" }, [
        el("div", { className: "ledger__aside" }, [
          el("span", { className: "ledger__date", text: item.period || "Dates pending" }),
          el("span", { className: "ledger__type", text: item.type || "Experience" }),
        ]),
        el("div", { className: "ledger__body" }, [
          el("h3", { text: item.role }),
          el("p", { className: "ledger__org", text: item.organisation }),
          item.summary ? el("p", { text: item.summary }) : null,
          Array.isArray(item.highlights) && item.highlights.length > 0
            ? el(
                "ul",
                {},
                item.highlights.map((point) => el("li", { text: point }))
              )
            : null,
          el("div", { className: "ledger__meta-row" }, [
            item.location ? el("span", { className: "tag", text: item.location }) : null,
            isPending ? statusBadge("Details pending confirmation", "draft") : null,
            ...validLinks.map((link) => createExternalLink(link.url, link.label)),
          ]),
        ]),
      ]);
    })
  );

  container.replaceChildren(list);
}

/**
 * Render education and categorised skills from data/education.json.
 */
export function renderEducationAndSkills(data) {
  const eduContainer = document.getElementById("education-container");
  const skillsContainer = document.getElementById("skills-grid");

  if (eduContainer) {
    const education = Array.isArray(data?.education) ? data.education : [];
    const list = el(
      "ol",
      { className: "ledger" },
      education.map((entry) => {
        const showCgpa = entry.cgpaPublished === true && entry.cgpa != null;
        return el("li", { className: "ledger__item" }, [
          el("div", { className: "ledger__aside" }, [
            el("span", { className: "ledger__date", text: entry.period || "" }),
            el("span", { className: "ledger__type", text: entry.status || "Programme" }),
          ]),
          el("div", { className: "ledger__body" }, [
            el("h3", { text: entry.degree }),
            el("p", { className: "ledger__org", text: entry.institution }),
            showCgpa ? el("p", { text: `CGPA: ${entry.cgpa}` }) : null,
            Array.isArray(entry.coursework) && entry.coursework.length > 0
              ? el("div", { className: "coursework-block" }, [
                  el("p", {
                    className: "coursework-block__label",
                    text: "Selected Coursework",
                  }),
                  createTagList(entry.coursework, "blue"),
                ])
              : null,
          ]),
        ]);
      })
    );
    eduContainer.replaceChildren(list);
  }

  if (skillsContainer) {
    const categories = Array.isArray(data?.skillCategories) ? data.skillCategories : [];
    skillsContainer.replaceChildren(
      ...categories.map((group) =>
        el("section", { className: "skill-group" }, [
          el("h4", { className: "skill-group__title", text: group.category }),
          el(
            "ul",
            {},
            (group.items || []).map((skill) => el("li", { text: skill }))
          ),
        ])
      )
    );
  }
}

/**
 * Render achievements from data/achievements.json.
 */
export function renderAchievements(data) {
  const container = document.getElementById("achievements-container");
  if (!container) return;

  const items = Array.isArray(data?.items)
    ? data.items.filter((item) => item.published !== false)
    : [];

  if (items.length === 0) {
    const slots = el("div", { className: "categories-strip" }, [
      el("div", { className: "category-slot", text: "01 · Scholarships & Fellowships" }),
      el("div", { className: "category-slot", text: "02 · Awards & Honours" }),
      el("div", { className: "category-slot", text: "03 · Certifications" }),
      el("div", { className: "category-slot", text: "04 · Academic Milestones" }),
    ]);

    const box = createEmptyState(
      "Verification Policy",
      "Achievements ledger ready for verified entries.",
      "Scholarships, awards, certifications, and milestones will be published here with awarding body, date, and credential links once confirmed."
    );
    box.append(slots);
    container.replaceChildren(box);
    return;
  }

  container.replaceChildren(
    el(
      "ol",
      { className: "ledger" },
      items.map((item) =>
        el("li", { className: "ledger__item" }, [
          el("div", { className: "ledger__aside" }, [
            el("span", { className: "ledger__date", text: item.date || "" }),
            el("span", { className: "ledger__type", text: item.category || "Achievement" }),
          ]),
          el("div", { className: "ledger__body" }, [
            el("h3", { text: item.title }),
            item.issuer ? el("p", { className: "ledger__org", text: item.issuer }) : null,
            item.summary ? el("p", { text: item.summary }) : null,
            isSafeUrl(item.url)
              ? el("div", { className: "project-links" }, [
                  createExternalLink(item.url, item.linkLabel || "View credential"),
                ])
              : null,
          ]),
        ])
      )
    )
  );
}

/**
 * Render chronological updates log from data/updates.json.
 */
export function renderUpdates(data) {
  const container = document.getElementById("updates-container");
  if (!container) return;

  const items = Array.isArray(data?.items)
    ? data.items.filter((item) => item.published !== false)
    : [];
  if (items.length === 0) {
    container.replaceChildren(
      createEmptyState(
        "No Public Milestones Yet",
        "Verified academic, research, and professional updates will appear here.",
        "This log is reserved for completed research outputs, awards, fieldwork milestones, and published roles. Internal website maintenance is intentionally excluded."
      )
    );
    return;
  }

  container.replaceChildren(
    el(
      "ol",
      { className: "ledger" },
      items.map((item) =>
        el("li", { className: "ledger__item" }, [
          el("div", { className: "ledger__aside" }, [
            el("span", { className: "ledger__date", text: item.date || "" }),
            el("span", { className: "ledger__type", text: item.category || "Update" }),
          ]),
          el("div", { className: "ledger__body" }, [
            el("h3", { text: item.title }),
            item.summary ? el("p", { text: item.summary }) : null,
            isSafeUrl(item.link)
              ? el("div", { className: "project-links" }, [
                  createExternalLink(item.link, "Read more"),
                ])
              : null,
          ]),
        ])
      )
    )
  );
}

export function renderLoadNotice(message) {
  const banner = document.getElementById("data-load-notice");
  if (!banner) return;
  banner.textContent = message;
  banner.hidden = false;
}

function createEmptyState(kicker, title, description) {
  return el("div", { className: "empty-state" }, [
    el("span", { className: "empty-state__kicker", text: kicker }),
    el("h4", { className: "empty-state__title", text: title }),
    el("p", { text: description }),
  ]);
}
