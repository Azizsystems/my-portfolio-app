/* ==========================================================================
   MAIN PORTFOLIO SCRIPT (Strictly External — Zero Inline Scripts for CSP)
   Handles:
   1. Light / Dark theme toggle (respects system prefers-color-scheme)
   2. 4-Language switcher (en, om, am, ar) + automatic RTL mirroring for Arabic
   3. Accessible mobile navigation drawer
   4. Anti-scraper email assembly (never exposes plain email in raw HTML)
   5. Validated, length-limited Formspree contact form with honeypot check
   6. Purposeful scroll-reveal via IntersectionObserver
   ========================================================================== */

// Wrap all logic in DOMContentLoaded so elements exist before we query them.
document.addEventListener("DOMContentLoaded", function () {
  "use strict"; // Enable strict mode to catch accidental global variables and silent bugs.

  /* ------------------------------------------------------------------------
     1. THEME CONTROLLER (DARK / LIGHT MODE RESPECTING SYSTEM PREFERENCE)
     ------------------------------------------------------------------------ */
  const rootEl = document.documentElement; // Reference to <html> element where data-theme lives.
  const themeBtn = document.getElementById("theme-toggle"); // Theme toggle button in header.
  const themeIcon = document.getElementById("theme-icon"); // Sun/Moon icon inside button.
  const themeLabel = document.getElementById("theme-label"); // Short Dark/Light text inside pill.

  // Safely read saved preference from localStorage (try/catch prevents errors in private mode).
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("aao-theme");
  } catch (err) {
    savedTheme = null;
  }

  // Detect the visitor's OS/browser dark-mode preference as our initial fallback.
  const systemPrefersDark =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

  // Apply a theme ("dark" or "light") and update ARIA accessibility attributes.
  function applyTheme(theme) {
    rootEl.setAttribute("data-theme", theme);
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
      themeBtn.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to Golden Light Mode" : "Switch to Golden Obsidian Dark Mode"
      );
    }
    if (themeIcon) {
      themeIcon.textContent = theme === "dark" ? "☀" : "☾";
    }
    if (themeLabel) {
      themeLabel.textContent = theme === "dark" ? "Light" : "Dark";
    }
  }

  // Initialize theme using saved choice first, otherwise respect OS preference.
  applyTheme(savedTheme || (systemPrefersDark ? "dark" : "light"));

  // Toggle between light and dark when the user clicks the theme button.
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      const current = rootEl.getAttribute("data-theme") === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("aao-theme", next);
      } catch (err) {
        // Ignore storage restrictions gracefully.
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. MULTILINGUAL SWITCHER (ENGLISH, AFAAN OROMOO, AMHARIC, ARABIC RTL)
     ------------------------------------------------------------------------ */
  const langSelect = document.getElementById("lang-select"); // Language dropdown in header.
  const dict = window.PORTFOLIO_I18N || {}; // Dictionary loaded from translations.js.

  // Apply chosen language code ("en", "om", "am", "ar") to the whole page.
  function applyLanguage(langCode) {
    const strings = dict[langCode] || dict.en; // Fallback to English if unknown code.
    if (!strings) return;

    rootEl.setAttribute("lang", langCode); // Helps screen readers & fonts pick Ethiopic/Arabic.
    rootEl.setAttribute("dir", strings.dir || "ltr"); // Switches layout to Right-to-Left for Arabic.

    // Loop over every element tagged with data-i18n and replace its text safely via textContent.
    // SECURITY NOTE: Always use textContent (never innerHTML) to prevent XSS injection.
    const nodes = document.querySelectorAll("[data-i18n]");
    nodes.forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      if (key && Object.prototype.hasOwnProperty.call(strings, key)) {
        el.textContent = strings[key];
      }
    });

    if (langSelect) {
      langSelect.value = langCode;
    }

    try {
      localStorage.setItem("aao-lang", langCode);
    } catch (err) {
      // Ignore storage restrictions gracefully.
    }
  }

  // Restore saved language or default to English ("en").
  let savedLang = "en";
  try {
    savedLang = localStorage.getItem("aao-lang") || "en";
  } catch (err) {
    savedLang = "en";
  }
  applyLanguage(savedLang);

  // Listen for user changes on the language dropdown.
  if (langSelect) {
    langSelect.addEventListener("change", function (event) {
      applyLanguage(event.target.value);
    });
  }

  /* ------------------------------------------------------------------------
     3. ACCESSIBLE MOBILE NAVIGATION DRAWER
     ------------------------------------------------------------------------ */
  const menuBtn = document.getElementById("menu-toggle");
  const navList = document.getElementById("primary-nav-list");

  if (menuBtn && navList) {
    menuBtn.addEventListener("click", function () {
      const isOpen = navList.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    });

    // Close mobile menu automatically when a visitor clicks any navigation link.
    navList.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navList.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });

    // Close mobile menu on Escape key for keyboard accessibility.
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navList.classList.contains("is-open")) {
        navList.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. ANTI-SCRAPER EMAIL REVEAL (CONFIDENTIALITY PROTECTION)
     Instead of writing "abdulazizadamsr@gmail.com" in raw HTML where spam bots
     harvest it, we assemble the pieces in memory ONLY when a human clicks.
     ------------------------------------------------------------------------ */
  // Shared helper: assembles email in memory only on user click so raw HTML scrapers never see it.
  function getProtectedEmail() {
    const userParts = ["abdulaziz", "adamsr"];
    const domainParts = ["gmail", "com"];
    return userParts.join("") + "@" + domainParts.join(".");
  }

  const revealBtn = document.getElementById("reveal-email-btn");
  const emailSlot = document.getElementById("email-slot");

  if (revealBtn && emailSlot) {
    revealBtn.addEventListener("click", function () {
      const address = getProtectedEmail();

      // Create a safe clickable mailto link using DOM APIs (no innerHTML).
      const link = document.createElement("a");
      link.href = "mailto:" + address;
      link.textContent = address;
      link.className = "ledger-link";

      // Replace the button with the real link.
      emailSlot.textContent = "";
      emailSlot.appendChild(link);
    });
  }

  /* ------------------------------------------------------------------------
     5. FORMSPREE CONTACT FORM (VALIDATION + LENGTH LIMITS + HONEYPOT)
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById("contact-form");
  const statusEl = document.getElementById("form-status");

  if (contactForm && statusEl) {
    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault(); // Handle submission via fetch so the page stays smooth.

      // Reset status message before validating.
      statusEl.textContent = "";
      statusEl.className = "form-status";

      // Read trimmed field values.
      const honeypot = (document.getElementById("_gotcha").value || "").trim();
      const name = (document.getElementById("sender-name").value || "").trim();
      const email = (document.getElementById("sender-email").value || "").trim();
      const topic = (document.getElementById("sender-topic").value || "").trim();
      const message = (document.getElementById("sender-message").value || "").trim();

      // Honeypot check: if a hidden bot trap field was filled, silently stop without sending.
      if (honeypot.length > 0) {
        statusEl.textContent = "Thank you for your message.";
        statusEl.classList.add("success");
        contactForm.reset();
        return;
      }

      // Strict client-side validation & length caps (integrity defense-in-depth).
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (name.length < 2 || name.length > 80) {
        statusEl.textContent = "Please enter your name (2 to 80 characters).";
        statusEl.classList.add("error");
        return;
      }
      if (!emailPattern.test(email) || email.length > 120) {
        statusEl.textContent = "Please enter a valid email address.";
        statusEl.classList.add("error");
        return;
      }
      if (message.length < 10 || message.length > 1500) {
        statusEl.textContent = "Please write a message between 10 and 1500 characters.";
        statusEl.classList.add("error");
        return;
      }

      // Check if the Formspree endpoint still uses the placeholder ID.
      const endpoint = contactForm.getAttribute("action") || "";
      if (endpoint.includes("YOUR_FORMSPREE_ID")) {
        statusEl.textContent =
          "Form validation passed! Replace YOUR_FORMSPREE_ID in index.html with your real Formspree ID before deploying.";
        statusEl.classList.add("success");
        return;
      }

      // Send sanitized payload to Formspree over HTTPS.
      try {
        statusEl.textContent = "Sending securely...";
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ name: name, email: email, topic: topic, message: message })
        });

        if (response.ok) {
          statusEl.textContent = "Message sent! Abdulaziz will respond shortly.";
          statusEl.classList.add("success");
          contactForm.reset();
        } else {
          statusEl.textContent =
            "Could not send right now. Please try again or reveal the email address on the left.";
          statusEl.classList.add("error");
        }
      } catch (networkErr) {
        statusEl.textContent =
          "Network error while sending. Please check your connection and try again.";
        statusEl.classList.add("error");
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. PURPOSEFUL SCROLL REVEAL (CALM ENTRANCE ON SCROLL)
     ------------------------------------------------------------------------ */
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealItems.length > 0) {
    const observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target); // Animate once to save CPU/battery on mobile.
          }
        });
      },
      { threshold: 0.12 }
    );

    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    // Fallback for older browsers: show everything immediately.
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  }

  /* ------------------------------------------------------------------------
     7. PROJECT PHOTO LOCAL PREVIEWER (RUNS IN BROWSER, NEVER UPLOADS DATA)
     Lets you preview real screenshots inside Featured Case Study cards.
     ------------------------------------------------------------------------ */
  document.querySelectorAll(".project-photo-input").forEach(function (input) {
    input.addEventListener("change", function (event) {
      const file = event.target.files && event.target.files[0];
      if (!file || !file.type.startsWith("image/")) return;
      const imgEl = document.getElementById(input.getAttribute("data-target-img"));
      const boxEl = document.getElementById(input.getAttribute("data-target-box"));
      if (!imgEl || !boxEl) return;

      const reader = new FileReader();
      reader.onload = function (e) {
        if (e.target && typeof e.target.result === "string") {
          imgEl.src = e.target.result;
          boxEl.classList.add("has-photo");
        }
      };
      reader.readAsDataURL(file);
    });
  });
});
