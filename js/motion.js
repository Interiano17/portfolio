/*
 * Entrance and hover motion, built on the Web Animations API (no library).
 *
 * Hidden "before reveal" states only exist under html.motion, a class this file adds itself.
 * If the script fails, or the visitor prefers reduced motion, nothing is ever hidden.
 */
const EASE = {
    outQuart: "cubic-bezier(.25, 1, .5, 1)",
    outCubic: "cubic-bezier(.33, 1, .68, 1)",
    inOutQuad: "cubic-bezier(.45, 0, .55, 1)",
};

const ART_REVEAL = ".art-node, .art-shape, .art-ring";

function initMotion() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !Element.prototype.animate) return;

    document.documentElement.classList.add("motion");
    initHeroIntro();
    initReveals();
    initTimeline();
    initContactReveal();
    initArtMotion();
}

/* Plays `keyframes` on every element matching `target`; before the delay elapses the first keyframe applies. */
function play(target, keyframes, options) {
    const elements = typeof target === "string" ? document.querySelectorAll(target) : [target];
    elements.forEach((element) => element.animate(keyframes, { fill: "backwards", easing: EASE.outCubic, ...options }));
}

/* Calls `onVisible` once, the first time `element` reaches the given visibility threshold. */
function whenVisible(element, threshold, onVisible) {
    if (!element) return;
    const observer = new IntersectionObserver(
        ([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            onVisible(entry.target);
        },
        { threshold },
    );
    observer.observe(element);
}

function initHeroIntro() {
    const rise = (distance, from) => ({ opacity: [from, 1], transform: [`translateY(${distance}px)`, "none"] });
    const intro = { easing: EASE.outQuart };
    play(".hero-badge", rise(14, 0.65), { ...intro, duration: 500 });
    play(".hero-title", rise(24, 0.45), { ...intro, duration: 720, delay: 240 });
    play(".hero-headline, .hero-subline", rise(12, 0.55), { ...intro, duration: 500, delay: 540 });
    play(".hero-actions", rise(10, 0.55), { ...intro, duration: 450, delay: 660 });
    play("#hero-figure", rise(16, 0.4), { ...intro, duration: 720, delay: 510 });
}

/* Cards, rows and groups rise into place the first time they scroll into view. */
function initReveals() {
    const targets = document.querySelectorAll(".project-card, .project-row, .process-card, .tech-grid > div, .about-layout");
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-revealed");
                play(entry.target, { opacity: [0, 1], transform: ["translateY(22px)", "none"] }, { duration: 650 });
                observer.unobserve(entry.target);
            });
        },
        { threshold: 0.12 },
    );

    targets.forEach((target) => {
        target.setAttribute("data-reveal", "");
        observer.observe(target);
    });
}

function initTimeline() {
    const timeline = document.querySelector(".timeline");
    if (!timeline) return;

    const items = [...timeline.querySelectorAll(".timeline-item")];
    items.forEach((item) => item.setAttribute("data-reveal", ""));

    whenVisible(timeline, 0.2, () => {
        timeline.classList.add("is-drawn");
        items.forEach((item, index) => {
            const delay = 300 + index * 130;
            item.classList.add("is-revealed");
            play(item, { opacity: [0, 1], transform: ["translateY(10px)", "none"] }, { duration: 420, delay });
            window.setTimeout(() => item.classList.add("is-active"), delay);
        });
    });
}

function initContactReveal() {
    const heading = document.querySelector(".contact-heading");
    const art = document.querySelector(".contact-art");
    const words = document.querySelectorAll(".contact-word");
    const links = document.querySelectorAll(".contact-links a");
    [...words, ...links, art].forEach((element) => element?.setAttribute("data-reveal", ""));

    whenVisible(heading, 0.2, () => {
        [...words, ...links, art].forEach((element) => element?.classList.add("is-revealed"));
        words.forEach((word, index) =>
            play(
                word,
                { opacity: [0, 1], transform: ["translateY(26px)", "none"] },
                { easing: EASE.outQuart, duration: 680, delay: index * 110 },
            ),
        );
        links.forEach((link, index) =>
            play(link, { opacity: [0, 1], transform: ["translateX(16px)", "none"] }, { duration: 500, delay: 180 + index * 90 }),
        );
        if (art) play(art, { opacity: [0, getComputedStyle(art).opacity], transform: ["scale(.96)", "none"] }, { duration: 900 });
    });
}

/* Technical-drawing motif: strokes draw themselves, nodes and shapes fade in. */
function initArtMotion() {
    const drawPaths = (svg, duration = 800) => {
        svg.querySelectorAll("path").forEach((path, index) => {
            const length = path.getTotalLength?.();
            if (!length) return;
            path.style.strokeDasharray = String(length);
            path.animate(
                { strokeDashoffset: [length, 0], opacity: [0, 1] },
                { duration, delay: index * 100, easing: EASE.outCubic, fill: "backwards" },
            );
        });
    };

    const heroArt = document.querySelector(".hero-art");
    if (heroArt) drawPaths(heroArt, 1100);

    const artObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                drawPaths(entry.target);
                entry.target.querySelectorAll(ART_REVEAL).forEach((shape, index) => {
                    shape.animate(
                        { opacity: [0, 1], transform: ["scale(.92)", "scale(1)"] },
                        { duration: 650, delay: 180 + index * 80, easing: EASE.outCubic, fill: "both" },
                    );
                });
                artObserver.unobserve(entry.target);
            });
        },
        { threshold: 0.18 },
    );
    document.querySelectorAll(".project-art, .tech-art, .about-art").forEach((art) => artObserver.observe(art));

    const featured = document.querySelector(".project-card--one");
    whenVisible(featured, 0.25, () => {
        featured.classList.add("is-in");
        play(featured.querySelector(".project-ghost"), { transform: ["translate(-10px, 8px)", "none"] }, { duration: 850 });
    });

    if (window.matchMedia("(pointer: fine)").matches) {
        initArtParallax();
        initTechArtHover();
    }
}

/* The featured project's drawing drifts slightly with the pointer. */
function initArtParallax() {
    document.querySelectorAll(".project-card").forEach((project) => {
        const art = project.querySelector(".project-art");
        if (!art) return;
        project.addEventListener("pointermove", (event) => {
            const bounds = project.getBoundingClientRect();
            art.style.transform = `translateX(${((event.clientX - bounds.left) / bounds.width - 0.5) * 16}px)`;
        });
        project.addEventListener("pointerleave", () => {
            art.style.transform = "";
        });
    });
}

/* Hovering a technology group tints the toolchain drawing with that group's colour. */
function initTechArtHover() {
    const art = document.querySelector("#technologies .tech-art");
    if (!art) return;
    const colors = ["var(--accent)", "var(--brass-500)", "var(--sage-500)", "var(--text-secondary)"];
    document.querySelectorAll("#technologies .tech-grid > div").forEach((group, index) => {
        group.addEventListener("pointerenter", () => {
            art.style.setProperty("--tech-stroke", colors[index]);
            art.classList.add("is-active");
        });
        group.addEventListener("pointerleave", () => art.classList.remove("is-active"));
    });
}
