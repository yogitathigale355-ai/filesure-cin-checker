(() => {
  "use strict";

  const CURRENT_YEAR = new Date().getFullYear();
  const MIN_YEAR = 1850;

 
  // Complete MCA State / UT / ROC code registry (48 codes, including Feb 2026 splits)
  const STATE_CODES = Object.freeze({
    AN: { name: "Andaman and Nicobar Islands" },
    AP: { name: "Andhra Pradesh" },
    AR: { name: "Arunachal Pradesh" },
    AS: { name: "Assam" },
    BR: { name: "Bihar" },
    CH: { name: "Chandigarh" },
    CT: { name: "Chhattisgarh" },
    DC: { name: "Delhi", note: "ROC Delhi-II (eff. 16 Feb 2026)" },
    DD: { name: "Daman and Diu" },
    DL: { name: "Delhi" },
    DN: { name: "Dadra and Nagar Haveli" },
    GA: { name: "Goa" },
    GJ: { name: "Gujarat" },
    HP: { name: "Himachal Pradesh" },
    HR: { name: "Haryana" },
    JH: { name: "Jharkhand" },
    JK: { name: "Jammu and Kashmir" },
    KA: { name: "Karnataka" },
    KL: { name: "Kerala" },
    LA: { name: "Ladakh", note: "Under ROC Jammu; older entities may use JK" },
    LD: { name: "Lakshadweep" },
    LH: { name: "Ladakh", note: "Alternate code in some MCA lists; older entities may use JK" },
    ME: { name: "Maharashtra", note: "ROC Nagpur (eff. 16 Feb 2026)" },
    MH: { name: "Maharashtra" },
    ML: { name: "Meghalaya" },
    MN: { name: "Manipur" },
    MP: { name: "Madhya Pradesh" },
    MR: { name: "Maharashtra", note: "ROC Mumbai-II, Navi Mumbai (eff. 16 Feb 2026)" },
    MZ: { name: "Mizoram" },
    NL: { name: "Nagaland" },
    OD: { name: "Odisha" },
    OR: { name: "Odisha", note: "Legacy code (newer: OD)" },
    PB: { name: "Punjab" },
    PN: { name: "Maharashtra", note: "ROC Pune" },
    PY: { name: "Puducherry" },
    RJ: { name: "Rajasthan" },
    SK: { name: "Sikkim", note: "Older companies may use WB" },
    TG: { name: "Telangana", note: "Legacy code (newer: TS)" },
    TN: { name: "Tamil Nadu" },
    TR: { name: "Tripura" },
    TS: { name: "Telangana" },
    TZ: { name: "Tamil Nadu", note: "ROC Coimbatore" },
    UP: { name: "Uttar Pradesh" },
    UR: { name: "Uttarakhand", note: "Legacy code (newer: UT)" },
    UT: { name: "Uttarakhand" },
    UW: { name: "Uttar Pradesh", note: "ROC UP-II, Noida (eff. 16 Feb 2026)" },
    WB: { name: "West Bengal" },
    WR: { name: "West Bengal", note: "ROC Kolkata-II (eff. 16 Feb 2026)" }
  });

  // MCA 3-letter Company Type codes (positions 13–15)
  const COMPANY_TYPES = Object.freeze({
    PTC: "Private Limited Company",
    PLC: "Public Limited Company",
    OPC: "One Person Company",
    NPL: "Not-for-Profit / Section 8 Company",
    FTC: "Private Subsidiary of a Foreign Company",
    FLC: "Financial Lease Company (Public) / Foreign Subsidiary (Public)",
    GOI: "Government of India Company",
    SGC: "State Government Company",
    GAP: "Public Company Limited by Guarantee",
    GAT: "Private Company Limited by Guarantee",
    ULL: "Public Company with Unlimited Liability",
    ULT: "Private Company with Unlimited Liability"
  });

  // Sample dataset showcasing valid CINs, LLPINs, Feb 2026 ROC codes, edge cases, and invalid entries
  const SAMPLE_DATA = [
    "L17110MH1973PLC019786",
    "L22210MH1995PLC084781",
    "L85110KA1981PLC013115",
    "U72900MH2016PTC281055",
    "U74999PN2021PTC199857",
    "u62011mr2026ptc001234",
    "U62011DC2026OPC004321",
    "U85300TS2022NPL098765",
    "U72200TG2014FTC012345",
    "U40100DL2008GOI176543",
    "U65990OD2019SGC031234",
    "AAB-5755",
    "aab9066",
    "L17110MH1973PLC019786",
    "",
    "X17110MH1973PLC019786",
    "U72900XX2020PTC123456",
    "U72900KA2029PTC123456",
    "U72900KA1820PTC123456",
    "U72900MH2020XYZ123456",
    "U72900MH2020PTC12345",
    "U72900MH2020PTC000000",
    "U72A00MH2020PTC12345A",
    "123-4567",
    "AA-12345",
    "U62011 KA 2023 PTC 123456",
    "27ABCDE1234F1Z5"
  ].join("\n");

  // State
  const state = {
    results: [],
    filter: "all",
    search: ""
  };

  // DOM refs
  const el = {
    input: document.getElementById("identifierInput"),
    lineCount: document.getElementById("lineCountBadge"),
    notice: document.getElementById("validationNotice"),
    validateBtn: document.getElementById("validateBtn"),
    loadSampleBtn: document.getElementById("loadSampleBtn"),
    clearBtn: document.getElementById("clearBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    emptyState: document.getElementById("emptyState"),
    resultsSection: document.getElementById("resultsSection"),
    statTotal: document.getElementById("statTotal"),
    statBreakdown: document.getElementById("statBreakdown"),
    statValid: document.getElementById("statValid"),
    statValidPct: document.getElementById("statValidPct"),
    statInvalid: document.getElementById("statInvalid"),
    statInvalidSub: document.getElementById("statInvalidSub"),
    filterTabs: document.getElementById("filterTabs"),
    countAll: document.getElementById("countAll"),
    countValid: document.getElementById("countValid"),
    countInvalid: document.getElementById("countInvalid"),
    searchInput: document.getElementById("searchInput"),
    resultsBody: document.getElementById("resultsBody"),
    noMatchesState: document.getElementById("noMatchesState"),
    mcaPill: document.getElementById("mcaPill"),
    footerYear: document.getElementById("footerYear"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  // Helpers
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function csvSafe(value) {
    let str = String(value ?? "");
    // Mitigate spreadsheet formula injection
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2400);
  }

  function showNotice(message) {
    el.notice.textContent = message;
    el.notice.hidden = false;
  }

  function hideNotice() {
    el.notice.hidden = true;
    el.notice.textContent = "";
  }

  function getNonEmptyLines(text) {
    return text
      .split(/\r\n|\r|\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  function updateLineCounter() {
    const count = getNonEmptyLines(el.input.value).length;
    el.lineCount.textContent = count === 1 ? "1 entry" : `${count} entries`;
  }

  // Core parser for a single trimmed non-empty line
  function parseIdentifier(rawTrimmed, index) {
    const upper = rawTrimmed.toUpperCase();
    const autoUppercased = rawTrimmed !== upper;

    const record = {
      index,
      raw: rawTrimmed,
      displayCode: upper,
      normalizedKey: upper,
      valid: false,
      entityType: "Unknown",
      listingCode: "",
      listingLabel: "",
      nicCode: "",
      stateCode: "",
      stateName: "",
      stateNote: "",
      stateInvalid: false,
      year: "",
      yearInvalid: false,
      companyTypeCode: "",
      companyTypeName: "",
      companyTypeInvalid: false,
      listingInvalid: false,
      regNumber: "",
      errors: [],
      warnings: [],
      autoUppercased,
      isDuplicate: false
    };

    // Flag unexpected internal whitespace
    if (/\s/.test(upper)) {
      record.errors.push(
        "Contains internal whitespace — remove spaces or tabs inside the identifier."
      );
      return record;
    }

    // Check LLPIN candidate: 7 chars (no hyphen) or 8 chars containing a hyphen
    const isLlpinCandidate =
      upper.length === 7 || (upper.length === 8 && upper.includes("-"));

    if (isLlpinCandidate) {
      return validateLlpin(record, upper);
    }

    // Check CIN candidate: 21 characters
    if (upper.length === 21) {
      return validateCin(record, upper);
    }

    // Helpful length & pattern diagnostics
    if (/^[A-Z]{5}\d{4}[A-Z]$/.test(upper)) {
      record.errors.push(
        "Length is 10 chars — looks like a PAN, not a CIN (21 chars) or LLPIN (7 chars)."
      );
    } else if (/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(upper)) {
      record.errors.push(
        "Length is 15 chars — looks like a GSTIN, not a CIN (21 chars) or LLPIN (7 chars)."
      );
    } else if (/^F\d{5}$/.test(upper)) {
      record.errors.push(
        "Length is 6 chars — looks like an FCRN (Foreign Company). Only CIN and LLPIN are validated here."
      );
    } else if (upper.length === 20 || upper.length === 22) {
      record.errors.push(
        `Wrong length (${upper.length} chars) — expected 21 characters for a CIN (check for a missing or extra character).`
      );
    } else {
      record.errors.push(
        `Wrong length (${upper.length} chars) — expected 21 characters for a CIN or 7 alphanumeric chars (e.g., AAA-1234) for an LLPIN.`
      );
    }

    return record;
  }

  function validateLlpin(record, upper) {
    record.entityType = "LLP (LLPIN)";

    const hyphenCount = (upper.match(/-/g) || []).length;
    if (hyphenCount > 1) {
      record.errors.push(
        "Too many hyphens — LLPIN allows at most one hyphen (expected AAA-1234 or AAA1234)."
      );
      return record;
    }

    if (hyphenCount === 1 && upper.indexOf("-") !== 3) {
      record.errors.push(
        `Hyphen in wrong position (index ${upper.indexOf("-") + 1}) — expected AAA-1234.`
      );
      return record;
    }

    const compact = upper.replace("-", "");
    if (compact.length !== 7) {
      record.errors.push(
        `Wrong LLPIN length (${compact.length} alphanumeric chars) — expected 3 letters followed by 4 digits (e.g., AAA-1234).`
      );
      return record;
    }

    const prefix = compact.slice(0, 3);
    const digits = compact.slice(3, 7);

    if (!/^[A-Z]{3}$/.test(prefix)) {
      record.errors.push(
        `Invalid LLPIN prefix '${prefix}' — first 3 characters must be letters (A–Z).`
      );
    }

    if (!/^\d{4}$/.test(digits)) {
      record.errors.push(
        `Invalid LLPIN serial '${digits}' — last 4 characters must be digits (0–9).`
      );
    } else if (digits === "0000") {
      record.errors.push("Invalid LLPIN serial '0000' — cannot be all zeros.");
    }

    // Format consistently as AAA-1234 when valid or properly shaped
    record.displayCode = `${prefix}-${digits}`;
    record.normalizedKey = compact;
    record.valid = record.errors.length === 0;
    return record;
  }

  function validateCin(record, upper) {
    record.entityType = "Company (CIN)";

    if (!/^[A-Z0-9]{21}$/.test(upper)) {
      record.errors.push(
        "Contains non-alphanumeric characters — a CIN may only contain letters (A–Z) and digits (0–9)."
      );
    }

    const listingChar = upper.slice(0, 1);
    const nicCode = upper.slice(1, 6);
    const stateCode = upper.slice(6, 8);
    const yearStr = upper.slice(8, 12);
    const companyTypeCode = upper.slice(12, 15);
    const regNumber = upper.slice(15, 21);

    // 1. Listing Status
    record.listingCode = listingChar;
    if (listingChar === "L") {
      record.listingLabel = "Listed (L)";
    } else if (listingChar === "U") {
      record.listingLabel = "Unlisted (U)";
    } else {
      record.listingInvalid = true;
      record.listingLabel = listingChar;
      record.errors.push(
        `Invalid listing character '${listingChar}' at position 1 (must be L or U).`
      );
    }

    // 2. Industry / NIC Code
    record.nicCode = nicCode;
    if (!/^\d{5}$/.test(nicCode)) {
      record.errors.push(
        `Invalid industry (NIC) code '${nicCode}' at positions 2–6 (must be 5 digits).`
      );
    }

    // 3. State / UT / ROC Code
    record.stateCode = stateCode;
    if (!/^[A-Z]{2}$/.test(stateCode)) {
      record.stateInvalid = true;
      record.errors.push(
        `Invalid state/ROC code '${stateCode}' at positions 7–8 (must be 2 letters).`
      );
    } else if (Object.prototype.hasOwnProperty.call(STATE_CODES, stateCode)) {
      record.stateName = STATE_CODES[stateCode].name;
      record.stateNote = STATE_CODES[stateCode].note || "";
    } else {
      record.stateInvalid = true;
      record.errors.push(
        `Invalid state/ROC code '${stateCode}' at positions 7–8 (not a recognized MCA code).`
      );
    }

    // 4. Year of Incorporation
    record.year = yearStr;
    if (!/^\d{4}$/.test(yearStr)) {
      record.yearInvalid = true;
      record.errors.push(
        `Invalid incorporation year '${yearStr}' at positions 9–12 (must be 4 digits).`
      );
    } else {
      const yearNum = Number(yearStr);
      if (yearNum > CURRENT_YEAR) {
        record.yearInvalid = true;
        record.errors.push(
          `Future incorporation year ${yearNum} (must be ${MIN_YEAR}–${CURRENT_YEAR}).`
        );
      } else if (yearNum < MIN_YEAR) {
        record.yearInvalid = true;
        record.errors.push(
          `Unrealistic incorporation year ${yearNum} (must be ${MIN_YEAR}–${CURRENT_YEAR}).`
        );
      }
    }

    // 5. Company Type Code
    record.companyTypeCode = companyTypeCode;
    if (!/^[A-Z]{3}$/.test(companyTypeCode)) {
      record.companyTypeInvalid = true;
      record.errors.push(
        `Invalid company type code '${companyTypeCode}' at positions 13–15 (must be 3 letters).`
      );
    } else if (Object.prototype.hasOwnProperty.call(COMPANY_TYPES, companyTypeCode)) {
      record.companyTypeName = COMPANY_TYPES[companyTypeCode];
    } else {
      record.companyTypeInvalid = true;
      record.errors.push(
        `Invalid company type code '${companyTypeCode}' at positions 13–15 (not a recognized MCA type).`
      );
    }

    // 6. ROC Registration Number
    record.regNumber = regNumber;
    if (!/^\d{6}$/.test(regNumber)) {
      record.errors.push(
        `Invalid registration number '${regNumber}' at positions 16–21 (must be 6 digits).`
      );
    } else if (regNumber === "000000") {
      record.errors.push(
        "Invalid registration number '000000' at positions 16–21 (cannot be all zeros)."
      );
    }

    record.valid = record.errors.length === 0;

    // Cross-field advisory warning (does not invalidate syntax)
    if (record.valid && listingChar === "L" && companyTypeCode === "PTC") {
      record.warnings.push(
        "Listed (L) with Private Limited (PTC) is unusual — verify if debt-listed."
      );
    }

    return record;
  }

  function runValidation() {
    hideNotice();
    const lines = getNonEmptyLines(el.input.value);
    updateLineCounter();

    if (lines.length === 0) {
      showNotice("Please paste at least one CIN or LLPIN, or click Load Sample Data.");
      el.input.focus();
      return;
    }

    const seen = new Set();
    const results = lines.map((line, i) => {
      const parsed = parseIdentifier(line, i + 1);
      if (seen.has(parsed.normalizedKey)) {
        parsed.isDuplicate = true;
      } else {
        seen.add(parsed.normalizedKey);
      }
      return parsed;
    });

    state.results = results;
    renderSummary();
    renderTable();

    el.emptyState.hidden = true;
    el.resultsSection.hidden = false;
  }

  function getFilteredResults() {
    const query = state.search.trim().toLowerCase();

    return state.results.filter((row) => {
      if (state.filter === "valid" && !row.valid) return false;
      if (state.filter === "invalid" && row.valid) return false;

      if (!query) return true;

      const haystack = [
        row.displayCode,
        row.raw,
        row.entityType,
        row.listingLabel,
        row.stateCode,
        row.stateName,
        row.stateNote,
        row.year,
        row.companyTypeCode,
        row.companyTypeName,
        row.nicCode,
        row.regNumber,
        row.errors.join(" ")
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }

  function renderSummary() {
    const total = state.results.length;
    let validCount = 0;
    let companyCount = 0;
    let llpCount = 0;

    for (const r of state.results) {
      if (r.valid) validCount++;
      if (r.entityType === "Company (CIN)") companyCount++;
      if (r.entityType === "LLP (LLPIN)") llpCount++;
    }

    const invalidCount = total - validCount;
    const pct = total > 0 ? Math.round((validCount / total) * 100) : 0;

    el.statTotal.textContent = total.toLocaleString("en-IN");
    el.statBreakdown.textContent = `${companyCount} ${companyCount === 1 ? "Company" : "Companies"} · ${llpCount} ${llpCount === 1 ? "LLP" : "LLPs"}`;
    el.statValid.textContent = validCount.toLocaleString("en-IN");
    el.statValidPct.textContent = `${pct}% pass rate`;
    el.statInvalid.textContent = invalidCount.toLocaleString("en-IN");
    el.statInvalidSub.textContent = invalidCount === 0 ? "All clean" : "Need review";

    el.countAll.textContent = total.toLocaleString("en-IN");
    el.countValid.textContent = validCount.toLocaleString("en-IN");
    el.countInvalid.textContent = invalidCount.toLocaleString("en-IN");
  }

  function renderTable() {
    const rows = getFilteredResults();

    if (rows.length === 0) {
      el.resultsBody.innerHTML = "";
      el.noMatchesState.hidden = false;
      return;
    }

    el.noMatchesState.hidden = true;

    const copyIconSvg =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" stroke-width="2"/>' +
      "</svg>";

    const html = rows
      .map((r) => {
        const statusBadge = r.valid
          ? '<span class="badge badge-valid"><span class="badge-dot"></span>Valid</span>'
          : '<span class="badge badge-invalid"><span class="badge-dot"></span>Invalid</span>';

        let entityBadge = '<span class="badge badge-unknown">Unknown</span>';
        if (r.entityType === "Company (CIN)") {
          entityBadge = '<span class="badge badge-company">Company (CIN)</span>';
        } else if (r.entityType === "LLP (LLPIN)") {
          entityBadge = '<span class="badge badge-llp">LLP (LLPIN)</span>';
        }

        // Listing cell
        let listingHtml = '<span class="cell-na">—</span>';
        if (r.listingLabel) {
          listingHtml = r.listingInvalid
            ? `<span class="cell-bad">${escapeHtml(r.listingLabel)}</span>`
            : escapeHtml(r.listingLabel);
        }

        // State cell
        let stateHtml = '<span class="cell-na">—</span>';
        if (r.stateCode) {
          if (r.stateInvalid) {
            stateHtml = `<span class="mono-tag mono-tag-bad">${escapeHtml(r.stateCode)}</span><span class="cell-bad">Unknown</span>`;
          } else {
            stateHtml = `<span class="mono-tag">${escapeHtml(r.stateCode)}</span>${escapeHtml(r.stateName)}`;
            if (r.stateNote) {
              stateHtml += `<span class="sub-detail">${escapeHtml(r.stateNote)}</span>`;
            }
          }
        }

        // Year cell
        let yearHtml = '<span class="cell-na">—</span>';
        if (r.year) {
          yearHtml = r.yearInvalid
            ? `<span class="cell-bad">${escapeHtml(r.year)}</span>`
            : escapeHtml(r.year);
        }

        // Company Type cell
        let typeHtml = '<span class="cell-na">—</span>';
        if (r.companyTypeCode) {
          if (r.companyTypeInvalid) {
            typeHtml = `<span class="mono-tag mono-tag-bad">${escapeHtml(r.companyTypeCode)}</span><span class="cell-bad">Unknown</span>`;
          } else {
            typeHtml = `<span class="mono-tag">${escapeHtml(r.companyTypeCode)}</span>${escapeHtml(r.companyTypeName)}`;
          }
        }

        // Extra metadata under identifier
        const metaParts = [];
        if (r.nicCode && /^\d{5}$/.test(r.nicCode)) {
          metaParts.push(`NIC: <span class="meta-mono">${escapeHtml(r.nicCode)}</span>`);
        }
        if (r.regNumber && /^\d{6}$/.test(r.regNumber)) {
          metaParts.push(`Reg#: <span class="meta-mono">${escapeHtml(r.regNumber)}</span>`);
        }
        if (r.autoUppercased) {
          metaParts.push('<span class="mini-pill pill-norm">Auto-uppercased</span>');
        }
        if (r.isDuplicate) {
          metaParts.push('<span class="mini-pill pill-dup">Duplicate</span>');
        }

        const metaHtml = metaParts.length
          ? `<div class="code-meta">${metaParts.join("")}</div>`
          : "";

        const errorsHtml = r.errors.length
          ? `<ul class="error-list">${r.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>`
          : "";

        const warningsHtml = r.warnings.length
          ? r.warnings.map((w) => `<div class="warning-note">${escapeHtml(w)}</div>`).join("")
          : "";

        return `
          <tr class="${r.valid ? "row-valid" : "row-invalid"}">
            <td class="col-idx" data-label="#">${r.index}</td>
            <td class="col-code" data-label="Identifier" data-index="${r.index}">
              <div class="code-line">
                <span class="code-value">${escapeHtml(r.displayCode)}</span>
                <button type="button" class="copy-btn" data-copy="${escapeHtml(r.displayCode)}" title="Copy identifier" aria-label="Copy ${escapeHtml(r.displayCode)}">
                  ${copyIconSvg}
                </button>
              </div>
              ${metaHtml}
              ${errorsHtml}
              ${warningsHtml}
            </td>
            <td class="col-status" data-label="Status">${statusBadge}</td>
            <td class="col-entity" data-label="Entity Type">${entityBadge}</td>
            <td class="col-listing" data-label="Listing">${listingHtml}</td>
            <td class="col-state" data-label="State / UT">${stateHtml}</td>
            <td class="col-year" data-label="Year">${yearHtml}</td>
            <td class="col-type" data-label="Company Type">${typeHtml}</td>
          </tr>
        `;
      })
      .join("");

    el.resultsBody.innerHTML = html;
  }

  function exportCsv() {
    const rows = getFilteredResults();
    if (rows.length === 0) {
      showToast("No rows available to export.");
      return;
    }

    const headers = [
      "Line",
      "Input",
      "Normalized Code",
      "Status",
      "Entity Type",
      "Listing Status",
      "NIC Code",
      "State/ROC Code",
      "State / UT",
      "ROC / Code Note",
      "Year of Incorporation",
      "Company Type Code",
      "Company Type",
      "Registration Number",
      "Duplicate",
      "Issues / Notes"
    ];

    const csvLines = [headers.map(csvSafe).join(",")];

    for (const r of rows) {
      const notes = [...r.errors, ...r.warnings].join(" | ");
      csvLines.push(
        [
          r.index,
          r.raw,
          r.displayCode,
          r.valid ? "Valid" : "Invalid",
          r.entityType,
          r.listingLabel || "",
          r.nicCode || "",
          r.stateCode || "",
          r.stateName || "",
          r.stateNote || "",
          r.year || "",
          r.companyTypeCode || "",
          r.companyTypeName || "",
          r.regNumber || "",
          r.isDuplicate ? "Yes" : "No",
          notes
        ]
          .map(csvSafe)
          .join(",")
      );
    }

    // Add UTF-8 BOM for clean Excel display
    const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
      type: "text/csv;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const suffix = state.filter === "all" ? "" : `-${state.filter}`;
    const link = document.createElement("a");
    link.href = url;
    link.download = `filesure-cin-llpin-report${suffix}-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast(`Exported ${rows.length} ${rows.length === 1 ? "row" : "rows"} to CSV.`);
  }

  function clearAll() {
    el.input.value = "";
    state.results = [];
    state.filter = "all";
    state.search = "";
    el.searchInput.value = "";
    hideNotice();
    updateLineCounter();
    setActiveTab("all");
    el.resultsBody.innerHTML = "";
    el.resultsSection.hidden = true;
    el.emptyState.hidden = false;
    el.input.focus();
  }

  function setActiveTab(filter) {
    state.filter = filter;
    const tabs = el.filterTabs.querySelectorAll(".tab");
    tabs.forEach((btn) => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
  }

  // Event listeners
  el.input.addEventListener("input", () => {
    updateLineCounter();
    if (!el.notice.hidden) hideNotice();
  });

  // Auto-run smoothly right after pasting a list
  el.input.addEventListener("paste", () => {
    setTimeout(() => {
      updateLineCounter();
      if (getNonEmptyLines(el.input.value).length > 0) {
        runValidation();
      }
    }, 0);
  });

  el.input.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      runValidation();
    }
  });

  el.validateBtn.addEventListener("click", runValidation);

  el.loadSampleBtn.addEventListener("click", () => {
    el.input.value = SAMPLE_DATA;
    state.filter = "all";
    state.search = "";
    el.searchInput.value = "";
    setActiveTab("all");
    runValidation();
    showToast("Sample CINs, LLPINs, and invalid cases loaded.");
  });

  el.clearBtn.addEventListener("click", clearAll);
  el.exportCsvBtn.addEventListener("click", exportCsv);

  el.filterTabs.addEventListener("click", (event) => {
    const tab = event.target.closest(".tab");
    if (!tab) return;
    setActiveTab(tab.dataset.filter);
    renderTable();
  });

  let searchDebounce = null;
  el.searchInput.addEventListener("input", (event) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const val = event.target.value;
    searchDebounce = setTimeout(() => {
      state.search = val;
      renderTable();
    }, 100);
  });

  // Event-delegated copy buttons (handles 100+ / 1,000+ rows cleanly)
  el.resultsBody.addEventListener("click", async (event) => {
    const btn = event.target.closest(".copy-btn");
    if (!btn) return;
    const text = btn.dataset.copy || "";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      temp.remove();
    }
    btn.classList.add("copied");
    const prevHtml = btn.innerHTML;
    btn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="m5 12 4.5 4.5L19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      "</svg>";
    showToast(`Copied ${text}`);
    setTimeout(() => {
      btn.classList.remove("copied");
      btn.innerHTML = prevHtml;
    }, 1400);
  });

  // Init dynamic year labels
  el.mcaPill.textContent = `MCA ${CURRENT_YEAR} Format Ready`;
  el.footerYear.textContent = `© ${CURRENT_YEAR} FileSure`;
  updateLineCounter();
})();