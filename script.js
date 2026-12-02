const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const canAnimate = typeof Element.prototype.animate === "function";
const entryAnimations = new Map();

function animateEntry(element, distance, delay = 0) {
    if (!canAnimate || motionPreference.matches || element.contains(document.activeElement)) {
        return;
    }

    entryAnimations.get(element)?.cancel();
    const animation = element.animate([
        { opacity: 0.3, transform: `translateY(${distance}px)` },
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

const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.getElementById("siteNav");

if (menuToggle && siteNav) {
    menuToggle.closest(".site-header")?.classList.add("has-menu-js");

    function setMenuOpen(isOpen) {
        siteNav.classList.toggle("open", isOpen);
        menuToggle.classList.toggle("active", isOpen);
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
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
            if (!entry.target.classList.contains("hero-feature")) animateEntry(entry.target, 20);
        }
    }, { threshold: 0.1 })
    : null;

document.querySelectorAll("[data-reveal], [data-cover-motion], .project-card, .service-catalog-item, .section-heading")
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

        const subject = `Project Inquiry - ${projectType}`;

        const body = [
            `Name: ${name}`,
            `Email: ${email}`,
            `Project type: ${projectType}`,
            "",
            "Project details:",
            message,
            "",
            "Sent from the PortfolioByKirill contact page."
        ].join("\n");

        const mailto = "mailto:itjobfreelancer1@gmail.com" +
            "?subject=" + encodeURIComponent(subject) +
            "&body=" + encodeURIComponent(body);

        if (formStatus) {
            formStatus.textContent =
                "Your email app should open. Please review and send the prepared message. If nothing opens, use the email address on this page.";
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
                copyStatus.textContent = "Email address copied!";
            }
        } catch {
            if (copyStatus) {
                copyStatus.textContent =
                    "Copy this address: " + email;
            }
        }
    });
}
