/* Theme toggle, section-aware navbar and the mobile menu. */

function initTheme() {
    const toggle = document.getElementById("theme-toggle");
    const root = document.documentElement;
    const themeColor = document.querySelector('meta[name="theme-color"]');

    // The saved theme is applied by the inline script in <head>; this keeps the browser UI colour in sync.
    const syncThemeColor = () => themeColor?.setAttribute("content", root.dataset.theme === "dark" ? "#0A0908" : "#F2F4F3");

    syncThemeColor();
    toggle?.addEventListener("click", () => {
        const theme = root.dataset.theme === "dark" ? "light" : "dark";
        root.dataset.theme = theme;
        try {
            localStorage.setItem("portfolio-theme", theme);
        } catch (error) {
            /* theme still changes for this visit */
        }
        syncThemeColor();
    });
}

function initNavigation() {
    initScrolledNavbar();
    initActiveSection();
    initMobileMenu();
}

/* The navbar gets its background once the page leaves a sentinel pinned to the top of the document. */
function initScrolledNavbar() {
    const navbar = document.getElementById("navbar");
    const sentinel = document.querySelector(".scroll-sentinel");
    if (!navbar || !sentinel) return;

    new IntersectionObserver(([entry]) => {
        navbar.classList.toggle("scrolled", !entry.isIntersecting);
    }).observe(sentinel);
}

/* Highlights the nav link of the section that crosses a thin band at 35% of the viewport height. */
function initActiveSection() {
    const links = [...document.querySelectorAll(".nav-link")];
    const navigationRoot = document.querySelector(".navbar nav");
    if (!links.length || !navigationRoot) return;

    const linkBySection = new Map(links.map((link) => [link.getAttribute("href").slice(1), link]));
    const marker = document.createElement("span");
    marker.className = "nav-marker";
    marker.setAttribute("aria-hidden", "true");
    navigationRoot.append(marker);

    let activeLink;

    const placeMarker = () => {
        if (!activeLink) {
            marker.style.opacity = "0";
            return;
        }
        const navigationBounds = navigationRoot.getBoundingClientRect();
        const linkBounds = activeLink.getBoundingClientRect();
        marker.style.opacity = "1";
        marker.style.transform = `translateX(${linkBounds.left - navigationBounds.left + linkBounds.width / 2 - 3}px)`;
    };

    const setActive = (link) => {
        activeLink = link;
        links.forEach((item) => {
            item.classList.toggle("active", item === link);
            if (item === link) item.setAttribute("aria-current", "page");
            else item.removeAttribute("aria-current");
        });
        placeMarker();
    };

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) setActive(linkBySection.get(entry.target.id));
            });
        },
        { rootMargin: "-35% 0px -64% 0px" },
    );

    // The hero has no link, so observing it clears the highlight when the visitor scrolls back to the top.
    [document.getElementById("hero"), ...[...linkBySection.keys()].map((id) => document.getElementById(id))]
        .filter(Boolean)
        .forEach((section) => observer.observe(section));

    window.addEventListener("resize", placeMarker);
    document.fonts?.ready?.then(placeMarker);
}

function initMobileMenu() {
    const toggle = document.getElementById("menu-toggle");
    const menu = document.getElementById("mobile-nav");
    const main = document.getElementById("main-content");
    if (!toggle || !menu) return;

    const isOpen = () => menu.classList.contains("open");

    const setMenu = (open) => {
        menu.classList.toggle("open", open);
        menu.setAttribute("aria-hidden", String(!open));
        menu.inert = !open;
        if (main) main.inert = open;
        toggle.setAttribute("aria-expanded", String(open));
        document.body.style.overflow = open ? "hidden" : "";
        if (open) menu.querySelector("a")?.focus({ preventScroll: true });
    };

    toggle.addEventListener("click", () => setMenu(!isOpen()));
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !isOpen()) return;
        setMenu(false);
        toggle.focus();
    });
    window.matchMedia("(min-width: 769px)").addEventListener("change", (event) => {
        if (event.matches && isOpen()) setMenu(false);
    });
}
