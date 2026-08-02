/* CloudLedger — app.js
   Vanilla JS. Builds the sidebar tree from PROVIDERS (data.js),
   renders content pane based on the URL hash, and handles the
   mobile drawer + search filter. No build step, no dependencies. */

const treeEl = document.getElementById("tree");
const contentEl = document.getElementById("content");
const searchInput = document.getElementById("searchInput");
const sidebar = document.getElementById("sidebar");
const scrim = document.getElementById("scrim");
const hamburgerBtn = document.getElementById("hamburgerBtn");

// -------------------- lookups --------------------
const serviceIndex = {}; // "provider/category/service" -> {provider, category, service}
PROVIDERS.forEach(p => {
  p.categories.forEach(c => {
    c.services.forEach(s => {
      serviceIndex[`${p.id}/${c.id}/${s.id}`] = { provider: p, category: c, service: s };
    });
  });
});

// -------------------- sidebar tree --------------------
function buildTree() {
  treeEl.innerHTML = "";
  PROVIDERS.forEach(p => {
    const providerNode = document.createElement("div");
    providerNode.className = "node node-provider";
    providerNode.dataset.provider = p.id;

    const row = document.createElement("div");
    row.className = "node-row";
    row.innerHTML = `${chevronSVG()}<span>${p.name}</span>`;
    row.addEventListener("click", () => providerNode.classList.toggle("collapsed"));
    providerNode.appendChild(row);

    const childrenWrap = document.createElement("div");
    childrenWrap.className = "node-children";

    p.categories.forEach(c => {
      const catNode = document.createElement("div");
      catNode.className = "node node-category";
      catNode.dataset.category = c.id;

      const catRow = document.createElement("div");
      catRow.className = "node-row";
      catRow.innerHTML = `${chevronSVG()}<span>${c.name}</span>`;
      catRow.addEventListener("click", () => catNode.classList.toggle("collapsed"));
      catNode.appendChild(catRow);

      const catChildren = document.createElement("div");
      catChildren.className = "node-children";

      c.services.forEach(s => {
        const path = `${p.id}/${c.id}/${s.id}`;
        const svcNode = document.createElement("div");
        svcNode.className = "node node-service";
        svcNode.dataset.path = path;
        svcNode.dataset.searchText = `${p.name} ${c.name} ${s.name} ${(s.tags||[]).join(" ")}`.toLowerCase();
        svcNode.innerHTML = `<a href="#/${path}">${s.name}</a>`;
        catChildren.appendChild(svcNode);
      });

      catNode.appendChild(catChildren);
      childrenWrap.appendChild(catNode);
    });

    providerNode.appendChild(childrenWrap);
    treeEl.appendChild(providerNode);
  });
}

function chevronSVG() {
  return `<svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
    <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

// -------------------- content rendering --------------------
function renderHome() {
  document.title = "CloudLedger — Cloud Cost Optimization Reference";
  let html = `
    <div class="landing-hero">
      <div class="landing-eyebrow">$ cloudledger --index</div>
      <h1>Where your cloud bill actually goes.</h1>
      <p>A reference for cloud cost optimization across Azure, AWS, GCP, and Databricks — what each
      service does, where its cost hides, how teams accidentally trigger it, and the concrete levers
      to pull. Pick a provider from the menu, or search for a service.</p>
    </div>
    <div class="provider-grid">`;
  PROVIDERS.forEach(p => {
    const serviceCount = p.categories.reduce((n, c) => n + c.services.length, 0);
    html += `
      <a class="provider-card" href="#/${p.id}">
        <div class="pc-name">${p.name}</div>
        <div class="pc-meta">${p.tagline} · ${serviceCount} service${serviceCount !== 1 ? "s" : ""} indexed</div>
      </a>`;
  });
  html += `</div>`;
  contentEl.innerHTML = html;
  contentEl.focus();
}

function renderProviderOverview(p) {
  document.title = `${p.name} — CloudLedger`;
  let html = `
    <div class="breadcrumb">
      <a class="seg" href="#/">cloudledger</a><span class="sep">/</span><span class="seg current">${p.id}</span>
    </div>
    <h1 class="page-title">${p.name}</h1>
    <p class="page-summary">${p.tagline}. Expand the menu on the left to browse categories and services.</p>
    <div class="card-list">`;
  p.categories.forEach(c => {
    html += `<div class="card"><h4>${c.name}</h4><p>${c.services.map(s => s.name).join(" · ")}</p></div>`;
  });
  html += `</div>`;
  contentEl.innerHTML = html;
  contentEl.focus();
}

function renderService({ provider, category, service }) {
  document.title = `${service.name} — CloudLedger`;
  const html = `
    <div class="breadcrumb">
      <a class="seg" href="#/">cloudledger</a><span class="sep">/</span>
      <a class="seg" href="#/${provider.id}">${provider.id}</a><span class="sep">/</span>
      <span class="seg">${category.id}</span><span class="sep">/</span>
      <span class="seg current">${service.id}</span>
    </div>

    <h1 class="page-title">${service.name}</h1>
    <p class="page-summary">${service.summary}</p>

    <div class="tag-row">
      ${(service.tags || []).map(t => `<span class="tag-pill">${t}</span>`).join("")}
    </div>

    <div class="section">
      <div class="section-eyebrow">What it does</div>
      <p class="body-text">${service.whatItDoes}</p>
    </div>

    <div class="section">
      <div class="section-eyebrow bottlenecks">Common bottlenecks</div>
      <div class="card-list">
        ${service.bottlenecks.map(b => `
          <div class="card bottleneck">
            <h4>${b.title}</h4>
            <p>${b.detail}</p>
          </div>`).join("")}
      </div>
    </div>

    <div class="section">
      <div class="section-eyebrow">How to avoid them</div>
      <ul class="simple-list">
        ${service.howToAvoid.map(item => `<li>${item}</li>`).join("")}
      </ul>
    </div>

    <div class="section">
      <div class="section-eyebrow optimize">Cost optimization playbook</div>
      <div class="card-list">
        ${service.costOptimization.map(c => `
          <div class="card optimize">
            <h4>${c.title}</h4>
            <p>${c.detail}</p>
          </div>`).join("")}
      </div>
    </div>
  `;
  contentEl.innerHTML = html;
  contentEl.focus();
}

function renderNotFound(path) {
  contentEl.innerHTML = `
    <div class="breadcrumb"><a class="seg" href="#/">cloudledger</a></div>
    <h1 class="page-title">Not found</h1>
    <p class="empty-state">No entry for <code>${path}</code>. Use the menu or search to find a service.</p>
  `;
}

// -------------------- routing --------------------
function setActiveInTree(path) {
  document.querySelectorAll(".node-service.active").forEach(el => el.classList.remove("active"));
  if (!path) return;
  const el = treeEl.querySelector(`.node-service[data-path="${path}"]`);
  if (el) {
    el.classList.add("active");
    // expand ancestors
    let n = el;
    while (n && n !== treeEl) {
      if (n.classList.contains("node")) n.classList.remove("collapsed");
      n = n.parentElement.closest(".node") || n.parentElement;
    }
    el.scrollIntoView({ block: "nearest" });
  }
}

function route() {
  const hash = location.hash.replace(/^#\/?/, "");
  closeDrawer();

  if (!hash) {
    setActiveInTree(null);
    renderHome();
    return;
  }

  const parts = hash.split("/").filter(Boolean);

  if (parts.length === 1) {
    const p = PROVIDERS.find(pr => pr.id === parts[0]);
    if (p) { setActiveInTree(null); renderProviderOverview(p); return; }
    renderNotFound(hash);
    return;
  }

  if (parts.length === 3) {
    const key = parts.join("/");
    const entry = serviceIndex[key];
    if (entry) {
      setActiveInTree(key);
      renderService(entry);
      return;
    }
  }

  renderNotFound(hash);
}

window.addEventListener("hashchange", route);

// -------------------- search --------------------
searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim().toLowerCase();
  const providers = treeEl.querySelectorAll(".node-provider");

  if (!q) {
    treeEl.querySelectorAll(".hidden").forEach(el => el.classList.remove("hidden"));
    return;
  }

  providers.forEach(pNode => {
    let providerHasMatch = false;
    pNode.querySelectorAll(".node-category").forEach(cNode => {
      let categoryHasMatch = false;
      cNode.querySelectorAll(".node-service").forEach(sNode => {
        const match = sNode.dataset.searchText.includes(q);
        sNode.classList.toggle("hidden", !match);
        if (match) categoryHasMatch = true;
      });
      cNode.classList.toggle("hidden", !categoryHasMatch);
      cNode.classList.remove("collapsed");
      if (categoryHasMatch) providerHasMatch = true;
    });
    pNode.classList.toggle("hidden", !providerHasMatch);
    pNode.classList.remove("collapsed");
  });
});

// -------------------- mobile drawer --------------------
function openDrawer() {
  sidebar.classList.add("open");
  scrim.classList.add("show");
  hamburgerBtn.setAttribute("aria-expanded", "true");
}
function closeDrawer() {
  sidebar.classList.remove("open");
  scrim.classList.remove("show");
  hamburgerBtn.setAttribute("aria-expanded", "false");
}
hamburgerBtn.addEventListener("click", () => {
  sidebar.classList.contains("open") ? closeDrawer() : openDrawer();
});
scrim.addEventListener("click", closeDrawer);

// -------------------- init --------------------
buildTree();
route();
