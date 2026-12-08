(() => {
  // Aktiv sahifa navigatsiyasini avtomatik belgilash
  const currentPage = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll("header nav a, .site-nav a").forEach((link) => {
    const href = (link.getAttribute("href") || "").toLowerCase();
    if (href === currentPage) {
      link.classList.add("active");
    }
  });

  // Interaktiv laboratoriya dvigateli (agar sahifada tajribalar ro'yxati berilgan bo'lsa)
  const experiments = Array.isArray(window.LAB_EXPERIMENTS) ? window.LAB_EXPERIMENTS : null;
  if (!experiments || !experiments.length) return;

  const categoryFiltersEl = document.getElementById("categoryFilters");
  const experimentListEl = document.getElementById("experimentList");
  const searchInputEl = document.getElementById("searchInput");

  if (!categoryFiltersEl || !experimentListEl || !searchInputEl) return;

  const categories = ["Barchasi", ...new Set(experiments.map((e) => e.category))];
  let selectedCategory = "Barchasi";
  let activeExpId = experiments[0].id;

  function renderFilters() {
    categoryFiltersEl.innerHTML = "";
    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = cat;
      btn.className = `filter-btn ${selectedCategory === cat ? "active" : ""}`;
      btn.addEventListener("click", () => {
        selectedCategory = cat;
        renderFilters();
        renderList();
        renderWorkspace();
      });
      categoryFiltersEl.appendChild(btn);
    });
  }

  function getFilteredExperiments() {
    const q = searchInputEl.value.trim().toLowerCase();
    return experiments.filter((exp) => {
      const matchCat = selectedCategory === "Barchasi" || exp.category === selectedCategory;
      const matchQuery =
        !q ||
        exp.title.toLowerCase().includes(q) ||
        exp.formula.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q) ||
        String(exp.id) === q;
      return matchCat && matchQuery;
    });
  }

  function renderList() {
    const list = getFilteredExperiments();
    experimentListEl.innerHTML = "";
    if (!list.length) {
      experimentListEl.innerHTML = '<div style="padding:14px;font-size:0.85rem;opacity:0.75;">Mos tajriba topilmadi.</div>';
      return;
    }
    if (!list.some((e) => e.id === activeExpId)) {
      activeExpId = list[0].id;
    }
    list.forEach((exp) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `exp-item ${exp.id === activeExpId ? "active" : ""}`;
      btn.innerHTML = `
        <div class="exp-item-meta">${exp.id}-tajriba · ${exp.category}</div>
        <div class="exp-item-title">${exp.title}</div>
        <div class="exp-item-formula">${exp.formula}</div>
      `;
      btn.addEventListener("click", () => {
        activeExpId = exp.id;
        renderList();
        renderWorkspace();
      });
      experimentListEl.appendChild(btn);
    });
  }

  function getInputValues(exp) {
    const vals = {};
    exp.inputs.forEach((inp) => {
      const el = document.getElementById(`inp_${inp.key}`);
      const num = el ? parseFloat(el.value) : inp.value;
      vals[inp.key] = Number.isFinite(num) ? num : 0;
    });
    return vals;
  }

  function renderResult(exp) {
    const res = exp.calc(getInputValues(exp));
    const mainEl = document.getElementById("resultMain");
    const stepsEl = document.getElementById("resultSteps");
    if (mainEl) mainEl.textContent = res.main;
    if (stepsEl) {
      stepsEl.innerHTML = (res.steps || []).map((line) => `<div>• ${line}</div>`).join("");
    }
  }

  function renderWorkspace() {
    const list = getFilteredExperiments();
    const exp = list.find((e) => e.id === activeExpId) || list[0] || experiments[0];

    const badgeEl = document.getElementById("expBadge");
    const numEl = document.getElementById("expNumber");
    const titleEl = document.getElementById("expTitle");
    const descEl = document.getElementById("expDesc");
    const formulaEl = document.getElementById("expFormula");
    const inputsGrid = document.getElementById("inputsGrid");
    const calcBtn = document.getElementById("calcBtn");
    const resetBtn = document.getElementById("resetBtn");

    if (badgeEl) badgeEl.textContent = exp.category;
    if (numEl) numEl.textContent = `${exp.id} / ${experiments.length} tajriba`;
    if (titleEl) titleEl.textContent = exp.title;
    if (descEl) descEl.textContent = exp.description;
    if (formulaEl) formulaEl.textContent = exp.formula;

    if (inputsGrid) {
      inputsGrid.innerHTML = "";
      exp.inputs.forEach((inp) => {
        const wrap = document.createElement("div");
        wrap.className = "input-field";
        wrap.innerHTML = `
          <label for="inp_${inp.key}">${inp.label}</label>
          <input id="inp_${inp.key}" type="number" step="${inp.step}" value="${inp.value}" />
        `;
        inputsGrid.appendChild(wrap);
        wrap.querySelector("input").addEventListener("input", () => renderResult(exp));
      });
    }

    if (calcBtn) calcBtn.onclick = () => renderResult(exp);
    if (resetBtn) {
      resetBtn.onclick = () => {
        exp.inputs.forEach((inp) => {
          const el = document.getElementById(`inp_${inp.key}`);
          if (el) el.value = inp.value;
        });
        renderResult(exp);
      };
    }

    renderResult(exp);
  }

  searchInputEl.addEventListener("input", () => {
    renderList();
    renderWorkspace();
  });

  renderFilters();
  renderList();
  renderWorkspace();
})();
