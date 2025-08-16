// MGC Pricing — Vanilla JS (v3)
// - Prefilled defaults for prices, labour, material formulas (per Work Type)
// - "Default" + "Hidden" hints next to inputs
// - Row-level hidden quantity preview in Areas
// - Fix: no full re-render on every keystroke; keep typing fluid
// - PNG/PDF export, sticky header/first column, autosave

const STORAGE_KEY = "mgc-pricing-vanilla-v3";

const MATERIAL_KEYS = [
  "giChannel","puttyPack","wallFiller20L","gypsumScrews1000","hiltyScrew","wallPlug","rivetScrewBox","lChannel"
];

const WORK_TYPES = {
  slabCeiling: "Gypsum Ceiling — Slab",
  heightRoofCeiling: "Gypsum Ceiling — Height Roof",
  partitionSingle: "Gypsum Partition — Single",
  partitionDouble: "Gypsum Partition — Double",
};

function makeDefaultMaterialFormulas() {
  return {
    giChannel:        { label: "GI Channel (piece)",          formulaType: "per_sqft",   coeff: 0.30,  wastePct: 5, rounding: "none", packSize: 1 },
    puttyPack:        { label: "Putty Pack",                   formulaType: "per_sqft",   coeff: 0.020, wastePct: 5, rounding: "ceil", packSize: 1 },
    wallFiller20L:    { label: "Wall Filler (20L)",            formulaType: "per_sqft",   coeff: 0.004, wastePct: 5, rounding: "ceil", packSize: 1 },
    gypsumScrews1000: { label: "Gypsum Screws (1000 pcs)",     formulaType: "per_sqft",   coeff: 0.0016, wastePct: 5, rounding: "ceil", packSize: 1 },
    hiltyScrew:       { label: "Hilty Screw (piece)",          formulaType: "perimeter_ft", coeff: 1.0, wastePct: 5, rounding: "ceil", packSize: 1 },
    wallPlug:         { label: "Wall Plug (piece)",            formulaType: "perimeter_ft", coeff: 1.0, wastePct: 5, rounding: "ceil", packSize: 1 },
    rivetScrewBox:    { label: "Rivet Screws (boxes)",         formulaType: "per_sqft",   coeff: 0.0008, wastePct: 5, rounding: "ceil", packSize: 1 },
    lChannel:         { label: "L Channel",                    formulaType: "perimeter_ft", coeff: 0.30, wastePct: 5, rounding: "ceil", packSize: 1 },
  };
}

function makeDefaultWorkTypes() {
  // Customize per type (ceilings/partitions)
  const slab = makeDefaultMaterialFormulas();
  const height = makeDefaultMaterialFormulas();
  height.giChannel.coeff = 0.36;
  height.puttyPack.coeff = 0.022;
  height.wallFiller20L.coeff = 0.0045;
  height.gypsumScrews1000.coeff = 0.0018;
  height.lChannel.coeff = 0.34;

  const partSingle = makeDefaultMaterialFormulas();
  partSingle.giChannel.coeff = 0.50;
  partSingle.puttyPack.coeff = 0.015;
  partSingle.wallFiller20L.coeff = 0.0030;
  partSingle.gypsumScrews1000.coeff = 0.0010;
  partSingle.lChannel.coeff = 0.40;
  partSingle.hiltyScrew.coeff = 1.2;
  partSingle.wallPlug.coeff = 1.2;

  const partDouble = makeDefaultMaterialFormulas();
  partDouble.giChannel.coeff = 0.80;
  partDouble.puttyPack.coeff = 0.020;
  partDouble.wallFiller20L.coeff = 0.0040;
  partDouble.gypsumScrews1000.coeff = 0.0016;
  partDouble.lChannel.coeff = 0.50;
  partDouble.hiltyScrew.coeff = 1.4;
  partDouble.wallPlug.coeff = 1.4;

  return {
    slabCeiling: {
      label: WORK_TYPES.slabCeiling,
      labour: { gypsumPerSqft: 220, puttyPerSqft: 45 },
      materialFormulas: slab,
    },
    heightRoofCeiling: {
      label: WORK_TYPES.heightRoofCeiling,
      labour: { gypsumPerSqft: 260, puttyPerSqft: 50 },
      materialFormulas: height,
    },
    partitionSingle: {
      label: WORK_TYPES.partitionSingle,
      labour: { gypsumPerSqft: 180, puttyPerSqft: 35 },
      materialFormulas: partSingle,
    },
    partitionDouble: {
      label: WORK_TYPES.partitionDouble,
      labour: { gypsumPerSqft: 320, puttyPerSqft: 60 },
      materialFormulas: partDouble,
    },
  };
}

const defaultState = {
  ui: { previewType: "slabCeiling" },
  theme: { primary: "#5b7cfa", bg: "#0b1020", card: "#0f1428", text: "#e6e8ef", muted: "#9aa4c0", border: "#1e2442" },
  projectName: "My Project",
  unitPrices: {
    gypsumBoard: 4200,
    giChannel: 1100,
    puttyPack: 2500,
    wallFiller20L: 7800,
    gypsumScrews1000: 6500,
    hiltyScrew: 35,
    wallPlug: 20,
    rivetScrewBox: 3200,
    lChannel: 900,
  },
  board: { sqftPerBoard: 32, wastePct: 5, rounding: "ceil" },
  workTypes: makeDefaultWorkTypes(),
  transportCfg: { autoTrips: true, capacityBoardsPerTrip: 45 },
  productivity: { autoDays: true, sqftPerTeamPerDay: 350, numGypsumTeams: 1, numPuttyTeams: 1 },
  tax: { taxPct: 12, applyOn: "grandBeforeTax" },
  project: { transportPerTrip: 6500, transportTrips: 0, dailyExpenses: 7500, days: 0, otherCosts: 10000, profitMarginPct: 15 },
  areas: [blankArea("Hall", "slabCeiling", 1200, 140), blankArea("Bed 1", "slabCeiling", 380, 80)],
};

const defaults = JSON.parse(JSON.stringify(defaultState));

function blankArea(name="", type="slabCeiling", sqft=0, perim=0) {
  return { id: crypto.randomUUID(), areaName: name, workType: type, teamName: "", notes: "", sqft, perimeterFt: perim, itemCount: 0 };
}

let state = loadState() || JSON.parse(JSON.stringify(defaultState));

// ---------- Utilities ----------
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
const toNum = (v) => Number(v || 0);
const fmt = (n) => isNaN(n) ? "0" : Number(n).toLocaleString();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const ts = new Date();
    $("#save-indicator").textContent = "Saved " + ts.toLocaleTimeString();
  } catch (e) {
    console.error("Save failed", e);
    $("#save-indicator").textContent = "Save failed (storage full?)";
  }
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn("No saved state");
    return null;
  }
}
function setByPath(obj, path, value) {
  const parts = path.split(".");
  let ref = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (!(k in ref)) ref[k] = {};
    ref = ref[k];
  }
  ref[parts[parts.length - 1]] = value;
}
function getByPath(obj, path) {
  const parts = path.split(".");
  let ref = obj;
  for (let k of parts) {
    if (ref == null) return undefined;
    ref = ref[k];
  }
  return ref;
}
function applyTheme() {
  const r = document.documentElement;
  const t = state.theme || {};
  r.style.setProperty("--bg", t.bg || "#0b1020");
  r.style.setProperty("--card", t.card || "#0f1428");
  r.style.setProperty("--text", t.text || "#e6e8ef");
  r.style.setProperty("--muted", t.muted || "#9aa4c0");
  r.style.setProperty("--border", t.border || "#1e2442");
  r.style.setProperty("--primary", t.primary || "#5b7cfa");
  r.style.setProperty("--primary-ghost", (t.primary || "#5b7cfa") + "1a");
}

// Waste + rounding helper
function withWasteAndRounding(raw, wastePct, rounding, packSize=0) {
  let q = toNum(raw) * (1 + toNum(wastePct) / 100);
  if (rounding === "ceil") {
    if (toNum(packSize) > 0) return Math.ceil(q / toNum(packSize)) * toNum(packSize);
    return Math.ceil(q);
  }
  return q;
}

function calcBoards(sqft) {
  const rawBoards = toNum(sqft) / toNum(state.board.sqftPerBoard || 32);
  return withWasteAndRounding(rawBoards, state.board.wastePct, state.board.rounding, 1);
}

function qtyFromFormula(rule, ctx) {
  const c = toNum(rule.coeff);
  switch (rule.formulaType) {
    case "per_sqft": return toNum(ctx.sqft) * c;
    case "per_board": return toNum(ctx.boards) * c;
    case "perimeter_ft": return toNum(ctx.perimeterFt) * c;
    case "per_area_fixed": return toNum(ctx.areas) * c;
    default: return 0;
  }
}

function computeMaterialQtysUsing(rules, ctx) {
  const out = {};
  for (const key of MATERIAL_KEYS) {
    const rule = rules[key];
    const raw = qtyFromFormula(rule, ctx);
    out[key] = withWasteAndRounding(raw, rule.wastePct, rule.rounding, rule.packSize);
  }
  return out;
}

// ---------- Rendering ----------

function bindInputs() {
  // Generic data-model binder + default hints
  $$("[data-model]").forEach((el) => {
    const path = el.getAttribute("data-model");
    // Init value
    if (el.type === "checkbox") {
      el.checked = !!getByPath(state, path);
    } else {
      const v = getByPath(state, path);
      if (el.tagName === "SELECT") el.value = v ?? "";
      else el.value = v ?? "";
    }
    // Hint placeholder
    const hint = document.querySelector(`.hint[data-hint-for="${path}"]`);
    if (hint) {
      const dval = getByPath(defaults, path);
      hint.textContent = makeHintText(path, dval, null); // null until we compute agg
    }
    // Change handler — refresh (no full rebuild)
    const handler = () => {
      let val;
      if (el.type === "checkbox") val = el.checked;
      else if (el.type === "number") val = el.value === "" ? "" : el.value;
      else val = el.value;
      setByPath(state, path, val);
      if (path.startsWith("theme.")) applyTheme();
      if (path.startsWith("ui.previewType")) renderDerivedMultipliers();
      refreshOutputs();
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
  });
}

function renderAreas() {
  const body = $("#areas-body");
  body.innerHTML = "";
  state.areas.forEach((a, idx) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="sticky-col">
        <div class="input-wrap">
          <input class="input" data-path="areas.${a.id}.areaName" value="${a.areaName || ""}" />
          <div class="ghost" data-ghost="${a.id}"></div>
        </div>
      </td>
      <td>
        <select class="input" data-path="areas.${a.id}.workType">
          <option value="slabCeiling">${WORK_TYPES.slabCeiling}</option>
          <option value="heightRoofCeiling">${WORK_TYPES.heightRoofCeiling}</option>
          <option value="partitionSingle">${WORK_TYPES.partitionSingle}</option>
          <option value="partitionDouble">${WORK_TYPES.partitionDouble}</option>
        </select>
      </td>
      <td><input class="input" data-path="areas.${a.id}.teamName" value="${a.teamName || ""}" /></td>
      <td><input class="input" data-path="areas.${a.id}.notes" value="${a.notes || ""}" /></td>
      <td class="right"><input class="input right" type="number" step="any" data-path="areas.${a.id}.sqft" value="${a.sqft || 0}" /></td>
      <td class="right"><input class="input right" type="number" step="any" data-path="areas.${a.id}.perimeterFt" value="${a.perimeterFt || 0}" /></td>
      <td class="right"><input class="input right" type="number" step="any" data-path="areas.${a.id}.itemCount" value="${a.itemCount || 0}" /></td>
      <td class="area-actions"><button class="icon-btn danger">Remove</button></td>
    `;
    // Set select value
    const sel = tr.querySelector(`select[data-path="areas.${a.id}.workType"]`);
    sel.value = a.workType || "slabCeiling";

    // Inputs listeners — update state & refresh outputs only
    $$("input, select", tr).forEach((el) => {
      const p = el.getAttribute("data-path");
      const onChg = () => {
        const key = p.split(".").slice(-1)[0];
        let v = el.type === "number" ? (el.value === "" ? "" : el.value) : (el.type === "checkbox" ? el.checked : el.value);
        // Find area by id
        const idx = state.areas.findIndex(x => `areas.${x.id}.${key}` === p);
        const area = state.areas.find(x => `areas.${x.id}.${key}` === p) || state.areas.find(x => x.id === a.id);
        if (area) area[key] = v;
        refreshOutputs(); // no structural rebuild
      };
      el.addEventListener("input", onChg);
      el.addEventListener("change", onChg);
    });

    // Remove
    $("button", tr).addEventListener("click", () => {
      state.areas = state.areas.filter((x) => x.id !== a.id);
      renderAreas(); // rebuild rows
      refreshOutputs();
    });

    body.appendChild(tr);
  });
  updateAreaGhosts(); // initial ghost render
}

function renderWorkTypeEditors() {
  const wrap = $("#worktype-editors");
  wrap.innerHTML = "";
  for (const [key, wt] of Object.entries(state.workTypes)) {
    const div = document.createElement("div");
    div.className = "card";
    div.style.marginBottom = "12px";
    div.innerHTML = `
      <div class="row between vcenter">
        <b>${wt.label}</b>
      </div>
      <div class="grid-3">
        <div>
          <div class="tiny muted">Per-SqFt Labour for this type</div>
          <label class="field"><span>Gypsum Labour</span><input class="input right" type="number" step="any" data-f="labour.gypsumPerSqft" /></label>
          <label class="field"><span>Putty Labour</span><input class="input right" type="number" step="any" data-f="labour.puttyPerSqft" /></label>
          <div class="tiny muted">Comment: Set 0 if not applicable for this type.</div>
        </div>
        <div class="colspan2">
          <div class="tiny muted">Material Rules — choose basis & coeff; waste/rounding/pack apply after.</div>
          <div data-mrules></div>
        </div>
      </div>
    `;
    // Bind labour
    const labGy = div.querySelector('[data-f="labour.gypsumPerSqft"]');
    const labPu = div.querySelector('[data-f="labour.puttyPerSqft"]');
    labGy.value = wt.labour.gypsumPerSqft;
    labPu.value = wt.labour.puttyPerSqft;
    labGy.addEventListener("input", () => { wt.labour.gypsumPerSqft = labGy.value; refreshOutputs(); });
    labPu.addEventListener("input", () => { wt.labour.puttyPerSqft = labPu.value; refreshOutputs(); });

    // Material rules editor
    const mrWrap = div.querySelector("[data-mrules]");
    for (const [mkey, rule] of Object.entries(wt.materialFormulas)) {
      const row = document.createElement("div");
      row.className = "card";
      row.style.margin = "8px 0";
      const sqft = toNum(state.board.sqftPerBoard || 32);
      const perSqftEq = rule.formulaType === "per_sqft" ? toNum(rule.coeff) : rule.formulaType === "per_board" ? toNum(rule.coeff) / sqft : 0;
      row.innerHTML = `
        <div class="row between vcenter">
          <div><b>${rule.label || mkey}</b> <span class="tiny muted">≈ ${perSqftEq} / SqFt (base)</span></div>
        </div>
        <div class="grid-3">
          <label class="field"><span>Formula Type</span>
            <select class="input" data-f="formulaType">
              <option value="per_sqft">Per SqFt</option>
              <option value="per_board">Per Board</option>
              <option value="perimeter_ft">Per Perimeter Ft</option>
              <option value="per_area_fixed">Per Area (fixed)</option>
            </select>
          </label>
          <label class="field"><span class="coeff-label">Coeff</span><input class="input right" type="number" step="any" data-f="coeff" /></label>
          <label class="field"><span>Waste %</span><input class="input right" type="number" step="any" data-f="wastePct" /></label>
          <label class="field"><span>Rounding</span>
            <select class="input" data-f="rounding">
              <option value="none">None</option>
              <option value="ceil">Round Up</option>
            </select>
          </label>
          <label class="field"><span>Pack Size</span><input class="input right" type="number" step="any" data-f="packSize" /></label>
        </div>
        <div class="tiny muted">Comment: If sold in boxes, set Pack Size + Round Up.</div>
      `;
      // Bind existing values
      row.querySelector('[data-f="formulaType"]').value = rule.formulaType;
      row.querySelector('[data-f="coeff"]').value = rule.coeff;
      row.querySelector('[data-f="wastePct"]').value = rule.wastePct;
      row.querySelector('[data-f="rounding"]').value = rule.rounding;
      row.querySelector('[data-f="packSize"]').value = rule.packSize;

      const coeffLabel = row.querySelector(".coeff-label");
      const updateCoeffLabel = () => {
        const t = row.querySelector('[data-f="formulaType"]').value;
        coeffLabel.textContent = t === "per_sqft" ? "Coeff (per SqFt)" : t === "per_board" ? "Coeff (per Board)" : t === "perimeter_ft" ? "Coeff (per Ft)" : "Coeff (per Area)";
      };
      updateCoeffLabel();

      $$("[data-f]", row).forEach((el) => {
        el.addEventListener("input", () => {
          const f = el.getAttribute("data-f");
          wt.materialFormulas[mkey][f] = el.tagName === "SELECT" ? el.value : el.value;
          updateCoeffLabel();
          refreshOutputs();
        });
      });

      mrWrap.appendChild(row);
    }

    wrap.appendChild(div);
  });
}

function renderDerivedMultipliers() {
  const tkey = state.ui.previewType || "slabCeiling";
  const rules = state.workTypes[tkey].materialFormulas;
  const s = toNum(state.board.sqftPerBoard || 32);
  const d = {};
  for (const k of MATERIAL_KEYS) {
    const rule = rules[k];
    if (rule.formulaType === "per_sqft") d[k] = toNum(rule.coeff);
    else if (rule.formulaType === "per_board") d[k] = toNum(rule.coeff) / (s || 1);
    else d[k] = 0;
  }
  $("#d_giChannel").textContent = d.giChannel || 0;
  $("#d_puttyPack").textContent = d.puttyPack || 0;
  $("#d_wallFiller20L").textContent = d.wallFiller20L || 0;
  $("#d_gypsumScrews1000").textContent = d.gypsumScrews1000 || 0;
  $("#d_hiltyScrew").textContent = d.hiltyScrew || 0;
  $("#d_wallPlug").textContent = d.wallPlug || 0;
  $("#d_rivetScrewBox").textContent = d.rivetScrewBox || 0;
  $("#d_lChannel").textContent = d.lChannel || 0;
}

function computeAggregate() {
  let sumSqft = 0;
  let sumPerimeterFt = 0;
  let countAreas = state.areas.length;
  let sumBoards = 0;
  const qtyTotals = { giChannel:0, puttyPack:0, wallFiller20L:0, gypsumScrews1000:0, hiltyScrew:0, wallPlug:0, rivetScrewBox:0, lChannel:0 };
  let materialCost = 0;
  let labourCost = 0;

  state.areas.forEach((a) => {
    const sqft = toNum(a.sqft);
    const perimeterFt = toNum(a.perimeterFt);
    const boards = calcBoards(sqft);
    const wt = state.workTypes[a.workType] || state.workTypes.slabCeiling;
    const qty = computeMaterialQtysUsing(wt.materialFormulas, { sqft, boards, perimeterFt, areas: 1 });

    sumSqft += sqft;
    sumPerimeterFt += perimeterFt;
    sumBoards += boards;

    const matCostA = boards * toNum(state.unitPrices.gypsumBoard) + MATERIAL_KEYS.reduce((acc, k) => acc + toNum(qty[k]) * toNum(state.unitPrices[k]), 0);
    const labCostA = sqft * (toNum(wt.labour.gypsumPerSqft) + toNum(wt.labour.puttyPerSqft));

    materialCost += matCostA;
    labourCost += labCostA;

    // sum qtys
    for (const k of MATERIAL_KEYS) qtyTotals[k] += toNum(qty[k]);
  });

  // Auto trips/days
  const trips = state.transportCfg.autoTrips && toNum(state.transportCfg.capacityBoardsPerTrip) > 0
    ? Math.ceil(toNum(sumBoards) / toNum(state.transportCfg.capacityBoardsPerTrip))
    : toNum(state.project.transportTrips);
  const days = state.productivity.autoDays && toNum(state.productivity.sqftPerTeamPerDay) > 0
    ? Math.ceil(toNum(sumSqft) / (toNum(state.productivity.sqftPerTeamPerDay) * Math.max(1, toNum(state.productivity.numGypsumTeams) + toNum(state.productivity.numPuttyTeams))))
    : toNum(state.project.days);

  // Reflect auto labels/disable
  $("#trips-label").textContent = state.transportCfg.autoTrips ? "Trips (auto)" : "Trips (manual)";
  $("#days-label").textContent = state.productivity.autoDays ? "Days (auto)" : "Days (manual)";
  $("#trips-input").disabled = !!state.transportCfg.autoTrips;
  $("#days-input").disabled = !!state.productivity.autoDays;
  if (state.transportCfg.autoTrips) $("#trips-input").value = trips;
  if (state.productivity.autoDays) $("#days-input").value = days;

  const transportCost = toNum(state.project.transportPerTrip) * trips;
  const dailyCost = toNum(state.project.dailyExpenses) * days;
  const otherCosts = toNum(state.project.otherCosts);

  const subtotal = materialCost + labourCost + transportCost + dailyCost + otherCosts;
  const profit = subtotal * (toNum(state.project.profitMarginPct) / 100);
  const preTax = subtotal + profit;
  const taxBase = state.tax.applyOn === "grandBeforeTax" ? preTax : subtotal;
  const taxAmt = toNum(state.tax.taxPct) > 0 ? taxBase * (toNum(state.tax.taxPct) / 100) : 0;
  const grandTotal = preTax + taxAmt;

  return { sumSqft, sumPerimeterFt, countAreas, boards: sumBoards, qty: qtyTotals, materialCost, labourCost, transportCost, dailyCost, otherCosts, subtotal, profit, taxAmt, grandTotal, trips, days };
}

function renderKPIs(agg) {
  $("#k_total_sqft").textContent = fmt(agg.sumSqft) + " sq.ft";
  $("#k_boards").textContent = fmt(agg.boards);
  $("#k_material_cost").textContent = "Rs. " + fmt(agg.materialCost);
  $("#k_labour_cost").textContent = "Rs. " + fmt(agg.labourCost);
  $("#k_trans_daily").textContent = "Rs. " + fmt(agg.transportCost + agg.dailyCost);
  $("#k_other_costs").textContent = "Rs. " + fmt(agg.otherCosts);
  $("#k_subtotal").textContent = "Rs. " + fmt(agg.subtotal);
  $("#k_profit").textContent = "Rs. " + fmt(agg.profit);
  $("#k_tax").textContent = "Rs. " + fmt(agg.taxAmt);
  $("#k_grand").textContent = "Rs. " + fmt(agg.grandTotal);
}

function renderAreaBreakdown() {
  const body = $("#area-breakdown-body");
  body.innerHTML = "";
  state.areas.forEach((a) => {
    const sqft = toNum(a.sqft);
    const perimeterFt = toNum(a.perimeterFt);
    const boards = calcBoards(sqft);
    const wt = state.workTypes[a.workType] || state.workTypes.slabCeiling;
    const qty = computeMaterialQtysUsing(wt.materialFormulas, { sqft, boards, perimeterFt, areas: 1 });
    const materialsCost = boards * toNum(state.unitPrices.gypsumBoard) + Object.entries(qty).reduce((acc, [k, v]) => acc + toNum(v) * toNum(state.unitPrices[k]), 0);
    const labourCost = sqft * (toNum(wt.labour.gypsumPerSqft) + toNum(wt.labour.puttyPerSqft));
    const total = materialsCost + labourCost;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="sticky-col">${a.areaName || "—"}</td>
      <td>${WORK_TYPES[a.workType] || "—"}</td>
      <td>${a.teamName || "—"}</td>
      <td>${a.notes || ""}</td>
      <td class="right">${fmt(sqft)}</td>
      <td class="right">${fmt(boards)}</td>
      <td class="right">${fmt(materialsCost)}</td>
      <td class="right">${fmt(labourCost)}</td>
      <td class="right"><b>${fmt(total)}</b></td>
    `;
    body.appendChild(tr);
  });
}

function renderPurchaseList(agg) {
  const body = $("#purchase-list-body");
  body.innerHTML = "";
  const rows = [
    { label: `Gypsum Board (${state.board.sqftPerBoard} SqFt each)`, qty: agg.boards, unit: state.unitPrices.gypsumBoard },
    { label: "GI Channel (piece)", qty: agg.qty.giChannel, unit: state.unitPrices.giChannel },
    { label: "Putty Pack", qty: agg.qty.puttyPack, unit: state.unitPrices.puttyPack },
    { label: "Wall Filler (20L)", qty: agg.qty.wallFiller20L, unit: state.unitPrices.wallFiller20L },
    { label: "Gypsum Screws (1000 pcs)", qty: agg.qty.gypsumScrews1000, unit: state.unitPrices.gypsumScrews1000 },
    { label: "Hilty Screw (piece)", qty: agg.qty.hiltyScrew, unit: state.unitPrices.hiltyScrew },
    { label: "Wall Plug (piece)", qty: agg.qty.wallPlug, unit: state.unitPrices.wallPlug },
    { label: "Rivet Screws (boxes)", qty: agg.qty.rivetScrewBox, unit: state.unitPrices.rivetScrewBox },
    { label: "L Channel", qty: agg.qty.lChannel, unit: state.unitPrices.lChannel },
  ];
  rows.forEach(r => {
    const tr = document.createElement("tr");
    const total = toNum(r.qty) * toNum(r.unit);
    tr.innerHTML = `
      <td class="sticky-col">${r.label}</td>
      <td class="right">${toNum(r.qty).toFixed(2)}</td>
      <td class="right">${fmt(r.unit)}</td>
      <td class="right">${fmt(total)}</td>
    `;
    body.appendChild(tr);
  });
}

// ---------- Hints & Ghosts ----------
function makeHintText(path, defaultVal, agg) {
  const showNum = (x) => (x === "" || x === null || x === undefined) ? "—" : (typeof x === "number" ? fmt(x) : String(x));
  let hidden = "";
  if (agg) {
    if (path.startsWith("unitPrices.")) {
      const k = path.split(".")[1];
      if (k === "gypsumBoard") hidden = `Hidden: ${fmt(agg.boards)} boards`;
      else if (k in agg.qty) hidden = `Hidden: ${toNum(agg.qty[k]).toFixed(2)} qty`;
    } else if (path === "board.sqftPerBoard") hidden = `Hidden: ${fmt(agg.boards)} boards now`;
    else if (path === "board.wastePct") hidden = `Hidden: affects boards & materials`;
    else if (path === "project.transportPerTrip") hidden = `Hidden: Trips x ${fmt(agg.trips)} = Rs. ${fmt(agg.transportCost)}`;
    else if (path === "project.transportTrips") hidden = `Hidden: Rs. ${fmt(agg.transportCost)} total`;
    else if (path === "project.dailyExpenses") hidden = `Hidden: Days x ${fmt(agg.days)} = Rs. ${fmt(agg.dailyCost)}`;
    else if (path === "project.days") hidden = `Hidden: Rs. ${fmt(agg.dailyCost)} total`;
    else if (path === "project.otherCosts") hidden = `Hidden: included in subtotal`;
    else if (path === "project.profitMarginPct") hidden = `Hidden: Profit Rs. ${fmt(agg.profit)}`;
    else if (path === "tax.taxPct") hidden = `Hidden: Rs. ${fmt(agg.taxAmt)} on ${state.tax.applyOn === "grandBeforeTax" ? "grand-before-tax" : "subtotal"}`;
    else if (path === "transportCfg.capacityBoardsPerTrip") hidden = `Hidden: Trips ≈ ${fmt(agg.trips)}`;
    else if (path === "productivity.sqftPerTeamPerDay") hidden = `Hidden: Days ≈ ${fmt(agg.days)}`;
  }
  return `Default: ${showNum(defaultVal)}${hidden ? " · " + hidden : ""}`;
}

function updateDefaultHints(agg) {
  $$("[data-model]").forEach((el) => {
    const path = el.getAttribute("data-model");
    const hint = document.querySelector(`.hint[data-hint-for="${path}"]`);
    if (hint) {
      const dval = getByPath(defaults, path);
      hint.textContent = makeHintText(path, dval, agg);
    }
  });
}

function updateAreaGhosts() {
  state.areas.forEach((a) => {
    const sqft = toNum(a.sqft);
    const boards = calcBoards(sqft);
    const perim = toNum(a.perimeterFt);
    const wt = state.workTypes[a.workType] || state.workTypes.slabCeiling;
    const qty = computeMaterialQtysUsing(wt.materialFormulas, { sqft, boards, perimeterFt: perim, areas: 1 });
    const g = document.querySelector(`.ghost[data-ghost="${a.id}"]`);
    if (g) {
      g.innerHTML = `Boards <b>${fmt(boards)}</b> • GI <b>${toNum(qty.giChannel).toFixed(2)}</b> • Screws(1000) <b>${toNum(qty.gypsumScrews1000).toFixed(3)} box</b> • Putty <b>${toNum(qty.puttyPack).toFixed(2)}</b> • L <b>${toNum(qty.lChannel).toFixed(2)}</b>`;
    }
  });
}

// ---------- Export ----------
async function exportPNG() {
  const node = document.getElementById("export-root");
  const canvas = await html2canvas(node, { scale: 2, useCORS: true });
  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = (state.projectName || "mgc-pricing") + ".png";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function exportPDF() {
  const node = document.getElementById("export-root");
  const canvas = await html2canvas(node, { scale: 2, useCORS: true });
  const imgData = canvas.toDataURL("image/png");
  const pdf = new window.jspdf.jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgWidth = pageWidth;
  const imgHeight = canvas.height * (imgWidth / canvas.width);

  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    pdf.addPage();
    position = heightLeft - imgHeight;
    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
  }

  pdf.save((state.projectName || "mgc-pricing") + ".pdf");
}

// ---------- Main refresh (no structural rebuild) ----------
function refreshOutputs() {
  applyTheme();
  renderDerivedMultipliers();
  const agg = computeAggregate();
  renderKPIs(agg);
  renderAreaBreakdown();
  renderPurchaseList(agg);
  updateDefaultHints(agg);
  updateAreaGhosts();
}

// ---------- Initial render (structure) ----------
function render() {
  renderAreas();
  renderWorkTypeEditors();
  refreshOutputs();
}

// ---------- Event wiring ----------
window.addEventListener("DOMContentLoaded", () => {
  // Initial structure + bind static data-model inputs
  bindInputs();
  render();

  // Add area
  $("#add-area").addEventListener("click", () => {
    state.areas.push(blankArea("New Area", "slabCeiling", 0, 0));
    renderAreas();     // structure for rows
    refreshOutputs();  // recalc & hints
  });

  // Formula setup modal
  const modal = $("#setup-modal");
  $("#open-setup").addEventListener("click", () => modal.classList.remove("hidden"));
  $$("[data-close]", modal).forEach(el => el.addEventListener("click", () => modal.classList.add("hidden")));

  // Clear storage
  $("#clear-storage").addEventListener("click", () => {
    if (confirm("Clear all saved data?")) {
      localStorage.removeItem(STORAGE_KEY);
      state = JSON.parse(JSON.stringify(defaultState));
      // Reset static inputs to defaults
      $$("[data-model]").forEach((el) => {
        const path = el.getAttribute("data-model");
        const v = getByPath(state, path);
        if (el.type === "checkbox") el.checked = !!v;
        else if (el.tagName === "SELECT") el.value = v ?? "";
        else el.value = v ?? "";
      });
      renderAreas();
      renderWorkTypeEditors();
      refreshOutputs();
      saveState();
    }
  });

  // Export
  $("#export-png").addEventListener("click", exportPNG);
  $("#export-pdf").addEventListener("click", exportPDF);

  // Autosave every second
  setInterval(saveState, 1000);
  window.addEventListener("beforeunload", saveState);
});
