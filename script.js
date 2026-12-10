const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const canAnimate = typeof Element.prototype.animate === "function";
const entryAnimations = new Map();

function animateEntry(element, distance, delay = 0) {
    if (!canAnimate || motionPreference.matches || element.contains(document.activeElement)) {
        return;
    }

    entryAnimations.get(element)?.cancel();
    const animation = element.animate([
        { opacity: 0, transform: `translateY(${distance}px)` },
        { opacity: 1, transform: "translateY(0)" }
    ], {
        duration: 540,
        delay,
        fill: "backwards",
        easing: "cubic-bezier(.22,.61,.36,1)"
    });

    entryAnimations.set(element, animation);
    animation.addEventListener("finish", () => {
        if (entryAnimations.get(element) === animation) entryAnimations.delete(element);
    }, { once: true });
}

motionPreference.addEventListener?.("change", () => {
    if (motionPreference.matches) {
        entryAnimations.forEach(animation => animation.cancel());
        entryAnimations.clear();
    }
});

const LANG = document.documentElement.lang;
const I18N = {
    en: { open: "Open navigation", close: "Close navigation", fill: "Please complete all required fields.", subject: "Project Inquiry - ", name: "Name", email: "Email", type: "Project type", details: "Project details", sent: "Sent from Kirill’s website.", mail: "Your email app should open. Please review and send the prepared message. If nothing opens, use the email address on this page.", copied: "Email address copied!", copyFail: "Copy this address: " },
    uk: { open: "Відкрити меню", close: "Закрити меню", fill: "Будь ласка, заповніть усі обов’язкові поля.", subject: "Запит на проєкт - ", name: "Ім’я", email: "Пошта", type: "Тип проєкту", details: "Деталі проєкту", sent: "Надіслано з сайту Kirill.", mail: "Має відкритися ваша поштова програма. Перегляньте підготовлене повідомлення й надішліть його. Якщо нічого не відкрилось, скористайтеся адресою зі сторінки.", copied: "Адресу скопійовано!", copyFail: "Скопіюйте адресу: " },
    ru: { open: "Открыть меню", close: "Закрыть меню", fill: "Пожалуйста, заполните все обязательные поля.", subject: "Запрос на проект - ", name: "Имя", email: "Почта", type: "Тип проекта", details: "Детали проекта", sent: "Отправлено с сайта Kirill.", mail: "Должна открыться ваша почтовая программа. Проверьте подготовленное сообщение и отправьте его. Если ничего не открылось, воспользуйтесь адресом на странице.", copied: "Адрес скопирован!", copyFail: "Скопируйте адрес: " }
};
const T = I18N[LANG] || I18N.en;

document.querySelectorAll(".lang-switch a[data-lang]").forEach(link => {
    link.addEventListener("click", () => {
        try { localStorage.setItem("lang", link.dataset.lang); } catch { /* storage unavailable */ }
    });
});

const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.getElementById("siteNav");

if (menuToggle && siteNav) {
    menuToggle.closest(".site-header")?.classList.add("has-menu-js");

    function setMenuOpen(isOpen) {
        siteNav.classList.toggle("open", isOpen);
        menuToggle.classList.toggle("active", isOpen);
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute("aria-label", isOpen ? T.close : T.open);
    }

    menuToggle.addEventListener("click", () => {
        const isOpen = !siteNav.classList.contains("open");
        setMenuOpen(isOpen);

        if (isOpen) {
            siteNav.querySelector("a[href]")?.focus({ preventScroll: true });
        }
    });

    siteNav.addEventListener("click", event => {
        if (event.target.closest("a[href]")) setMenuOpen(false);
    });

    function closeOutsideMenu(event) {
        if (!siteNav.classList.contains("open")) return;
        if (siteNav.contains(event.target) || menuToggle.contains(event.target)) return;

        setMenuOpen(false);
    }

    document.addEventListener("click", closeOutsideMenu);
    document.addEventListener("focusin", closeOutsideMenu);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && siteNav.classList.contains("open")) {
            setMenuOpen(false);
            menuToggle.focus({ preventScroll: true });
        }
    });

    window.addEventListener("resize", () => {
        if (siteNav.classList.contains("open") && getComputedStyle(menuToggle).display === "none") {
            setMenuOpen(false);
        }
    });
}

const filterButtons = document.querySelectorAll(".filter-btn");
const projectCards = document.querySelectorAll("[data-category]");

const reveal = "IntersectionObserver" in window && canAnimate
    ? new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;

            observer.unobserve(entry.target);
            if (entry.target.hasAttribute("data-cover-motion") && !motionPreference.matches) {
                entry.target.classList.add("cover-in-view");
            }
            if (!entry.target.classList.contains("hero-feature")) {
                const parent = entry.target.parentElement;
                const index = parent && parent.hasAttribute("data-stagger") ? Array.prototype.indexOf.call(parent.children, entry.target) : 0;
                animateEntry(entry.target, 24, Math.min(index, 6) * 80);
            }
        }
    }, { threshold: 0.1 })
    : null;

document.querySelectorAll("[data-reveal], [data-cover-motion], .project-card, .service-catalog-item, .section-heading, .skill-card, .service-line, .stat, .process-steps article")
    .forEach(element => reveal?.observe(element));

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        if (button.classList.contains("active")) return;
        const filter = button.dataset.filter;

        filterButtons.forEach(item => {
            item.classList.toggle("active", item === button);
            item.setAttribute("aria-pressed", String(item === button));
        });

        const visibleCards = [];
        projectCards.forEach(card => {
            const categories = card.dataset.category.split(/\s+/);
            card.hidden = filter !== "all" && !categories.includes(filter);

            if (!card.hidden) visibleCards.push(card);
        });

        visibleCards.slice(0, 4).forEach((card, index) => {
            reveal?.unobserve(card);
            animateEntry(card, 14, index * 36);
        });
    });
});

const heroPreview = document.querySelector(".hero-project-preview");

if (heroPreview) {
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;

    function clearGlow() {
        cancelAnimationFrame(frame);
        frame = 0;
        heroPreview.classList.remove("has-pointer-glow");
    }

    heroPreview.addEventListener("pointermove", event => {
        if (motionPreference.matches || event.pointerType !== "mouse") {
            return;
        }

        pointerX = event.clientX;
        pointerY = event.clientY;
        if (frame) return;

        frame = requestAnimationFrame(() => {
            frame = 0;
            const bounds = heroPreview.getBoundingClientRect();
            const x = (pointerX - bounds.left) / bounds.width;
            const y = (pointerY - bounds.top) / bounds.height;
            heroPreview.style.setProperty("--pointer-x", `${x * 100}%`);
            heroPreview.style.setProperty("--pointer-y", `${y * 100}%`);
            heroPreview.classList.add("has-pointer-glow");
        });
    }, { passive: true });

    heroPreview.addEventListener("pointerleave", clearGlow);
    heroPreview.addEventListener("pointercancel", clearGlow);
    motionPreference.addEventListener?.("change", clearGlow);
}

const contactForm = document.getElementById("contactForm");
const formStatus = document.getElementById("formStatus");

if (contactForm) {
    contactForm.addEventListener("submit", event => {
        event.preventDefault();

        if (!contactForm.reportValidity()) {
            return;
        }

        const data = new FormData(contactForm);

        const name = String(data.get("name") || "").trim();
        const email = String(data.get("email") || "").trim();
        const projectType = String(data.get("projectType") || "").trim();
        const message = String(data.get("message") || "").trim();

        if (!name || !email || !projectType || !message) {
            if (formStatus) {
                formStatus.textContent = "Please complete all required fields.";
            }

            return;
        }

        const subject = `${T.subject}${projectType}`;

        const body = [
            `${T.name}: ${name}`,
            `${T.email}: ${email}`,
            `${T.type}: ${projectType}`,
            "",
            `${T.details}:`,
            message,
            "",
            T.sent
        ].join("\n");

        const mailto = "mailto:itjobfreelancer1@gmail.com" +
            "?subject=" + encodeURIComponent(subject) +
            "&body=" + encodeURIComponent(body);

        if (formStatus) {
            formStatus.textContent = T.mail;
        }

        window.location.href = mailto;
    });
}

const copyEmailButton = document.getElementById("copyEmail");
const copyStatus = document.getElementById("copyStatus");

if (copyEmailButton) {
    copyEmailButton.addEventListener("click", async () => {
        const email = "itjobfreelancer1@gmail.com";

        try {
            await navigator.clipboard.writeText(email);

            if (copyStatus) {
                copyStatus.textContent = T.copied;
            }
        } catch {
            if (copyStatus) {
                copyStatus.textContent =
                    T.copyFail + email;
            }
        }
    });
}

/* ---- count-up numbers (once, when visible) ---- */
const counters = document.querySelectorAll("[data-count]");
if (counters.length && "IntersectionObserver" in window && canAnimate && !motionPreference.matches) {
    const run = el => {
        const end = parseInt(el.dataset.count, 10);
        const suffix = el.dataset.suffix || "";
        if (!end) return;
        const duration = 1800;
        const start = performance.now();
        el.textContent = "0" + suffix;
        const tick = now => {
            const p = Math.min(1, (now - start) / duration);
            el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))) + suffix;
            if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };
    const countObserver = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer.unobserve(entry.target);
            run(entry.target);
        }
    }, { threshold: 0.5 });
    counters.forEach(el => countObserver.observe(el));
}

/* ---- pointer effects: desktop mouse only, never with reduced motion ---- */
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !motionPreference.matches) {
    document.querySelectorAll(".project-card").forEach(card => {
        card.addEventListener("pointermove", event => {
            const r = card.getBoundingClientRect();
            const x = (event.clientX - r.left) / r.width - 0.5;
            const y = (event.clientY - r.top) / r.height - 0.5;
            card.style.setProperty("--rx", (-y * 5).toFixed(2) + "deg");
            card.style.setProperty("--ry", (x * 6).toFixed(2) + "deg");
        }, { passive: true });
        card.addEventListener("pointerleave", () => {
            card.style.removeProperty("--rx");
            card.style.removeProperty("--ry");
        });
    });

    document.querySelectorAll(".btn, .nav-hire").forEach(button => {
        button.addEventListener("pointermove", event => {
            const r = button.getBoundingClientRect();
            button.style.setProperty("--mx", ((event.clientX - r.left - r.width / 2) * 0.16).toFixed(1) + "px");
            button.style.setProperty("--my", ((event.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + "px");
        }, { passive: true });
        button.addEventListener("pointerleave", () => {
            button.style.removeProperty("--mx");
            button.style.removeProperty("--my");
        });
    });

    document.querySelectorAll(".skill-card, .service-line, .stat, .process-steps article").forEach(card => {
        card.addEventListener("pointermove", event => {
            const r = card.getBoundingClientRect();
            card.style.setProperty("--px", (event.clientX - r.left) + "px");
            card.style.setProperty("--py", (event.clientY - r.top) + "px");
        }, { passive: true });
    });

    const glow = document.querySelector(".hero-glow");
    if (glow) {
        let glowFrame = 0;
        window.addEventListener("pointermove", event => {
            if (glowFrame) return;
            glowFrame = requestAnimationFrame(() => {
                glowFrame = 0;
                const r = glow.getBoundingClientRect();
                glow.style.setProperty("--sx", (event.clientX - r.left) + "px");
                glow.style.setProperty("--sy", (event.clientY - r.top) + "px");
            });
        }, { passive: true });
    }
}
