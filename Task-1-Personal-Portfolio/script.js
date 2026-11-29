
// =========================
// MOBILE NAVIGATION
// =========================

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("open");

    menuToggle.textContent = navLinks.classList.contains("open")
        ? "✕"
        : "☰";
});

document.querySelectorAll("#navLinks a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuToggle.textContent = "☰";
    });
});


// =========================
// DARK / LIGHT THEME
// =========================

const themeToggle = document.getElementById("themeToggle");

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");

    const isLight = document.body.classList.contains("light-theme");

    themeToggle.textContent = isLight ? "☾" : "☀";
});


// =========================
// PROJECT MODAL DATA
// =========================

const projectData = {
    lostlink: {
        title: "LostLink",
        description:
            "LostLink is a lost and found management system that allows users to report lost or found items, browse listings and submit claims. The system includes user authentication, claim management and administrative approval workflows to support item recovery.",
        technologies: ["React.js", "Node.js", "Express.js", "MySQL"]
    },

    disputedna: {
        title: "DisputeDNA",
        description:
            "DisputeDNA is a payment dispute analysis system designed to manage disputes, organise supporting evidence and explore risk patterns. It provides structured dispute information and analytical features to assist in understanding payment-related disputes.",
        technologies: ["React.js", "Python", "MySQL"]
    },

    ecoshare: {
        title: "Eco-Share",
        description:
            "Eco-Share is a community tool and appliance sharing platform that enables users to list items, request borrowing, approve requests and manage borrowing transactions. It encourages resource sharing within a community.",
        technologies: ["PHP", "MySQL", "HTML", "CSS"]
    },

    sourcewake: {
        title: "SourceWake",
        description:
            "SourceWake is a marine oil spill detection concept that explores the use of satellite imagery and environmental information to identify and analyse potential oil spill events. The concept integrates geospatial and environmental data for monitoring.",
        technologies: ["Python", "AI/ML", "Satellite Imagery", "Environmental Data"]
    },

    agriculture: {
        title: "Smart Agriculture System",
        description:
            "A smart agriculture platform concept that tracks agricultural activities from land and crop registration through sowing, growth, harvesting and sales. It explores crop recommendations, market insights and farmer-focused digital services.",
        technologies: ["Web Development", "Database", "Data Analysis"]
    },

    aquashield: {
        title: "AquaShield",
        description:
            "AquaShield focuses on treating wastewater from textile industries by exploring methods to remove impurities and dyes, helping address industrial wastewater treatment challenges.",
        technologies: ["Water Treatment", "Environmental Technology"]
    }
};


// =========================
// OPEN PROJECT MODAL
// =========================

const projectButtons = document.querySelectorAll(".project-details-btn");

const projectModal = document.getElementById("projectModal");
const modalTitle = document.getElementById("modalTitle");
const modalDescription = document.getElementById("modalDescription");
const modalTech = document.getElementById("modalTech");
const modalClose = document.getElementById("modalClose");
const modalOverlay = document.getElementById("modalOverlay");

projectButtons.forEach(button => {
    button.addEventListener("click", () => {
        const projectKey = button.dataset.project;
        const project = projectData[projectKey];

        if (!project) return;

        modalTitle.textContent = project.title;
        modalDescription.textContent = project.description;

        modalTech.innerHTML = "";

        project.technologies.forEach(technology => {
            const tag = document.createElement("span");
            tag.textContent = technology;
            modalTech.appendChild(tag);
        });

        projectModal.classList.add("show");
        projectModal.setAttribute("aria-hidden", "false");

        document.body.style.overflow = "hidden";

        modalClose.focus();
    });
});


// =========================
// CLOSE PROJECT MODAL
// =========================

function closeModal() {
    if (!projectModal.classList.contains("show")) return;

    projectModal.classList.remove("show");
    projectModal.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";
}

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", closeModal);

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeModal();
    }
});


// =========================
// FOOTER YEAR
// =========================

document.getElementById("year").textContent = new Date().getFullYear();


// =========================
// NAVIGATION ACTIVE SECTION
// =========================

const sections = document.querySelectorAll("section[id]");
const navItems = document.querySelectorAll(".nav-links a");

function updateActiveSection() {
    let currentSection = "";

    sections.forEach(section => {
        const sectionTop = section.offsetTop - 150;
        const sectionBottom = sectionTop + section.offsetHeight;

        if (
            window.scrollY >= sectionTop &&
            window.scrollY < sectionBottom
        ) {
            currentSection = section.id;
        }
    });

    navItems.forEach(link => {
        link.classList.remove("active");

        if (link.getAttribute("href") === `#${currentSection}`) {
            link.classList.add("active");
        }
    });
}

window.addEventListener("scroll", updateActiveSection);
window.addEventListener("load", updateActiveSection);
