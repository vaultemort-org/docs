(function () {
  document.documentElement.classList.add("js");

  var SUN_ICON =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>' +
    "</svg>";

  var MOON_ICON =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>' +
    "</svg>";

  // Theme toggle (only persist to localStorage on explicit click)
  var themeBtns = document.querySelectorAll("[data-theme-toggle]");

  function currentTheme() {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
    if (theme === "dark") {
      document.documentElement.dataset.theme = "dark";
    } else {
      delete document.documentElement.dataset.theme;
    }
    if (persist) {
      try {
        localStorage.setItem("vaultemort-theme", theme);
      } catch (e) {}
    }
    themeBtns.forEach(function (btn) {
      btn.innerHTML = theme === "dark" ? SUN_ICON : MOON_ICON;
      btn.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    });
  }

  applyTheme(currentTheme(), false);
  themeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
    });
  });

  // Live region for copy feedback
  var live = document.createElement("div");
  live.className = "sr-only";
  live.setAttribute("aria-live", "polite");
  document.body.appendChild(live);

  function stripComments(text) {
    return text
      .split("\n")
      .filter(function (line) {
        var trimmed = line.trim();
        return trimmed.length > 0 && !trimmed.startsWith("#");
      })
      .join("\n");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var targetId = btn.getAttribute("data-copy");
      var raw = "";
      if (targetId === "active-tab") {
        var activePanel = document.querySelector(".tab-panel:not([hidden])");
        var codeEl = activePanel ? activePanel.querySelector("code") : null;
        raw = codeEl ? codeEl.textContent || "" : "";
      } else {
        var el = document.getElementById(targetId);
        raw = el ? el.textContent || "" : "";
      }
      var text = btn.hasAttribute("data-copy-raw") ? raw.trim() : stripComments(raw);
      if (!text) return;

      copyText(text)
        .then(function () {
          btn.textContent = "Copied";
          btn.dataset.copied = "true";
          live.textContent = "Copied commands to clipboard";
          setTimeout(function () {
            btn.textContent = "Copy";
            delete btn.dataset.copied;
          }, 1400);
        })
        .catch(function () {});
    });
  });

  // Role tabs (landing page)
  var tabButtons = Array.from(document.querySelectorAll("[data-role-tab]"));
  if (tabButtons.length) {
    var roleItems = Array.from(document.querySelectorAll("[data-role-desc]"));
    var cliSection = document.getElementById("cli");

    function selectRole(role, updateHash) {
      tabButtons.forEach(function (btn) {
        var active = btn.getAttribute("data-role-tab") === role;
        btn.setAttribute("aria-selected", active ? "true" : "false");
        btn.tabIndex = active ? 0 : -1;
        var panel = document.getElementById("panel-" + btn.getAttribute("data-role-tab"));
        if (panel) panel.hidden = !active;
      });
      roleItems.forEach(function (item) {
        item.classList.toggle("is-active", item.getAttribute("data-role-desc") === role);
      });
      if (updateHash && history.replaceState) {
        history.replaceState(null, "", "#cli-" + role);
      }
    }

    tabButtons.forEach(function (btn, index) {
      btn.addEventListener("click", function () {
        selectRole(btn.getAttribute("data-role-tab"), true);
      });
      btn.addEventListener("keydown", function (e) {
        var targetIndex = null;
        if (e.key === "ArrowRight") targetIndex = (index + 1) % tabButtons.length;
        else if (e.key === "ArrowLeft") targetIndex = (index - 1 + tabButtons.length) % tabButtons.length;
        else if (e.key === "Home") targetIndex = 0;
        else if (e.key === "End") targetIndex = tabButtons.length - 1;
        if (targetIndex !== null) {
          e.preventDefault();
          var next = tabButtons[targetIndex];
          next.focus();
          selectRole(next.getAttribute("data-role-tab"), true);
        }
      });
    });

    function syncRoleFromHash(shouldScroll) {
      var hashMatch = location.hash.match(/^#cli-(root|admin|member)$/);
      if (hashMatch) {
        selectRole(hashMatch[1], false);
        if (shouldScroll && cliSection) cliSection.scrollIntoView();
        return true;
      }
      return false;
    }

    if (!syncRoleFromHash(true)) {
      selectRole("admin", false);
    }
    window.addEventListener("hashchange", function () {
      syncRoleFromHash(true);
    });
  }

  // Hogvaults auto-advancing screenshot carousel (landing page)
  var carousel = document.querySelector("[data-carousel]");
  if (carousel) {
    var slides = Array.from(carousel.querySelectorAll(".carousel-slide"));
    var dots = Array.from(carousel.querySelectorAll(".carousel-dot"));
    var captionEl = carousel.querySelector("[data-carousel-caption]");
    var countEl = carousel.querySelector("[data-carousel-count]");
    var prevBtn = carousel.querySelector("[data-carousel-prev]");
    var nextBtn = carousel.querySelector("[data-carousel-next]");
    var current = 0;
    var autoTimer = null;
    var paused = false;
    var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    function showSlide(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        slide.classList.toggle("is-active", i === current);
      });
      dots.forEach(function (dot, i) {
        dot.setAttribute("aria-selected", i === current ? "true" : "false");
      });
      if (captionEl) {
        var title = slides[current].getAttribute("data-title") || "";
        var desc = slides[current].getAttribute("data-desc") || "";
        captionEl.innerHTML = "<strong>" + title + "</strong>: " + desc;
      }
      if (countEl) {
        countEl.textContent = (current + 1) + " / " + slides.length;
      }
    }

    function restartAuto() {
      if (autoTimer) clearInterval(autoTimer);
      if (reduceMotion) return;
      autoTimer = setInterval(function () {
        if (!paused && !document.hidden) showSlide(current + 1);
      }, 5000);
    }

    if (prevBtn) prevBtn.addEventListener("click", function () { showSlide(current - 1); restartAuto(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { showSlide(current + 1); restartAuto(); });
    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () { showSlide(i); restartAuto(); });
    });

    carousel.addEventListener("mouseenter", function () { paused = true; });
    carousel.addEventListener("mouseleave", function () { paused = false; });
    carousel.addEventListener("focusin", function () { paused = true; });
    carousel.addEventListener("focusout", function () { paused = false; });

    var touchStartX = null;
    carousel.addEventListener("touchstart", function (e) {
      if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    carousel.addEventListener("touchend", function (e) {
      if (touchStartX === null) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 40) {
        showSlide(current + (dx < 0 ? 1 : -1));
        restartAuto();
      }
    }, { passive: true });

    showSlide(0);
    restartAuto();
  }

  // Architecture SVG animation control synced to SVG timeline
  var archSvg = document.querySelector(".arch-svg[data-animated]");
  if (archSvg) {
    var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced && typeof archSvg.pauseAnimations === "function") {
      archSvg.pauseAnimations();
    } else if (!reduced && "IntersectionObserver" in window) {
      var isVisible = true;
      var obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            isVisible = entry.isIntersecting;
            if (typeof archSvg.pauseAnimations !== "function") return;
            if (isVisible) archSvg.unpauseAnimations();
            else archSvg.pauseAnimations();
          });
        },
        { threshold: 0.1 }
      );
      obs.observe(archSvg);

      var revNode = archSvg.querySelector("#node-revision");
      var memberNodes = archSvg.querySelectorAll("[data-member-node]");
      function tick() {
        if (isVisible && !document.hidden && typeof archSvg.getCurrentTime === "function") {
          var t = archSvg.getCurrentTime() % 6.4;
          var flashRev = t >= 2.35 && t <= 2.7;
          var flashMem = t >= 4.75 && t <= 5.1;
          if (revNode) revNode.classList.toggle("is-flash", flashRev);
          memberNodes.forEach(function (n) {
            n.classList.toggle("is-flash", flashMem);
          });
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }

  // Docs: mobile drawer, ⌘K filter, and scroll-spy
  var docsNav = document.getElementById("docs-nav");
  var menuBtn = document.querySelector("[data-menu-toggle]");
  var filterKbd = document.querySelector(".filter-kbd");
  if (filterKbd && !/Mac|iPhone|iPad/i.test(navigator.platform || "")) {
    filterKbd.textContent = "Ctrl K";
  }

  function setDrawer(open) {
    if (!docsNav || !menuBtn) return;
    docsNav.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (docsNav && menuBtn) {
    menuBtn.addEventListener("click", function () {
      setDrawer(!docsNav.classList.contains("is-open"));
    });
    docsNav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        setDrawer(false);
      });
    });
  }

  var filterInput = document.getElementById("docs-filter");
  if (filterInput && docsNav) {
    var groups = Array.from(docsNav.querySelectorAll(".nav-group"));

    function applyFilter(query) {
      var q = query.trim().toLowerCase();
      groups.forEach(function (group) {
        var titleEl = group.querySelector(".nav-group-title");
        var titleMatch = q && titleEl && (titleEl.textContent || "").toLowerCase().includes(q);
        var items = Array.from(group.querySelectorAll("li"));
        var visibleCount = 0;
        items.forEach(function (li) {
          var match = !q || titleMatch || (li.textContent || "").toLowerCase().includes(q);
          li.hidden = !match;
          if (match) visibleCount++;
        });
        group.hidden = visibleCount === 0;
      });
    }

    filterInput.addEventListener("input", function () {
      applyFilter(filterInput.value);
    });

    filterInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        filterInput.value = "";
        applyFilter("");
        filterInput.blur();
        setDrawer(false);
      } else if (e.key === "Enter") {
        var first = docsNav.querySelector(".nav-group:not([hidden]) li:not([hidden]) a");
        if (first) {
          first.click();
          filterInput.blur();
        }
      }
    });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      var inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDrawer(true);
        filterInput.focus();
        filterInput.select();
      } else if (e.key === "/" && !inField) {
        e.preventDefault();
        setDrawer(true);
        filterInput.focus();
      }
    });
  }

  // Docs scroll-spy (tracks h1/h2/h3, highlights parent h2 in right TOC)
  var tocList = document.getElementById("docs-toc-list");
  var docsMain = document.querySelector(".docs-main");
  if (docsMain && "IntersectionObserver" in window) {
    var headings = Array.from(docsMain.querySelectorAll("h1[id], h2[id], h3[id]"));
    var parentH2 = {};
    var lastH2 = "overview";
    headings.forEach(function (h) {
      if (h.tagName === "H1" || h.tagName === "H2") lastH2 = h.id;
      parentH2[h.id] = lastH2;
    });

    if (tocList) {
      tocList.innerHTML = "";
      headings
        .filter(function (h) { return h.tagName === "H1" || h.tagName === "H2"; })
        .forEach(function (h) {
          var li = document.createElement("li");
          var a = document.createElement("a");
          a.href = "#" + h.id;
          a.textContent = h.tagName === "H1" ? "Overview" : h.textContent;
          li.appendChild(a);
          tocList.appendChild(li);
        });
    }

    var navLinks = docsNav ? Array.from(docsNav.querySelectorAll("a[href^='#']")) : [];
    var tocLinks = tocList ? Array.from(tocList.querySelectorAll("a[href^='#']")) : [];

    function setActive(id) {
      var tocId = parentH2[id] || id;
      navLinks.forEach(function (a) {
        a.classList.toggle("is-active", a.getAttribute("href") === "#" + id);
      });
      tocLinks.forEach(function (a) {
        a.classList.toggle("is-active", a.getAttribute("href") === "#" + tocId);
      });
    }

    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.id;
            setActive(id);
            if (history.replaceState) {
              history.replaceState(null, "", "#" + id);
            }
          }
        });
      },
      { rootMargin: "-56px 0px -55% 0px", threshold: 0 }
    );

    headings.forEach(function (h) { spy.observe(h); });
  }
})();
