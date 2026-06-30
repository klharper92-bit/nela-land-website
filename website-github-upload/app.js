const lots = window.landListings || [];

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const grid = document.querySelector("#lot-grid");
const search = document.querySelector("#search");
const budget = document.querySelector("#budget");
const parish = document.querySelector("#parish");
const subdivision = document.querySelector("#subdivision");
const status = document.querySelector("#status");
const contactLot = document.querySelector("#contact-lot");
const contactForm = document.querySelector("form");

function statusClass(status) {
  return status.toLowerCase().replace(/\s+/g, "-");
}

function lotCard(lot) {
  const mapTarget = lot.mapPdf || lot.image || lot.google;
  const title = lot.displayTitle || `${lot.county} - ${lot.name}`;
  const statusSlug = statusClass(lot.status);
  const metaItems =
    lot.details || [
      `${lot.acres} acres`,
      lot.subdivision,
      lot.zoning,
      lot.location,
    ];
  const imageMarkup = lot.image
    ? `<a class="map-image-link" href="${mapTarget}" target="_blank" rel="noopener" aria-label="Open ${lot.mapLabel} for ${lot.name}">
        <img src="${lot.image}" alt="${lot.mapLabel} for ${lot.name}" />
      </a>`
    : `<span>${lot.mapLabel}</span>`;
  const mapPdfMarkup = lot.mapPdf
    ? `<a href="${lot.mapPdf}" target="_blank" rel="noopener">Plat Map PDF</a>`
    : "";
  const extraPdfMarkup = lot.extraPdfs?.length
    ? lot.extraPdfs
        .map(
          (document) =>
            `<a href="${document.href}" target="_blank" rel="noopener">${document.label}</a>`,
        )
        .join("")
    : "";
  const pdfMarkup = lot.restrictionPdf
    ? `<a href="${lot.restrictionPdf}" target="_blank" rel="noopener">${lot.restrictionLabel || "Restrictions PDF"}</a>`
    : `<span class="disabled-action">PDF Coming Soon</span>`;
  const restrictionsMarkup = lot.restrictions?.length
    ? `<div>
          <strong class="restriction-title">Restrictions and notes</strong>
          <ul class="restrictions">
            ${lot.restrictions.map((item) => `<li>${item}</li>`).join("")}
          </ul>
        </div>`
    : "";

  return `
    <article class="lot-card ${statusSlug}">
      <div class="lot-media" aria-label="${lot.mapLabel} for ${lot.name}">
        ${imageMarkup}
        <span class="status ${statusSlug}">${lot.status}</span>
      </div>
      <div class="lot-body">
        <div class="lot-title">
          <h3>${title}</h3>
          <span class="price">${lot.priceLabel || formatter.format(lot.price)}</span>
        </div>
        <div class="meta">
          ${metaItems.map((item) => `<span>${item}</span>`).join("")}
        </div>
        ${restrictionsMarkup}
        <div class="lot-actions">
          <a href="${lot.google}" target="_blank" rel="noopener">Google Location</a>
          ${mapPdfMarkup}
          ${extraPdfMarkup}
          ${pdfMarkup}
          <a href="#contact" data-lot="${lot.name}">Ask About Lot</a>
        </div>
      </div>
    </article>
  `;
}

function uniqueValues(key) {
  return [...new Set(lots.map((lot) => lot[key]).filter(Boolean))].sort();
}

function hydrateSubdivisionOptions() {
  subdivision.innerHTML =
    `<option value="all">Any subdivision</option>` +
    uniqueValues("subdivision")
      .map((item) => `<option value="${item}">${item}</option>`)
      .join("");
}

function hydrateParishOptions() {
  parish.innerHTML =
    `<option value="all">Any parish</option>` +
    uniqueValues("county")
      .map((item) => `<option value="${item}">${item}</option>`)
      .join("");
}

function updateStats() {
  const prices = lots.map((lot) => lot.price).filter((price) => price > 0);
  const acres = lots.map((lot) => lot.acres).filter((acreage) => acreage > 0);
  document.querySelector("#available-count").textContent = lots.filter(
    (lot) => lot.status === "Available",
  ).length;
  document.querySelector("#price-range").textContent = prices.length
    ? `${formatter.format(Math.min(...prices))} - ${formatter.format(Math.max(...prices))}`
    : "Call for pricing";
  document.querySelector("#acre-range").textContent = acres.length
    ? `${Math.min(...acres)} - ${Math.max(...acres)} acres`
    : "See listings";
}

function render() {
  const term = search.value.trim().toLowerCase();
  const maxPrice = budget.value === "all" ? Infinity : Number(budget.value);
  const selectedParish = parish.value;
  const selectedSubdivision = subdivision.value;
  const selectedStatus = status.value;

  const filtered = lots.filter((lot) => {
    const searchable =
      `${lot.name} ${lot.location} ${lot.use} ${lot.zoning} ${lot.county} ${lot.state} ${lot.subdivision} ${(lot.details || []).join(" ")}`.toLowerCase();
    return (
      searchable.includes(term) &&
      lot.price <= maxPrice &&
      (selectedParish === "all" || lot.county === selectedParish) &&
      (selectedSubdivision === "all" || lot.subdivision === selectedSubdivision) &&
      (selectedStatus === "all" || lot.status === selectedStatus)
    );
  });

  grid.innerHTML = filtered.length
    ? filtered.map(lotCard).join("")
    : `<p class="empty">No lots match this search.</p>`;
}

function hydrateContactOptions() {
  contactLot.innerHTML = lots
    .map((lot) => `<option value="${lot.name}">${lot.name}</option>`)
    .join("");
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-lot]");
  if (!target) return;
  contactLot.value = target.dataset.lot;
});

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(contactForm);
  const lot = data.get("lot") || "";
  const name = data.get("name") || "";
  const phone = data.get("phone") || "";
  const message = data.get("message") || "";
  const subject = encodeURIComponent(`Land inquiry - ${lot}`);
  const body = encodeURIComponent(
    [`Name: ${name}`, `Phone: ${phone}`, `Interested lot: ${lot}`, "", message].join("\n"),
  );

  window.location.href = `mailto:klharper92@gmail.com?subject=${subject}&body=${body}`;
});

[search, budget, parish, subdivision, status].forEach((control) => {
  control.addEventListener("input", render);
  control.addEventListener("change", render);
});

hydrateSubdivisionOptions();
hydrateParishOptions();
updateStats();
hydrateContactOptions();
render();
