import {
  renderProfile,
  renderResearchThemes,
  renderPublications,
  renderProjects,
  renderExperience,
  renderEducationAndSkills,
  renderAchievements,
  renderUpdates,
  renderLoadNotice,
} from "./render.js";

const DATA_TIMEOUT_MS = 8000;

const DATA_FILES = {
  profile: "data/profile.json",
  research: "data/research.json",
  publications: "data/publications.json",
  projects: "data/projects.json",
  experience: "data/experience.json",
  education: "data/education.json",
  achievements: "data/achievements.json",
  updates: "data/updates.json",
};

async function fetchJson(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(DATA_TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading ${url}`);
    }
    return await response.json();
  } catch (err) {
    throw new Error(`Failed to load ${url}: ${err.message}`, { cause: err });
  }
}

/**
 * Single-tree responsive navigation controller.
 * Measures whether the inline navigation row fits within .header-inner and
 * toggles .is-wide + the popover attribute accordingly.
 */
function setupResponsiveNav() {
  const header = document.querySelector(".site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = document.getElementById("site-menu");
  const menuButton = header?.querySelector(".menu-button");
  if (!header || !inner || !menu || !menuButton) return;

  const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");
  let lastCollapsedWidth = 0;

  // Lightweight fallback for very old browsers without native Popover API
  if (!supportsPopover) {
    menuButton.addEventListener("click", () => {
      if (header.classList.contains("is-wide")) return;
      const isOpen = menu.classList.toggle(":popover-open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
    });
    menuButton.setAttribute("aria-expanded", "false");
  } else {
    menu.addEventListener("toggle", (event) => {
      menuButton.setAttribute("aria-expanded", String(event.newState === "open"));
    });
  }

  function closeMenuIfOpen() {
    if (header.classList.contains("is-wide")) return;
    if (supportsPopover && menu.matches(":popover-open")) {
      menu.hidePopover();
    } else if (!supportsPopover) {
      menu.classList.remove(":popover-open");
      menuButton.setAttribute("aria-expanded", "false");
    }
  }

  // Close mobile popover after selecting an in-page navigation link
  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (link) {
      closeMenuIfOpen();
    }
  });

  function updateLayout(forceMeasure = false) {
    const currentWidth = header.clientWidth;
    const isCurrentlyWide = header.classList.contains("is-wide");

    // Avoid thrashing while collapsed unless width grew or measurement is forced
    if (!forceMeasure && !isCurrentlyWide && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasOpen = supportsPopover
      ? menu.matches(":popover-open")
      : menu.classList.contains(":popover-open");

    header.classList.add("is-measuring");
    header.classList.add("is-wide");
    menu.removeAttribute("popover");

    const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;

    if (fitsInline) {
      header.classList.add("is-wide");
      menu.classList.remove(":popover-open");
      menuButton.setAttribute("aria-expanded", "false");
      lastCollapsedWidth = 0;
    } else {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      lastCollapsedWidth = currentWidth;
      if (wasOpen && supportsPopover) {
        menu.showPopover();
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  }

  updateLayout(true);

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => updateLayout(false));
    observer.observe(header);
    observer.observe(menu);
  } else {
    window.addEventListener("resize", () => updateLayout(false));
  }

  // Re-measure after webfonts load so width calculation matches rendered metrics
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => updateLayout(true));
  }
}

/**
 * Single-active-link scrollspy.
 * Tracks which section currently sits near the upper reading band and clears
 * active highlights while at the top hero so only one nav item is underlined.
 */
function setupScrollSpy() {
  const navLinks = [...document.querySelectorAll(".site-menu a[href^='#']")];
  if (navLinks.length === 0) return;

  const pairs = navLinks
    .map((link) => ({
      link,
      section: document.querySelector(link.getAttribute("href")),
    }))
    .filter((pair) => pair.section);

  let ticking = false;

  function setActive(activeHref) {
    for (const { link } of pairs) {
      const isActive = activeHref !== null && link.getAttribute("href") === activeHref;
      link.classList.toggle("target-current", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }

  function updateActiveSection() {
    ticking = false;
    const headerHeight = document.querySelector(".site-header")?.offsetHeight ?? 72;
    const scrollMarker = headerHeight + Math.min(180, window.innerHeight * 0.22);

    const firstSectionTop = pairs[0]?.section.getBoundingClientRect().top ?? 0;
    if (firstSectionTop > scrollMarker) {
      setActive(null);
      return;
    }

    // Pick the last section whose top edge has crossed the reading marker
    let current = pairs[0].link.getAttribute("href");
    for (const { link, section } of pairs) {
      if (section.getBoundingClientRect().top <= scrollMarker) {
        current = link.getAttribute("href");
      }
    }
    setActive(current);
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateActiveSection);
    }
  }

  updateActiveSection();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
}

async function loadPortfolioData() {
  if (window.location.protocol === "file:") {
    renderLoadNotice(
      "Local file preview detected: serve this folder over HTTP (for example with `npx serve` or `python -m http.server`) so JSON data files load cleanly."
    );
    return;
  }

  const entries = Object.entries(DATA_FILES);
  const results = await Promise.allSettled(entries.map(([, path]) => fetchJson(path)));

  const loaded = {};
  const failed = [];

  entries.forEach(([key, path], idx) => {
    const result = results[idx];
    if (result.status === "fulfilled") {
      loaded[key] = result.value;
    } else {
      failed.push(path);
      console.error(result.reason);
    }
  });

  if (loaded.profile) renderProfile(loaded.profile);
  if (loaded.research) renderResearchThemes(loaded.research);
  if (loaded.publications) renderPublications(loaded.publications);
  if (loaded.projects) renderProjects(loaded.projects);
  if (loaded.experience) renderExperience(loaded.experience);
  if (loaded.education) renderEducationAndSkills(loaded.education);
  if (loaded.achievements) renderAchievements(loaded.achievements);
  if (loaded.updates) renderUpdates(loaded.updates);

  if (failed.length > 0) {
    renderLoadNotice(
      `Some portfolio data files could not be loaded (${failed.join(", ")}). Please refresh or check your local HTTP server.`
    );
  }
}

function updateCopyrightYear() {
  const yearEl = document.getElementById("footer-year");
  if (yearEl) {
    const currentYear = new Date().getFullYear();
    yearEl.textContent = String(Math.max(currentYear, 2026));
  }
}

function init() {
  setupResponsiveNav();
  setupScrollSpy();
  updateCopyrightYear();
  loadPortfolioData();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
