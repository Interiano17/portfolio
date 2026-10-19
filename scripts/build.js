#!/usr/bin/env node
/**
 * Renders src/template.html + src/content.js into the two static pages:
 *   index.html     (English, /)
 *   es/index.html  (Spanish, /es/)
 *
 * Usage: node scripts/build.js
 *
 * CV buttons are rendered only when a PDF exists in cv/ (Pablo-Interiano-CV-en.pdf / -es.pdf).
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const SITE_URL = "https://interiano17.github.io/portfolio/";
const EMAIL = "interianoppablo@gmail.com";
const content = require("../src/content.js");
const template = fs.readFileSync(path.join(root, "src/template.html"), "utf8");

const pages = {
    en: {
        out: "index.html",
        root: "",
        altLang: "es",
        altLabel: "ES",
        altHref: "es/",
        url: SITE_URL,
        ogLocale: "en_US",
        ogLocaleAlt: "es_LA",
    },
    es: {
        out: "es/index.html",
        root: "../",
        altLang: "en",
        altLabel: "EN",
        altHref: "../",
        url: SITE_URL + "es/",
        ogLocale: "es_LA",
        ogLocaleAlt: "en_US",
    },
};

const cvFile = (lang) => {
    const file = `cv/Pablo-Interiano-CV-${lang}.pdf`;
    return fs.existsSync(path.join(root, file)) ? file : null;
};

const attributeSafe = (value) => value.replace(/"/g, "&quot;");

function personJsonLd(lang, page) {
    return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Person",
        name: "Pablo Interiano",
        jobTitle: content.jobTitle[lang],
        url: page.url,
        sameAs: ["https://www.linkedin.com/in/pablo-interiano-6775442a5", "https://github.com/Interiano17"],
        address: { "@type": "PostalAddress", addressLocality: "Tegucigalpa", addressCountry: "HN" },
        alumniOf: { "@type": "CollegeOrUniversity", name: "Universidad Nacional Autónoma de Honduras" },
        knowsAbout: ["Laravel", "Livewire", "Angular", "Node.js", "Django", "PHP", "SQL Server", "MySQL", "REST APIs"],
    }).replace(/</g, "\\u003c");
}

function runtimeStrings(lang) {
    const strings = {};
    for (const [key, value] of Object.entries(content)) {
        if (key.startsWith("js_")) strings[key.slice(3)] = value[lang];
    }
    return JSON.stringify(strings).replace(/</g, "\\u003c");
}

function render(lang) {
    const page = pages[lang];
    const cv = cvFile(lang) ?? cvFile(page.altLang);
    const vars = {
        lang,
        root: page.root,
        altHref: page.altHref,
        altLang: page.altLang,
        altLabel: page.altLabel,
        canonical: page.url,
        urlEn: pages.en.url,
        urlEs: pages.es.url,
        siteUrl: SITE_URL,
        emailAddress: EMAIL,
        ogLocale: page.ogLocale,
        ogLocaleAlt: page.ogLocaleAlt,
        cvHref: cv ? page.root + cv : "",
        personJsonLd: personJsonLd(lang, page),
        i18nJson: runtimeStrings(lang),
    };

    let html = template.replace(/[ \t]*<!--cv:start-->([\s\S]*?)<!--cv:end-->[ \t]*\n?/g, (_, block) =>
        cv ? block.replace(/^\n/, "") : "",
    );
    const missing = new Set();
    const fill = (text) =>
        text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
            if (key in vars) return vars[key];
            if (key in content) return content[key][lang];
            missing.add(key);
            return "";
        });
    // Two passes: content strings may themselves contain placeholders such as {{emailAddress}}.
    html = fill(fill(html));
    if (missing.size) throw new Error(`Missing keys in content.js: ${[...missing].join(", ")}`);
    return { html, cv };
}

for (const [key, entry] of Object.entries(content)) {
    for (const lang of Object.keys(pages)) {
        if (typeof entry[lang] !== "string") throw new Error(`content.${key}.${lang} is missing`);
        if (/"/.test(entry[lang]) && !key.startsWith("js_"))
            console.warn(`warning: content.${key}.${lang} contains a double quote (unsafe inside attributes)`);
    }
}

for (const lang of Object.keys(pages)) {
    const { html, cv } = render(lang);
    const target = path.join(root, pages[lang].out);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, html);
    console.log(`${pages[lang].out}  (${lang}, CV: ${cv ?? "none"})`);
}
