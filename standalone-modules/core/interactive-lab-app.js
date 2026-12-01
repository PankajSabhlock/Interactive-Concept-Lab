(() => {
  const D = window.LabData;
  const fmtC = D.fmtC;
  const fmtD = D.fmtD;
  const fmtK = D.fmtK;

  const S = {
    dim: "finance",
    mod: "compound-interest",
    mode: "learn",
    compare: false,
    play: false,
    speed: 1,
    query: "",
    preset: "",
    params: {},
    rt: null,
    vizModule: "",
    vizHandle: null,
    chartPrefs: {},
  };

  const E = {
    ht: document.getElementById("ht"),
    hd: document.getElementById("hd"),
    mt: document.getElementById("mt"),
    md: document.getElementById("md"),
    diff: document.getElementById("diff"),
    modeTag: document.getElementById("modeTag"),
    statusTag: document.getElementById("statusTag"),
    cmp: document.getElementById("cmp"),
    bnr: document.getElementById("bnr"),
    dims: document.getElementById("dims"),
    mods: document.getElementById("mods"),
    viz: document.getElementById("viz"),
    metrics: document.getElementById("metrics"),
    storyGrid: document.getElementById("storyGrid"),
    why: document.getElementById("why"),
    try: document.getElementById("try"),
    speeds: document.getElementById("speeds"),
    presets: document.getElementById("presets"),
    controls: document.getElementById("controls"),
    play: document.getElementById("play"),
    search: document.getElementById("search"),
    step: document.getElementById("step"),
    reset: document.getElementById("reset"),
  };

  const ChartUI = (window.LabChartUI = window.LabChartUI || createChartUI());

  function createChartUI() {
    function esc(value) {
      return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function tipAttrs(payload) {
      return `data-chart-tip="${esc(encodeURIComponent(JSON.stringify(payload)))}"`;
    }

    function normalizeHex(color) {
      if (!color) return "#edf3f1";
      const value = String(color).trim();
      const short = value.match(/^#([0-9a-f]{3})$/i);
      if (short) {
        return `#${short[1]
          .split("")
          .map((ch) => ch + ch)
          .join("")
          .toLowerCase()}`;
      }
      const full = value.match(/^#([0-9a-f]{6})$/i);
      if (full) return `#${full[1].toLowerCase()}`;
      const rgb = value.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i);
      if (rgb) {
        const toHex = (part) => Number(part).toString(16).padStart(2, "0");
        return `#${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}`;
      }
      return "#edf3f1";
    }

    function rgbaFromHex(hex, alpha = 1) {
      const value = normalizeHex(hex).slice(1);
      const r = parseInt(value.slice(0, 2), 16);
      const g = parseInt(value.slice(2, 4), 16);
      const b = parseInt(value.slice(4, 6), 16);
      return `rgba(${r},${g},${b},${alpha})`;
    }

    function legend(items) {
      return `<div class="chartChrome">
        <div class="chartLegend" data-chart-legend>
          ${items
            .map(
              (item) => `<span class="chartLegendItem" data-chart-series-row="${esc(item.id)}">
                <button type="button" class="chartLegendItemBtn" data-chart-series-toggle="${esc(item.id)}" data-chart-series-label="${esc(item.label)}" title="Hide or show ${esc(item.label)}">
                  <span class="chartLegendSwatch ${item.kind ? `chartLegendSwatch--${item.kind}` : ""}" style="--legend-swatch:${normalizeHex(item.color)}"></span>
                  <span>${esc(item.label)}</span>
                </button>
                <input type="color" class="chartSeriesColor" data-chart-series-color="${esc(item.id)}" data-chart-series-label="${esc(item.label)}" value="${normalizeHex(item.color)}" title="Change color for ${esc(item.label)}" aria-label="Change color for ${esc(item.label)}">
              </span>`
            )
            .join("")}
        </div>
        <div class="chartLegendControls">
          <button type="button" class="chartLegendBtn" data-chart-legend-toggle>Hide legend</button>
        </div>
      </div>`;
    }

    function seriesStyle(chartKey, seriesId, defaults = {}) {
      const pref = getSeriesPrefs(chartKey, seriesId, defaults);
      return {
        visible: pref.visible !== false,
        hex: pref.color,
        color: defaults.alpha == null ? pref.color : rgbaFromHex(pref.color, defaults.alpha),
      };
    }

    return { esc, tipAttrs, legend, normalizeHex, rgbaFromHex, seriesStyle };
  }

  function getChartPrefs(id) {
    if (!S.chartPrefs[id]) {
      S.chartPrefs[id] = { legendVisible: true, series: {} };
    }
    return S.chartPrefs[id];
  }

  function getSeriesPrefs(chartKey, seriesId, defaults = {}) {
    const chartPrefs = getChartPrefs(chartKey);
    if (!chartPrefs.series[seriesId]) {
      chartPrefs.series[seriesId] = {
        visible: defaults.visible !== false,
        color: ChartUI.normalizeHex(defaults.color || "#edf3f1"),
      };
    }
    if (!chartPrefs.series[seriesId].color) {
      chartPrefs.series[seriesId].color = ChartUI.normalizeHex(defaults.color || "#edf3f1");
    }
    return chartPrefs.series[seriesId];
  }

  function compoundTip(point) {
    return {
      kicker: `Month ${point.month}`,
      title: "Compound growth checkpoint",
      rows: [
        { label: "Balance", value: fmtC(point.balance) },
        { label: "Contributed", value: fmtC(point.contributed) },
        { label: "Growth", value: fmtC(point.interest) },
      ],
      footer: point.month === 0 ? "This is all starting capital." : "Growth is the gap between total balance and cash contributed so far.",
    };
  }

  function compRender(s) {
    const chartKey = "compound-interest";
    const w = 1000;
    const h = 360;
    const maxY = Math.max(...s.series.map((p) => p.balance), 1);
    const vis = s.series.slice(0, s.step + 1);
    const cur = vis[vis.length - 1];
    const balanceStyle = ChartUI.seriesStyle(chartKey, "balance", { color: "#6be6ff" });
    const contributedStyle = ChartUI.seriesStyle(chartKey, "contributed", { color: "#ffd166" });
    const markerStyle = ChartUI.seriesStyle(chartKey, "marker", { color: "#ff8d66" });

    function toX(point) {
      return (point.month / Math.max(s.totalSteps, 1)) * w;
    }

    function toY(value) {
      return h - (value / maxY) * h;
    }

    function path(items, accessor) {
      return items
        .map((point, idx) => `${idx ? "L" : "M"} ${toX(point).toFixed(2)} ${toY(accessor(point)).toFixed(2)}`)
        .join(" ");
    }

    return `<div class="viz" data-chart-key="${chartKey}">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--cyan)">Finance lab</div>
          <div class="vizTitle">Compound growth curve</div>
        </div>
        <div class="soft note" style="max-width:280px">
          ${S.mode === "learn" ? "Guided pace with milestone focus" : "Full-speed free exploration"}
          <br><span class="muted">Projected months: ${s.totalSteps}</span>
        </div>
        ${ChartUI.legend([
          { id: "balance", label: "Account value", color: "#6be6ff", kind: "line" },
          { id: "contributed", label: "Total contributed", color: "#ffd166", kind: "line" },
          { id: "marker", label: "Active month", color: "#ff8d66", kind: "dot" },
        ])}
      </div>
      <svg viewBox="0 0 1000 400">
        ${[0, 1, 2, 3, 4].map((i) => `<line x1="0" y1="${(h / 4) * i}" x2="${w}" y2="${(h / 4) * i}" stroke="rgba(255,255,255,.08)" />`).join("")}
        ${balanceStyle.visible ? `<path d="${path(s.series, (point) => point.balance)}" fill="none" stroke="${ChartUI.rgbaFromHex(balanceStyle.hex, 0.16)}" stroke-dasharray="6 8" stroke-width="2" />
        <path d="${path(vis, (point) => point.balance)}" fill="none" stroke="${balanceStyle.color}" stroke-width="4" />` : ""}
        ${contributedStyle.visible ? `<path d="${path(s.series, (point) => point.contributed)}" fill="none" stroke="${ChartUI.rgbaFromHex(contributedStyle.hex, 0.7)}" stroke-width="2.5" />` : ""}
        ${markerStyle.visible ? `<line x1="${toX(cur)}" y1="0" x2="${toX(cur)}" y2="${h}" stroke="${ChartUI.rgbaFromHex(markerStyle.hex, 0.35)}" stroke-dasharray="4 8" />
        <circle cx="${toX(cur)}" cy="${toY(cur.balance)}" r="8" fill="${markerStyle.color}" stroke="#fff" stroke-width="2" ${ChartUI.tipAttrs(compoundTip(cur))} />` : ""}
        ${balanceStyle.visible
          ? vis
          .map(
            (point) => `<circle
              cx="${toX(point)}"
              cy="${toY(point.balance)}"
              r="9"
              fill="transparent"
              pointer-events="all"
              ${ChartUI.tipAttrs(compoundTip(point))}
            />`
          )
          .join("")
          : ""}
      </svg>
      <div class="notes">
        <div class="soft note"><b>Blue</b> shows account value, while <b>gold</b> tracks total cash contributed.</div>
        <div class="soft note">Hover any point to separate balance, contributions, and pure compounding gain at that exact month.</div>
        <div class="soft note">${S.compare ? "Compare mode is active at the shell level and ready for finance overlays." : "Enable compare to prepare this finance stage for overlay scenarios."}</div>
      </div>
    </div>`;
  }

  function regRender(s) {
    const chartKey = "linear-regression";
    const w = 1000;
    const h = 360;
    const x0 = -6;
    const x1 = 6;
    const y0 = -10;
    const y1 = 12;
    const loss =
      s.lossHistory.length > 0
        ? s.lossHistory
            .map((value, idx, arr) => `${idx ? "L" : "M"} ${((idx / Math.max(arr.length - 1, 1)) * 180).toFixed(1)} ${(70 - (value / Math.max(...arr, 0.0001)) * 70).toFixed(1)}`)
            .join(" ")
        : "";

    function sx(x) {
      return ((x - x0) / (x1 - x0)) * w;
    }

    function sy(y) {
      return h - ((y - y0) / (y1 - y0)) * h;
    }

    const line = `M ${sx(x0).toFixed(2)} ${sy(s.slope * x0 + s.intercept).toFixed(2)} L ${sx(x1).toFixed(2)} ${sy(s.slope * x1 + s.intercept).toFixed(2)}`;
    const pointsStyle = ChartUI.seriesStyle(chartKey, "points", { color: "#83f0c8" });
    const modelStyle = ChartUI.seriesStyle(chartKey, "model", { color: "#6be6ff" });
    const residualStyle = ChartUI.seriesStyle(chartKey, "residual", { color: "#ff8d66" });

    return `<div class="viz" data-chart-key="${chartKey}">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--mint)">Machine learning</div>
          <div class="vizTitle">Gradient descent on a live scatterplot</div>
        </div>
        <div class="soft note" style="max-width:280px">
          ${S.mode === "learn" ? "Residual lines visible for interpretation" : "Free-fit exploration mode"}
          <br><span class="muted">Epoch ${s.epoch}/${s.totalEpochs}</span>
        </div>
        ${ChartUI.legend([
          { id: "points", label: "Observed data", color: "#83f0c8", kind: "dot" },
          { id: "model", label: "Model line", color: "#6be6ff", kind: "line" },
          { id: "residual", label: "Residual", color: "#ff8d66", kind: "line" },
        ])}
      </div>
      <svg viewBox="0 0 1000 360">
        ${[0, 1, 2, 3, 4, 5]
          .map(
            (i) => `<line x1="${(w / 5) * i}" y1="0" x2="${(w / 5) * i}" y2="${h}" stroke="rgba(255,255,255,.08)" />
              <line x1="0" y1="${(h / 5) * i}" x2="${w}" y2="${(h / 5) * i}" stroke="rgba(255,255,255,.08)" />`
          )
          .join("")}
        ${pointsStyle.visible
          ? s.points
          .map((point, idx) => {
            const predicted = s.slope * point.x + s.intercept;
            const residual = point.y - predicted;
            return `${S.mode === "learn" && residualStyle.visible ? `<line x1="${sx(point.x)}" y1="${sy(point.y)}" x2="${sx(point.x)}" y2="${sy(predicted)}" stroke="${ChartUI.rgbaFromHex(residualStyle.hex, 0.35)}" stroke-dasharray="4 6" />` : ""}
              <circle cx="${sx(point.x)}" cy="${sy(point.y)}" r="5" fill="${pointsStyle.color}" />
              <circle
                cx="${sx(point.x)}"
                cy="${sy(point.y)}"
                r="10"
                fill="transparent"
                pointer-events="all"
                ${ChartUI.tipAttrs({
                  kicker: `Point ${idx + 1}`,
                  title: "Observed value vs model prediction",
                  rows: [
                    { label: "Observed y", value: fmtD(point.y, 2) },
                    { label: "Predicted y", value: fmtD(predicted, 2) },
                    { label: "Residual", value: fmtD(residual, 2) },
                  ],
                  footer: "Residual is the vertical miss between the point and the current fit line.",
                })}
              />`;
          })
          .join("")
          : ""}
        ${modelStyle.visible ? `<path d="${line}" fill="none" stroke="${modelStyle.color}" stroke-width="4" />` : ""}
      </svg>
      <div class="notes" style="grid-template-columns:1.5fr 1fr">
        <div class="soft note">The cyan line is the model. In learn mode, coral dashed residuals show how far each point still sits from the current fit.</div>
        <div class="soft note">
          <b>Loss trend</b>
          <svg viewBox="0 0 180 70" style="height:70px;margin-top:8px">
            <path d="${loss}" fill="none" stroke="#ffd166" stroke-width="3" />
          </svg>
          <div class="muted" style="margin-top:8px">${S.compare ? "Compare mode is reserved for future side-by-side model fits." : "This sparkline tracks mean squared error over training."}</div>
        </div>
      </div>
    </div>`;
  }

  function kmRender(s) {
    const chartKey = "k-means";
    const w = 1000;
    const h = 360;
    const x0 = -6;
    const x1 = 6;
    const y0 = -5;
    const y1 = 5;
    const counts = s.points.reduce((acc, point) => {
      acc[point.assignedCluster] = (acc[point.assignedCluster] || 0) + 1;
      return acc;
    }, {});
    const trend =
      s.inertiaHistory.length > 0
        ? s.inertiaHistory
            .map((value, idx, arr) => `${idx ? "L" : "M"} ${((idx / Math.max(arr.length - 1, 1)) * 180).toFixed(1)} ${(70 - (value / Math.max(...arr, 1)) * 70).toFixed(1)}`)
            .join(" ")
        : "";

    function sx(x) {
      return ((x - x0) / (x1 - x0)) * w;
    }

    function sy(y) {
      return h - ((y - y0) / (y1 - y0)) * h;
    }
    const sampleStyle = ChartUI.seriesStyle(chartKey, "samples", { color: "#8dc7c1" });
    const centroidStyle = ChartUI.seriesStyle(chartKey, "centroids", { color: "#ff8d66" });

    return `<div class="viz" data-chart-key="${chartKey}">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--coral)">Machine learning</div>
          <div class="vizTitle">Centroid motion and cluster assignment</div>
        </div>
        <div class="soft note" style="max-width:280px">
          ${S.mode === "learn" ? "Cluster reassignment emphasized" : "Rapid scenario exploration"}
          <br><span class="muted">Iteration ${s.iteration}/${s.totalIterations}</span>
        </div>
        ${ChartUI.legend([
          { id: "samples", label: "Assigned sample", color: "#8dc7c1", kind: "dot" },
          { id: "centroids", label: "Centroid", color: "#ff8d66", kind: "cross" },
        ])}
      </div>
      <svg viewBox="0 0 1000 360">
        ${[0, 1, 2, 3, 4, 5]
          .map(
            (i) => `<line x1="${(w / 5) * i}" y1="0" x2="${(w / 5) * i}" y2="${h}" stroke="rgba(255,255,255,.08)" />
              <line x1="0" y1="${(h / 5) * i}" x2="${w}" y2="${(h / 5) * i}" stroke="rgba(255,255,255,.08)" />`
          )
          .join("")}
        ${sampleStyle.visible
          ? s.points
          .map(
            (point) => `<circle cx="${sx(point.x)}" cy="${sy(point.y)}" r="5" fill="${sampleStyle.color}" />
              <circle
                cx="${sx(point.x)}"
                cy="${sy(point.y)}"
                r="10"
                fill="transparent"
                pointer-events="all"
                ${ChartUI.tipAttrs({
                  kicker: `Cluster ${point.assignedCluster + 1}`,
                  title: "Assigned sample",
                  rows: [
                    { label: "x", value: fmtD(point.x, 2) },
                    { label: "y", value: fmtD(point.y, 2) },
                    { label: "Cluster size", value: fmtD(counts[point.assignedCluster] || 0, 0) },
                  ],
                  footer: "K-means alternates between reassigning points and moving centroids toward their cluster mean.",
                })}
              />`
          )
          .join("")
          : ""}
        ${centroidStyle.visible
          ? s.centroids
          .map((centroid, idx) => {
            const cx = sx(centroid.x);
            const cy = sy(centroid.y);
            const color = centroidStyle.hex;
            return `<circle cx="${cx}" cy="${cy}" r="12" fill="rgba(3,16,25,.8)" stroke="${color}" stroke-width="3" />
              <line x1="${cx - 10}" y1="${cy - 10}" x2="${cx + 10}" y2="${cy + 10}" stroke="${color}" stroke-width="3" />
              <line x1="${cx + 10}" y1="${cy - 10}" x2="${cx - 10}" y2="${cy + 10}" stroke="${color}" stroke-width="3" />
              <circle
                cx="${cx}"
                cy="${cy}"
                r="14"
                fill="transparent"
                pointer-events="all"
                ${ChartUI.tipAttrs({
                  kicker: `Centroid ${idx + 1}`,
                  title: "Cluster center",
                  rows: [
                    { label: "x", value: fmtD(centroid.x, 2) },
                    { label: "y", value: fmtD(centroid.y, 2) },
                    { label: "Assigned samples", value: fmtD(counts[idx] || 0, 0) },
                  ],
                  footer: "A centroid moves to the mean position of the points currently assigned to it.",
                })}
              />`;
          })
          .join("")
          : ""}
      </svg>
      <div class="notes" style="grid-template-columns:1.5fr 1fr">
        <div class="soft note">Each colored X is a centroid. Each step reassigns points, then drags the centroid toward the mean of its assigned region.</div>
        <div class="soft note">
          <b>Inertia trend</b>
          <svg viewBox="0 0 180 70" style="height:70px;margin-top:8px">
            <path d="${trend}" fill="none" stroke="#ff8d66" stroke-width="3" />
          </svg>
          <div class="muted" style="margin-top:8px">${S.compare ? "Future compare mode will support side-by-side K values." : "Falling inertia means points are landing closer to their assigned centroid."}</div>
        </div>
      </div>
    </div>`;
  }

  function placeholderRender(s) {
    return `<div class="viz">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--cyan)">Roadmap ready</div>
          <div class="vizTitle">Future concept slot, same runtime contract</div>
        </div>
      </div>
      <div class="soft note">This concept already lives inside the same shell, playback model, dynamic control rail, and bottom insight structure.</div>
      <div class="notes" style="margin-top:18px">
        <div class="soft note">Shared playback keeps interaction consistent across all concepts.</div>
        <div class="soft note">Dynamic controls mean each module can stay focused and uncluttered.</div>
        <div class="soft note">${s.lastEvent}</div>
      </div>
    </div>`;
  }

  function renderViz(moduleDef, runtimeState) {
    if (typeof moduleDef.render === "function") return moduleDef.render(runtimeState, S, D);
    if (moduleDef.id === "compound-interest") return compRender(runtimeState);
    if (moduleDef.id === "linear-regression") return regRender(runtimeState);
    if (moduleDef.id === "k-means") return kmRender(runtimeState);
    return placeholderRender(runtimeState);
  }

  function clearViz() {
    if (S.vizHandle && typeof S.vizHandle.cleanup === "function") {
      S.vizHandle.cleanup();
    }
    S.vizHandle = null;
    S.vizModule = "";
  }

  function tooltipHtml(payload) {
    const rows = Array.isArray(payload.rows)
      ? payload.rows
          .map(
            (row) => `<div class="chartTooltipRow">
              <span class="chartTooltipKey">${ChartUI.esc(row.label)}</span>
              <span class="chartTooltipValue">${ChartUI.esc(row.value)}</span>
            </div>`
          )
          .join("")
      : "";

    return `${payload.kicker ? `<div class="chartTooltipKicker">${ChartUI.esc(payload.kicker)}</div>` : ""}
      ${payload.title ? `<div class="chartTooltipTitle">${ChartUI.esc(payload.title)}</div>` : ""}
      ${payload.body ? `<div class="chartTooltipBody">${ChartUI.esc(payload.body)}</div>` : ""}
      ${rows ? `<div class="chartTooltipRows">${rows}</div>` : ""}
      ${payload.footer ? `<div class="chartTooltipFooter">${ChartUI.esc(payload.footer)}</div>` : ""}`;
  }

  function ensureTooltip(root) {
    let tooltip = root.querySelector(".chartTooltip");
    if (!tooltip) {
      tooltip = document.createElement("div");
      tooltip.className = "chartTooltip";
      tooltip.hidden = true;
      root.appendChild(tooltip);
    }
    return tooltip;
  }

  function hideTooltip(root) {
    const tooltip = root.querySelector(".chartTooltip");
    if (tooltip) tooltip.hidden = true;
  }

  function showTooltip(root, payload, event) {
    const tooltip = ensureTooltip(root);
    tooltip.innerHTML = tooltipHtml(payload);
    tooltip.hidden = false;

    const rootRect = root.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const offset = 14;
    const maxLeft = Math.max(rootRect.width - tooltipRect.width - 8, 8);
    const maxTop = Math.max(rootRect.height - tooltipRect.height - 8, 8);
    const left = Math.max(8, Math.min(event.clientX - rootRect.left + offset, maxLeft));
    const top = Math.max(8, Math.min(event.clientY - rootRect.top + offset, maxTop));

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function bindChartInteractions(root, chartKey) {
    if (root.dataset.chartBound === "true") return;
    root.dataset.chartBound = "true";

    root.addEventListener("pointermove", (event) => {
      const target = event.target.closest("[data-chart-tip]");
      if (!target || !root.contains(target)) {
        hideTooltip(root);
        return;
      }
      try {
        const payload = JSON.parse(decodeURIComponent(target.getAttribute("data-chart-tip")));
        showTooltip(root, payload, event);
      } catch (_error) {
        hideTooltip(root);
      }
    });

    root.addEventListener("pointerleave", () => hideTooltip(root));

    root.addEventListener("click", (event) => {
      const toggle = event.target.closest("[data-chart-legend-toggle]");
      if (toggle) {
        const prefs = getChartPrefs(chartKey);
        prefs.legendVisible = !prefs.legendVisible;
        render();
        return;
      }

      const seriesToggle = event.target.closest("[data-chart-series-toggle]");
      if (seriesToggle) {
        const seriesId = seriesToggle.getAttribute("data-chart-series-toggle");
        const seriesPrefs = getSeriesPrefs(chartKey, seriesId, {});
        seriesPrefs.visible = seriesPrefs.visible === false;
        render();
        return;
      }
    });

    root.addEventListener("change", (event) => {
      const seriesPicker = event.target.closest("[data-chart-series-color]");
      if (!seriesPicker) return;
      const seriesId = seriesPicker.getAttribute("data-chart-series-color");
      const seriesPrefs = getSeriesPrefs(chartKey, seriesId, {});
      seriesPrefs.color = ChartUI.normalizeHex(seriesPicker.value || "#edf3f1");
      render();
    });
  }

  function applyChartPrefs(root, chartKey) {
    const prefs = getChartPrefs(chartKey);
    root.dataset.legendVisible = prefs.legendVisible ? "on" : "off";

    root.querySelectorAll("[data-chart-legend-toggle]").forEach((btn) => {
      btn.textContent = prefs.legendVisible ? "Hide legend" : "Show legend";
    });

    root.querySelectorAll("[data-chart-series-row]").forEach((row) => {
      const id = row.getAttribute("data-chart-series-row");
      const seriesPrefs = getSeriesPrefs(chartKey, id, {});
      row.classList.toggle("off", seriesPrefs.visible === false);
      row.style.setProperty("--legend-swatch", seriesPrefs.color || "#edf3f1");
    });

    root.querySelectorAll("[data-chart-series-toggle]").forEach((btn) => {
      const id = btn.getAttribute("data-chart-series-toggle");
      const label = btn.getAttribute("data-chart-series-label") || "series";
      const seriesPrefs = getSeriesPrefs(chartKey, id, {});
      btn.classList.toggle("off", seriesPrefs.visible === false);
      btn.setAttribute("aria-pressed", seriesPrefs.visible === false ? "false" : "true");
      btn.title = seriesPrefs.visible === false ? `Show ${label}` : `Hide ${label}`;
    });

    root.querySelectorAll("[data-chart-series-color]").forEach((input) => {
      const id = input.getAttribute("data-chart-series-color");
      const seriesPrefs = getSeriesPrefs(chartKey, id, {});
      input.value = seriesPrefs.color || "#edf3f1";
    });
  }

  function decorateViz(moduleDef) {
    const roots = E.viz.querySelectorAll(".viz");
    roots.forEach((root) => {
      const key = root.getAttribute("data-chart-key") || moduleDef.id;
      bindChartInteractions(root, key);
      applyChartPrefs(root, key);
    });
  }

  function renderStageViz(moduleDef, runtimeState) {
    if (typeof moduleDef.mountViz === "function") {
      if (S.vizModule !== moduleDef.id || !S.vizHandle || typeof S.vizHandle.update !== "function") {
        clearViz();
        S.vizModule = moduleDef.id;
        S.vizHandle = moduleDef.mountViz(E.viz, runtimeState, S, D) || null;
      } else {
        S.vizHandle.update(runtimeState, S, D);
      }
      decorateViz(moduleDef);
      return;
    }

    if (S.vizModule) clearViz();
    E.viz.innerHTML = renderViz(moduleDef, runtimeState);
    decorateViz(moduleDef);
  }

  function resetRt() {
    const moduleDef = D.byId(S.mod);
    S.params = { ...moduleDef.defaultParams };
    S.rt = moduleDef.createSimulation({ ...S.params });
    S.preset = "";
  }

  function setDim(dim) {
    S.dim = dim;
    S.query = "";
    S.mod = D.byDim(dim)[0].id;
    S.play = false;
    resetRt();
    render();
  }

  function setMod(id) {
    S.mod = id;
    S.play = false;
    resetRt();
    render();
  }

  function setParam(id, value) {
    S.params[id] = value;
    S.play = false;
    S.preset = "";
    S.rt.setParams({ [id]: value });
    render();
  }

  function usePreset(id) {
    const moduleDef = D.byId(S.mod);
    const preset = moduleDef.presets.find((entry) => entry.id === id);
    if (!preset) return;
    S.params = { ...S.params, ...preset.patch };
    S.preset = id;
    S.play = false;
    S.rt.setParams(preset.patch);
    render();
  }

  function delay() {
    return Math.max(120, Math.round(820 / Math.max(0.5, S.speed)));
  }

  let timer = null;

  function syncTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (!S.play) return;
    timer = setInterval(() => {
      S.rt.step();
      if (S.rt.isComplete && S.rt.isComplete()) {
        S.play = false;
      }
      render();
    }, delay());
  }

  function renderControls(moduleDef) {
    if (!moduleDef.controls.length) {
      E.controls.innerHTML = `<div class="control"><div class="muted">No module-specific controls are needed for this placeholder concept yet.</div></div>`;
      return;
    }

    E.controls.innerHTML = moduleDef.controls
      .map((control) => {
        if (control.type === "select") {
          return `<div class="control">
            <label>${control.label}</label>
            <select data-c="${control.id}">
              ${control.options
                .map(
                  (option) =>
                    `<option value="${option.value}" ${String(option.value) === String(S.params[control.id]) ? "selected" : ""}>${option.label}</option>`
                )
                .join("")}
            </select>
          </div>`;
        }

        return `<div class="control">
          <label>${control.label}<span class="val">${S.params[control.id]}${control.unit ? ` ${control.unit}` : ""}</span></label>
          <input type="range" min="${control.min}" max="${control.max}" step="${control.step}" value="${S.params[control.id]}" data-c="${control.id}">
        </div>`;
      })
      .join("");

    E.controls.querySelectorAll("[data-c]").forEach((element) => {
      const id = element.getAttribute("data-c");
      const control = moduleDef.controls.find((entry) => entry.id === id);
      const handler = (event) => {
        const target = event.target;
        const value =
          control.type === "select"
            ? (control.options.find((option) => String(option.value) === target.value) || { value: target.value }).value
            : Number(target.value);
        setParam(id, value);
      };
      element.addEventListener("input", handler);
      element.addEventListener("change", handler);
    });
  }

  function renderPresets(moduleDef) {
    if (!moduleDef.presets.length) {
      E.presets.innerHTML = `<div class="control"><div class="muted">This concept is already registered in the shell, but it does not have teaching presets yet.</div></div>`;
      return;
    }

    E.presets.innerHTML = moduleDef.presets
      .map(
        (preset) => `<button class="preset presetcard ${S.preset === preset.id ? "active" : ""}" data-p="${preset.id}">
          <div class="cardTitle">${preset.title}</div>
          <div class="cardMeta">${preset.description}</div>
        </button>`
      )
      .join("");

    E.presets.querySelectorAll("[data-p]").forEach((btn) => {
      btn.addEventListener("click", () => usePreset(btn.getAttribute("data-p")));
    });
  }

  function render() {
    syncTimer();
    const moduleDef = D.byId(S.mod);
    const runtimeState = S.rt.getState();
    const metrics = moduleDef.getMetrics(runtimeState, S.params);
    const story = moduleDef.getNarrative(runtimeState, S.params, S.mode);

    E.ht.textContent = moduleDef.title;
    E.hd.textContent = moduleDef.shortDescription;
    E.mt.textContent = moduleDef.title;
    E.md.textContent = moduleDef.longDescription;
    E.diff.textContent = moduleDef.difficulty;
    E.modeTag.textContent = S.mode === "learn" ? "Learn mode" : "Explore mode";
    E.statusTag.textContent = moduleDef.status === "coming-soon" ? "Coming soon" : "Live module";
    E.play.textContent = S.play ? "Pause" : "Play";
    E.cmp.textContent = S.compare ? "Compare on" : "Compare off";
    E.cmp.className = `pill ${S.compare ? "compare" : ""}`;

    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.classList.toggle("on", btn.getAttribute("data-mode") === S.mode);
    });

    E.bnr.hidden = !S.compare;
    E.bnr.textContent = "Compare mode is active in the shell. Some modules already support contrast-ready staging, and richer side-by-side views can be added per concept.";

    E.dims.innerHTML = D.dims
      .map(
        (dim) => `<button class="card dimcard ${dim.id === S.dim ? "active" : ""}" data-d="${dim.id}">
          <div class="cardTitle">${dim.label}</div>
          <div class="cardMeta">${dim.summary}</div>
        </button>`
      )
      .join("");

    E.dims.querySelectorAll("[data-d]").forEach((btn) => {
      btn.addEventListener("click", () => setDim(btn.getAttribute("data-d")));
    });

    const visible = D.byDim(S.dim).filter((entry) => {
      const needle = S.query.trim().toLowerCase();
      return (
        !needle ||
        entry.title.toLowerCase().includes(needle) ||
        entry.shortDescription.toLowerCase().includes(needle) ||
        entry.tags.some((tag) => tag.toLowerCase().includes(needle))
      );
    });

    E.mods.innerHTML = visible
      .map(
        (entry) => `<button class="card modcard ${entry.id === S.mod ? "active" : ""}" data-m="${entry.id}">
          <div class="cardTop">
            <span class="cardTitle">${entry.title}</span>
            <span class="status ${entry.status === "coming-soon" ? "soon" : "live"}">${entry.status === "coming-soon" ? "Soon" : "Live"}</span>
          </div>
          <div class="cardMeta">${entry.shortDescription}</div>
        </button>`
      )
      .join("");

    E.mods.querySelectorAll("[data-m]").forEach((btn) => {
      btn.addEventListener("click", () => setMod(btn.getAttribute("data-m")));
    });

    renderStageViz(moduleDef, runtimeState);

    E.metrics.innerHTML = metrics
      .map(
        (metric) => `<div class="soft metric">
          <div class="label">${metric.label}</div>
          <div class="metricValue">${metric.value}</div>
          <div class="muted" style="margin-top:8px">${metric.helper || ""}</div>
        </div>`
      )
      .join("");

    E.storyGrid.innerHTML = [
      ["What this concept does", story.intro],
      ["What is happening now", story.now],
      ["What changed", story.changed],
      ["What to notice", story.notice],
    ]
      .map(
        ([label, body]) => `<div class="soft story">
          <div class="label">${label}</div>
          <p class="muted">${body}</p>
        </div>`
      )
      .join("");

    E.why.textContent = story.why;
    E.try.innerHTML = story.tryNext.map((item) => `<div>${item}</div>`).join("");

    renderPresets(moduleDef);
    renderControls(moduleDef);

    E.speeds.innerHTML = D.speeds
      .map((value) => `<button class="spd ${S.speed === value ? "on" : ""}" data-s="${value}">${value}x</button>`)
      .join("");

    E.speeds.querySelectorAll("[data-s]").forEach((btn) => {
      btn.addEventListener("click", () => {
        S.speed = Number(btn.getAttribute("data-s"));
        render();
      });
    });
  }

  E.search.addEventListener("input", (event) => {
    S.query = event.target.value;
    render();
  });

  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      S.mode = btn.getAttribute("data-mode");
      render();
    });
  });

  E.cmp.addEventListener("click", () => {
    S.compare = !S.compare;
    render();
  });

  E.play.addEventListener("click", () => {
    S.play = !S.play;
    render();
  });

  E.step.addEventListener("click", () => {
    S.play = false;
    S.rt.step();
    render();
  });

  E.reset.addEventListener("click", () => {
    S.play = false;
    S.rt.reset();
    render();
  });

  window.addEventListener("beforeunload", clearViz);

  resetRt();
  render();
})();
