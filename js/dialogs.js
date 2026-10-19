/* Case-study modal, toast, copy-email and the quick-navigation palette. */

function contactEmail() {
    return document.querySelector('a[href^="mailto:"]')?.getAttribute("href").slice(7) ?? "";
}

function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2400);
}

/* Resolves to true when the address reached the clipboard; otherwise the toast shows it for manual copy. */
async function copyEmail() {
    const email = contactEmail();
    try {
        await navigator.clipboard.writeText(email);
        showToast(t("emailCopied"));
        return true;
    } catch (error) {
        showToast(email);
        return false;
    }
}

function initCopyEmail() {
    const button = document.getElementById("copy-email");
    button?.addEventListener("click", async () => {
        if (!(await copyEmail())) return;
        button.textContent = t("copied");
        window.setTimeout(() => {
            button.textContent = button.dataset.label;
        }, 1800);
    });
}

/* <dialog> provides the focus trap, Escape handling, inert background and focus restore. */
function initModal() {
    const modal = document.getElementById("modal");
    const title = document.getElementById("modal-title");
    const closeButton = document.getElementById("modal-close");
    const cases = [...document.querySelectorAll(".case")];
    if (!modal || typeof modal.showModal !== "function") return;

    document.querySelectorAll(".open-modal").forEach((button) => {
        button.addEventListener("click", () => {
            const owner = button.closest(".project-card, .project-row");
            title.textContent = owner?.querySelector(".project-title, .row-title")?.textContent ?? "";
            cases.forEach((item) => {
                item.hidden = item.dataset.case !== button.dataset.project;
            });
            document.body.style.overflow = "hidden";
            modal.showModal();
        });
    });

    closeButton?.addEventListener("click", () => modal.close());
    // A click on the backdrop targets the dialog element itself.
    modal.addEventListener("click", (event) => {
        if (event.target === modal) modal.close();
    });
    modal.addEventListener("close", () => {
        document.body.style.overflow = "";
    });
}

function initPalette() {
    const trigger = document.getElementById("palette-trigger");
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
    const fold = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const inertTargets = [document.getElementById("navbar"), document.getElementById("main-content")];
    const modal = document.getElementById("modal");
    let opener;
    let visible = [];
    let selected = 0;

    const overlay = document.createElement("div");
    overlay.className = "palette-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML =
        '<div class="palette" role="dialog" aria-modal="true">' +
        '<input class="palette-input" type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" autocomplete="off" spellcheck="false">' +
        '<ul class="palette-list" id="palette-list" role="listbox"></ul>' +
        '<div class="palette-foot"></div></div>';
    document.body.append(overlay);

    const dialog = overlay.querySelector(".palette");
    const input = overlay.querySelector(".palette-input");
    const list = overlay.querySelector(".palette-list");
    const foot = overlay.querySelector(".palette-foot");

    const isActive = () => overlay.classList.contains("active");
    const click = (selector) => () => document.querySelector(selector)?.click();
    const openLink = (selector) => () => window.open(document.querySelector(selector).href, "_blank", "noopener");

    const commands = () => {
        const actions = t("groupActions");
        return [
            ...[...document.querySelectorAll(".nav-link")].map((link) => ({
                group: t("groupGo"),
                label: link.textContent.trim(),
                run: () => document.querySelector(link.getAttribute("href"))?.scrollIntoView(),
            })),
            { group: actions, label: t("cmdTheme"), run: click("#theme-toggle") },
            { group: actions, label: t("cmdLanguage"), run: click(".lang-switch") },
            { group: actions, label: t("cmdCopyEmail"), hint: contactEmail(), run: copyEmail },
            ...(document.querySelector("a[data-cv]") ? [{ group: actions, label: t("cmdCv"), hint: "PDF", run: click("a[data-cv]") }] : []),
            { group: actions, label: t("cmdLinkedin"), hint: "↗", run: openLink('a[href*="linkedin.com"]') },
            { group: actions, label: t("cmdGithub"), hint: "↗", run: openLink('a[href*="github.com"]') },
        ];
    };

    const render = () => {
        const query = fold(input.value.trim());
        visible = commands().filter((command) => !query || fold(command.label).includes(query));
        selected = Math.min(selected, Math.max(visible.length - 1, 0));
        list.replaceChildren();

        let group;
        visible.forEach((command, index) => {
            if (command.group !== group) {
                group = command.group;
                const heading = document.createElement("li");
                heading.className = "palette-group";
                heading.setAttribute("role", "presentation");
                heading.textContent = group;
                list.append(heading);
            }
            const item = document.createElement("li");
            item.className = "palette-item";
            item.id = `palette-item-${index}`;
            item.setAttribute("role", "option");
            item.setAttribute("aria-selected", String(index === selected));
            item.innerHTML = '<span></span><span class="palette-hint"></span>';
            item.children[0].textContent = command.label;
            item.children[1].textContent = command.hint ?? "";
            item.addEventListener("pointermove", () => {
                if (selected === index) return;
                selected = index;
                markSelected();
            });
            item.addEventListener("click", () => choose(index));
            list.append(item);
        });

        if (!visible.length) {
            const empty = document.createElement("li");
            empty.className = "palette-empty";
            empty.textContent = t("paletteEmpty");
            list.append(empty);
        }
        input.setAttribute("aria-activedescendant", visible.length ? `palette-item-${selected}` : "");
    };

    const markSelected = () => {
        list.querySelectorAll(".palette-item").forEach((item, index) => item.setAttribute("aria-selected", String(index === selected)));
        input.setAttribute("aria-activedescendant", `palette-item-${selected}`);
        document.getElementById(`palette-item-${selected}`)?.scrollIntoView({ block: "nearest" });
    };

    const open = () => {
        if (isActive() || modal?.open) return;
        opener = document.activeElement;
        input.value = "";
        selected = 0;
        dialog.setAttribute("aria-label", t("paletteLabel"));
        input.placeholder = t("palettePlaceholder");
        foot.replaceChildren(...[1, 2, 3].map((n) => Object.assign(document.createElement("span"), { textContent: t(`paletteKey${n}`) })));
        render();
        inertTargets.forEach((target) => {
            if (target) target.inert = true;
        });
        overlay.classList.add("active");
        overlay.setAttribute("aria-hidden", "false");
        input.focus();
    };

    const close = () => {
        overlay.classList.remove("active");
        overlay.setAttribute("aria-hidden", "true");
        inertTargets.forEach((target) => {
            if (target) target.inert = false;
        });
        opener?.focus?.();
    };

    const choose = (index) => {
        const command = visible[index];
        if (!command) return;
        close();
        command.run();
    };

    if (trigger) trigger.querySelector("kbd").textContent = isMac ? "⌘ K" : "Ctrl K";
    trigger?.addEventListener("click", open);
    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) close();
    });
    input.addEventListener("input", () => {
        selected = 0;
        render();
    });

    document.addEventListener("keydown", (event) => {
        const typing = event.target.matches?.("input, textarea, select, [contenteditable]");

        if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            if (isActive()) close();
            else open();
            return;
        }
        if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            open();
            return;
        }
        if (!isActive()) return;

        if (event.key === "Escape") {
            event.preventDefault();
            close();
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!visible.length) return;
            selected = (selected + (event.key === "ArrowDown" ? 1 : -1) + visible.length) % visible.length;
            markSelected();
        } else if (event.key === "Enter") {
            event.preventDefault();
            choose(selected);
        } else if (event.key === "Tab") {
            event.preventDefault();
        }
    });
}
