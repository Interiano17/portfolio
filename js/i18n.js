/*
 * Runtime i18n. The pages are pre-rendered per language (see scripts/build.js), so this file only:
 *  - exposes the UI strings the browser needs at runtime (palette, toasts) via t()
 *  - remembers the visitor's language choice so the next visit opens the right page
 */
const pageLanguage = document.documentElement.lang === "es" ? "es" : "en";

const runtimeStrings = (() => {
    try {
        return JSON.parse(document.getElementById("i18n-data").textContent);
    } catch (error) {
        return {};
    }
})();

function t(key) {
    return runtimeStrings[key] ?? key;
}

function rememberLanguage(language) {
    try {
        localStorage.setItem("portfolio-language", language);
    } catch (error) {
        /* storage unavailable: the switch still works, it just is not remembered */
    }
}

function initLanguage() {
    document.querySelectorAll(".lang-switch").forEach((link) => {
        link.addEventListener("click", () => rememberLanguage(link.dataset.lang));
    });
}
