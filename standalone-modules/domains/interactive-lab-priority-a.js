(() => {
  const D = window.LabData;
  const clamp = D.clamp;
  const fmtC = D.fmtC;
  const fmtD = D.fmtD;
  const fmtP = D.fmtP;
  const pal = D.pal;

  function upsert(mod, anchorId, position = "after") {
    const old = D.modules.findIndex((m) => m.id === mod.id);
    if (old >= 0) D.modules.splice(old, 1);
    const idx = anchorId ? D.modules.findIndex((m) => m.id === anchorId) : -1;
    if (idx < 0) D.modules.push(mod);
    else D.modules.splice(position === "before" ? idx : idx + 1, 0, mod);
  }

  function dcaSeries(p) {
    const months = p.years * 12;
    const series = [];
    let price = p.startPrice;
    let units = p.initialInvestment / Math.max(price, 0.01);
    let invested = p.initialInvestment;

    series.push({
      month: 0,
      price,
      units,
      invested,
      value: units * price,
      avgCost: invested / Math.max(units, 0.01),
    });

    for (let month = 1; month <= months; month += 1) {
      const drift = p.annualReturn / 100 / 12;
      const cycle = (Math.sin(month * 0.65) * p.volatility) / 100 / 20 + (Math.cos(month * 0.19) * p.volatility) / 100 / 28;
      price = Math.max(4, price * (1 + drift + cycle));
      invested += p.monthlyContribution;
      units += p.monthlyContribution / price;
      series.push({
        month,
        price,
        units,
        invested,
        value: units * price,
        avgCost: invested / Math.max(units, 0.01),
      });
    }

    return series;
  }

  function dcaState(p, step, msg) {
    const series = dcaSeries(p);
    const idx = clamp(step, 0, series.length - 1);
    const cur = series[idx];
    return {
      step: idx,
      totalSteps: series.length - 1,
      series,
      price: cur.price,
      units: cur.units,
      invested: cur.invested,
      value: cur.value,
      avgCost: cur.avgCost,
      lastEvent: msg,
    };
  }

  function dcaRender(s, S) {
    const UI = window.LabChartUI || { legend: () => "", tipAttrs: () => "" };
    const chartKey = "dollar-cost-averaging";
    const w = 1000;
    const h = 320;
    const padL = 50;
    const padR = 16;
    const padT = 18;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const visible = s.series.slice(0, s.step + 1);
    const annual = [];

    for (let year = 1; year <= Math.max(1, Math.ceil(s.totalSteps / 12)); year += 1) {
      const endMonth = Math.min(year * 12, s.step);
      if (endMonth < 1) continue;
      const point = s.series[endMonth];
      annual.push({ year, invested: point.invested, value: point.value });
    }

    const maxY = Math.max(...visible.map((point) => Math.max(point.value, point.invested)), 1);
    const toX = (month) => padL + (month / Math.max(s.totalSteps, 1)) * plotW;
    const toY = (value) => padT + plotH - (value / maxY) * plotH;
    const barGap = 10;
    const barW = Math.max(12, plotW / Math.max(annual.length, 1) - barGap);
    const valuePath = visible.map((point, idx) => `${idx ? "L" : "M"} ${toX(point.month).toFixed(2)} ${toY(point.value).toFixed(2)}`).join(" ");
    const investedPath = visible.map((point, idx) => `${idx ? "L" : "M"} ${toX(point.month).toFixed(2)} ${toY(point.invested).toFixed(2)}`).join(" ");
    const current = visible[visible.length - 1];
    const investedStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "invested", { color: "#ffd166", alpha: 0.28 }) : { visible: true, color: "rgba(255,209,102,0.28)", hex: "#ffd166" };
    const portfolioStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "portfolio", { color: "#6be6ff" }) : { visible: true, color: "#6be6ff", hex: "#6be6ff" };
    const markerStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "marker", { color: "#ff8d66" }) : { visible: true, color: "#ff8d66", hex: "#ff8d66" };

    return `<div class="viz" data-chart-key="${chartKey}">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--sun)">Finance</div>
          <div class="vizTitle">DCA: invested capital versus portfolio value</div>
        </div>
        <div class="soft note" style="max-width:300px">
          ${S.mode === "learn" ? "Bars show total invested so far. The line shows what those purchases are currently worth." : "Cleaner DCA view focused on cash-in versus market outcome."}
          <br><span class="muted">Month ${s.step}/${s.totalSteps}</span>
        </div>
        ${UI.legend([
          { id: "invested", label: "Total invested", color: "#ffd166", kind: "fill" },
          { id: "portfolio", label: "Portfolio value", color: "#6be6ff", kind: "line" },
          { id: "marker", label: "Current month", color: "#ff8d66", kind: "dot" },
        ])}
      </div>
      <svg viewBox="0 0 1000 320">
        ${[0, 1, 2, 3, 4]
          .map((i) => {
            const y = padT + (plotH / 4) * i;
            const value = ((maxY * (4 - i)) / 4) / 1000;
            return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(255,255,255,.08)" />
              <text x="${padL - 8}" y="${y + 4}" fill="rgba(255,255,255,.55)" font-size="10" text-anchor="end">GBP ${value.toFixed(0)}k</text>`;
          })
          .join("")}
        ${investedStyle.visible ? `<path d="${investedPath}" fill="none" stroke="${UI.rgbaFromHex ? UI.rgbaFromHex(investedStyle.hex, 0.45) : "rgba(255,209,102,0.45)"}" stroke-dasharray="6 8" stroke-width="2.5" />` : ""}
        ${investedStyle.visible
          ? annual
          .map((entry, idx) => {
            const x = padL + idx * (barW + barGap) + barGap * 0.5;
            const y = toY(entry.invested);
            const barHeight = Math.max(0, toY(0) - y);
            return `<rect x="${x}" y="${y}" width="${barW}" height="${barHeight}" rx="3" fill="${investedStyle.color}" ${UI.tipAttrs({
              kicker: `Year ${entry.year}`,
              title: "Recurring contributions to date",
              rows: [
                { label: "Total invested", value: fmtC(entry.invested) },
                { label: "Portfolio value", value: fmtC(entry.value) },
                { label: "Gain / loss", value: fmtC(entry.value - entry.invested) },
              ],
              footer: "DCA keeps the cash input disciplined while the market value moves around it.",
            })} />`;
          })
          .join("")
          : ""}
        ${portfolioStyle.visible ? `<path d="${valuePath}" fill="none" stroke="${portfolioStyle.color}" stroke-width="4" />` : ""}
        ${portfolioStyle.visible && markerStyle.visible && current ? `<circle cx="${toX(current.month).toFixed(2)}" cy="${toY(current.value).toFixed(2)}" r="6" fill="${markerStyle.color}" stroke="#fff" stroke-width="1.5" ${UI.tipAttrs({
            kicker: `Month ${current.month}`,
            title: "Current DCA checkpoint",
            rows: [
              { label: "Price", value: fmtC(current.price) },
              { label: "Units owned", value: fmtD(current.units, 2) },
              { label: "Total invested", value: fmtC(current.invested) },
              { label: "Portfolio value", value: fmtC(current.value) },
              { label: "Average cost", value: fmtC(current.avgCost) },
              ],
              footer: "Average cost captures the blended entry price created by buying on a schedule.",
          })} />` : ""}
        ${portfolioStyle.visible
          ? visible
          .map(
            (point) => `<circle
              cx="${toX(point.month)}"
              cy="${toY(point.value)}"
              r="8"
              fill="transparent"
              pointer-events="all"
              ${UI.tipAttrs({
                kicker: `Month ${point.month}`,
                title: "DCA position detail",
                rows: [
                  { label: "Price", value: fmtC(point.price) },
                  { label: "Units", value: fmtD(point.units, 2) },
                  { label: "Invested", value: fmtC(point.invested) },
                  { label: "Value", value: fmtC(point.value) },
                  { label: "Average cost", value: fmtC(point.avgCost) },
                ],
                footer: "When prices dip, the same contribution buys more units, which pulls average cost differently over time.",
              })}
            />`
          )
          .join("")
          : ""}
        ${annual
          .map((entry, idx) => {
            if (idx % 3 !== 0 && idx !== annual.length - 1) return "";
            const x = padL + idx * (barW + barGap) + barW / 2 + barGap * 0.5;
            return `<text x="${x}" y="${h - 8}" fill="rgba(255,255,255,.55)" font-size="10" text-anchor="middle">Y${entry.year}</text>`;
          })
          .join("")}
      </svg>
      <div class="notes">
        <div class="soft note"><b>Gold bars</b> build steadily because contributions stay disciplined. <b>Blue line</b> moves with the market and can sit above or below your total cash in.</div>
        <div class="soft note">Hover the line to inspect price, units, average cost, and whether value is above or below contributions at that point.</div>
        <div class="soft note">${S.compare ? "Compare mode can later place two DCA schedules side by side." : "Future compare can overlay recurring investing versus lump sum."}</div>
      </div>
    </div>`;
  }

  const dca = {
    id: "dollar-cost-averaging",
    dimension: "finance",
    title: "Dollar-Cost Averaging",
    shortDescription: "Invest the same amount regularly and see how fluctuating prices change the average entry cost.",
    longDescription: "A recurring-investment module that shows how steady contributions accumulate units through both dips and rallies.",
    difficulty: "beginner",
    tags: ["finance", "investing", "dca"],
    defaultParams: { initialInvestment: 1000, monthlyContribution: 250, startPrice: 100, annualReturn: 6, volatility: 14, years: 12 },
    controls: [
      { id: "initialInvestment", type: "range", label: "Initial investment", min: 0, max: 10000, step: 250, unit: " GBP" },
      { id: "monthlyContribution", type: "range", label: "Monthly contribution", min: 50, max: 1000, step: 25, unit: " GBP" },
      { id: "annualReturn", type: "range", label: "Expected annual return", min: 0, max: 14, step: 0.5, unit: " %" },
      { id: "volatility", type: "range", label: "Volatility", min: 4, max: 28, step: 1, unit: " %" },
      { id: "years", type: "range", label: "Years", min: 3, max: 25, step: 1, unit: " years" },
    ],
    presets: [
      { id: "steady-market", title: "Steady market", description: "Milder price swings create a smoother accumulation path.", patch: { volatility: 8, annualReturn: 6, years: 10 } },
      { id: "volatile-market", title: "Volatile market", description: "Bigger swings make the average entry cost more meaningful.", patch: { volatility: 22, annualReturn: 7, years: 12 } },
      { id: "long-horizon", title: "Long horizon", description: "A longer runway highlights the power of consistent buying.", patch: { years: 20, monthlyContribution: 200, volatility: 14 } },
    ],
    status: "live",
    createSimulation(p) {
      let s = dcaState(p, 0, "The schedule starts before price fluctuations have had time to change your average entry cost.");
      return {
        getState: () => s,
        setParams(n) {
          p = { ...p, ...n };
          s = dcaState(p, 0, "Recurring-investment settings changed, so the schedule restarted from the opening contribution.");
        },
        step() {
          const next = clamp(s.step + 1, 0, s.totalSteps);
          s = dcaState(p, next, next >= s.totalSteps ? "The full recurring-investment horizon is now visible." : "Another scheduled contribution was added at the current market price.");
          return s;
        },
        reset() {
          s = dcaState(p, 0, "The recurring-investment timeline reset to month zero.");
          return s;
        },
        isComplete: () => s.step >= s.totalSteps,
      };
    },
    getMetrics: (s) => [
      { label: "Portfolio value", value: fmtC(s.value), helper: "Current value of accumulated units" },
      { label: "Total invested", value: fmtC(s.invested), helper: "Cash contributed so far" },
      { label: "Average cost", value: fmtC(s.avgCost), helper: "Average price paid per unit" },
      { label: "Units owned", value: fmtD(s.units, 2), helper: "Accumulated position size" },
    ],
    getNarrative: (s, p, mode) => ({
      intro: "Dollar-cost averaging means investing on a schedule instead of trying to guess the perfect entry point.",
      now: `At month ${s.step}, ${fmtC(s.invested)} has bought ${fmtD(s.units, 2)} units worth ${fmtC(s.value)}.`,
      changed: s.lastEvent,
      notice: mode === "learn" ? "Notice how price dips are not always bad for a regular buyer because each contribution buys more units." : "Increase volatility and see how the average cost responds without changing the contribution habit.",
      why: "This is one of the clearest interactive examples of discipline beating perfect timing.",
      tryNext: ["Raise volatility and compare the average cost to the smoother scenario.", "Extend the time horizon and watch how consistency matters more than any single month."],
    }),
    render: (s, shellState) => dcaRender(s, shellState),
  };

  function drawdown(series, key) {
    let peak = series[0][key];
    let worst = 0;
    series.forEach((entry) => {
      peak = Math.max(peak, entry[key]);
      worst = Math.min(worst, (entry[key] - peak) / Math.max(peak, 0.01));
    });
    return worst;
  }

  function diversificationSeries(p) {
    const years = p.years;
    const series = [];
    let a = 100;
    let b = 100;
    let portfolio = 100;

    for (let year = 0; year <= years; year += 1) {
      series.push({ year, a, b, portfolio });
      const base = Math.sin((year + 1) * 0.82);
      const swing = Math.cos((year + 1) * 0.41);
      const returnA = p.assetAReturn / 100 + base * 0.11 + (p.correlation / 100) * swing * 0.05;
      const returnB = p.assetBReturn / 100 - base * 0.04 - (p.correlation / 100) * swing * 0.03;
      a *= Math.max(0.55, 1 + returnA);
      b *= Math.max(0.65, 1 + returnB);
      portfolio *= Math.max(0.6, 1 + (p.assetAWeight / 100) * returnA + (1 - p.assetAWeight / 100) * returnB);
    }

    return series;
  }

  function diversificationState(p, step, msg) {
    const series = diversificationSeries(p);
    const idx = clamp(step, 0, series.length - 1);
    const cur = series[idx];
    return {
      step: idx,
      totalSteps: series.length - 1,
      series,
      assetA: cur.a,
      assetB: cur.b,
      portfolio: cur.portfolio,
      drawdown: drawdown(series.slice(0, idx + 1), "portfolio"),
      lastEvent: msg,
    };
  }

  function diversificationRender(s, S, p) {
    const UI = window.LabChartUI || { legend: () => "", tipAttrs: () => "" };
    const chartKey = "diversification";
    const w = 1000;
    const h = 320;
    const maxValue = Math.max(...s.series.map((entry) => Math.max(entry.a, entry.b, entry.portfolio)), 1);
    const visible = s.series.slice(0, s.step + 1);
    const toX = (year) => (year / Math.max(s.totalSteps, 1)) * w;
    const toY = (value) => h - (value / maxValue) * h;
    const path = (arr, key) => arr.map((entry, idx) => `${idx ? "L" : "M"} ${toX(entry.year).toFixed(2)} ${toY(entry[key]).toFixed(2)}`).join(" ");
    const assetAStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "asset-a", { color: pal[0] }) : { visible: true, color: pal[0], hex: pal[0] };
    const assetBStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "asset-b", { color: pal[1] }) : { visible: true, color: pal[1], hex: pal[1] };
    const portfolioStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "portfolio", { color: "#ff8d66" }) : { visible: true, color: "#ff8d66", hex: "#ff8d66" };

    return `<div class="viz" data-chart-key="${chartKey}">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--cyan)">Finance</div>
          <div class="vizTitle">Blended portfolio versus single-asset paths</div>
        </div>
        <div class="soft note" style="max-width:280px">
          ${S.mode === "learn" ? "Mixed assets smooth the ride when they do not move together." : "Allocation stress test mode"}
          <br><span class="muted">Year ${s.step}/${s.totalSteps}</span>
        </div>
        ${UI.legend([
          { id: "asset-a", label: "Asset A", color: pal[0], kind: "line" },
          { id: "asset-b", label: "Asset B", color: pal[1], kind: "line" },
          { id: "portfolio", label: "Blended portfolio", color: "#ff8d66", kind: "line" },
        ])}
      </div>
      <svg viewBox="0 0 1000 320">
        ${[0, 1, 2, 3, 4].map((i) => `<line x1="0" y1="${(h / 4) * i}" x2="${w}" y2="${(h / 4) * i}" stroke="rgba(255,255,255,.08)" />`).join("")}
        ${assetAStyle.visible ? `<path d="${path(visible, "a")}" fill="none" stroke="${assetAStyle.color}" stroke-width="3" />` : ""}
        ${assetBStyle.visible ? `<path d="${path(visible, "b")}" fill="none" stroke="${assetBStyle.color}" stroke-width="3" />` : ""}
        ${portfolioStyle.visible ? `<path d="${path(visible, "portfolio")}" fill="none" stroke="${portfolioStyle.color}" stroke-width="4" />` : ""}
        ${portfolioStyle.visible
          ? visible
          .map(
            (entry) => `<circle
              cx="${toX(entry.year)}"
              cy="${toY(entry.portfolio)}"
              r="10"
              fill="transparent"
              pointer-events="all"
              ${UI.tipAttrs({
                kicker: `Year ${entry.year}`,
                title: "Diversification snapshot",
                rows: [
                  { label: "Asset A", value: fmtD(entry.a, 1) },
                  { label: "Asset B", value: fmtD(entry.b, 1) },
                  { label: "Portfolio", value: fmtD(entry.portfolio, 1) },
                  { label: "Blend weight A", value: `${fmtD(p.assetAWeight, 0)}%` },
                ],
                footer: "When assets do not move in lockstep, the blended path often lands between them with less drama.",
              })}
              />`
          )
          .join("")
          : ""}
      </svg>
      <div class="notes">
        <div class="soft note">Teal and sand are the two underlying assets. Coral is the blended portfolio, which often lands between them with a steadier path.</div>
        <div class="soft note">Hover any year to compare the individual assets with the blended result at the same moment in time.</div>
        <div class="soft note">${S.compare ? "Compare mode can later place two allocations side by side." : "This module is especially useful for future linked-allocation comparisons."}</div>
      </div>
    </div>`;
  }

  const diversification = {
    id: "diversification",
    dimension: "finance",
    title: "Diversification",
    shortDescription: "Blend two imperfectly aligned assets and see how diversification can smooth outcomes.",
    longDescription: "A portfolio-allocation module that contrasts concentrated and diversified paths across the same market environment.",
    difficulty: "beginner",
    tags: ["finance", "portfolio", "risk"],
    defaultParams: { assetAWeight: 65, assetAReturn: 9, assetBReturn: 4, correlation: 15, years: 15 },
    controls: [
      { id: "assetAWeight", type: "range", label: "Asset A weight", min: 0, max: 100, step: 5, unit: " %" },
      { id: "assetAReturn", type: "range", label: "Asset A return", min: 2, max: 14, step: 0.5, unit: " %" },
      { id: "assetBReturn", type: "range", label: "Asset B return", min: 1, max: 9, step: 0.5, unit: " %" },
      { id: "correlation", type: "range", label: "Correlation", min: -60, max: 90, step: 5, unit: "" },
      { id: "years", type: "range", label: "Years", min: 5, max: 25, step: 1, unit: " years" },
    ],
    presets: [
      { id: "balanced-mix", title: "Balanced mix", description: "A broad mix with only modest co-movement between assets.", patch: { assetAWeight: 60, correlation: 10, years: 15 } },
      { id: "high-correlation", title: "High correlation", description: "When assets move together, diversification helps less.", patch: { correlation: 75, assetAWeight: 60 } },
      { id: "concentrated", title: "Concentrated tilt", description: "A heavier single-asset tilt creates a bumpier ride.", patch: { assetAWeight: 90, correlation: 20 } },
    ],
    status: "live",
    createSimulation(p) {
      let s = diversificationState(p, 0, "The blended portfolio starts beside the individual assets so you can compare their paths from the same base.");
      return {
        getState: () => s,
        setParams(n) {
          p = { ...p, ...n };
          s = diversificationState(p, 0, "Allocation settings changed, so the portfolio path restarted from year zero.");
        },
        step() {
          const next = clamp(s.step + 1, 0, s.totalSteps);
          s = diversificationState(p, next, next >= s.totalSteps ? "The full allocation horizon is visible." : "Another year of different asset behavior updated the blended portfolio path.");
          return s;
        },
        reset() {
          s = diversificationState(p, 0, "The diversification timeline reset to the opening allocation.");
          return s;
        },
        isComplete: () => s.step >= s.totalSteps,
      };
    },
    getMetrics: (s) => [
      { label: "Portfolio value", value: fmtD(s.portfolio, 1), helper: "Blended path from a 100 baseline" },
      { label: "Asset A", value: fmtD(s.assetA, 1), helper: "Single-asset reference path" },
      { label: "Asset B", value: fmtD(s.assetB, 1), helper: "Second reference path" },
      { label: "Worst drawdown", value: fmtP(s.drawdown * 100, 1), helper: "Largest fall from a prior peak" },
    ],
    getNarrative: (s, p, mode) => ({
      intro: "Diversification works best when holdings do not all surge and struggle at the same time.",
      now: `At year ${s.step}, the blended portfolio is at ${fmtD(s.portfolio, 1)} versus ${fmtD(s.assetA, 1)} for asset A alone.`,
      changed: s.lastEvent,
      notice: mode === "learn" ? "Focus on the shape of the coral line, not only the final value. Smoother paths are part of the lesson." : "Push correlation upward and see how quickly diversification loses some of its smoothing power.",
      why: "This concept is easier to trust when you can see concentration and balance move through the same environment.",
      tryNext: ["Lower correlation and notice how the blended line becomes steadier.", "Shift the weight toward one asset and watch the portfolio behave more like a single bet."],
    }),
    render: (s, shellState) => diversificationRender(s, shellState, shellState.params),
  };

  function gdLoss(x, y) {
    return 0.22 * x * x + 0.14 * y * y + 0.08 * x * y + 0.6 * Math.sin(0.9 * x) + 0.4 * Math.cos(1.1 * y) + 2;
  }

  function gdGrad(x, y) {
    return {
      x: 0.44 * x + 0.08 * y + 0.54 * Math.cos(0.9 * x),
      y: 0.28 * y + 0.08 * x - 0.44 * Math.sin(1.1 * y),
    };
  }

  function gdSeries(p) {
    const series = [];
    let x = p.startX;
    let y = p.startY;
    let vx = 0;
    let vy = 0;

    for (let step = 0; step <= p.steps; step += 1) {
      const loss = gdLoss(x, y);
      series.push({ step, x, y, loss });
      const grad = gdGrad(x, y);
      vx = p.momentum * vx - p.learningRate * grad.x;
      vy = p.momentum * vy - p.learningRate * grad.y;
      x += vx;
      y += vy;
    }

    return series;
  }

  function gdState(p, step, msg) {
    const series = gdSeries(p);
    const idx = clamp(step, 0, series.length - 1);
    const cur = series[idx];
    return {
      step: idx,
      totalSteps: series.length - 1,
      series,
      path: series.slice(0, idx + 1),
      x: cur.x,
      y: cur.y,
      loss: cur.loss,
      lastEvent: msg,
    };
  }

  function gdRender(s, S) {
    const UI = window.LabChartUI || { legend: () => "", tipAttrs: () => "" };
    const chartKey = "gradient-descent-playground";
    const w = 1000;
    const h = 320;
    const x0 = -6;
    const x1 = 6;
    const y0 = -6;
    const y1 = 6;
    const sx = (x) => ((x - x0) / (x1 - x0)) * w;
    const sy = (y) => h - ((y - y0) / (y1 - y0)) * h;
    const path = s.path.map((point, idx) => `${idx ? "L" : "M"} ${sx(point.x).toFixed(2)} ${sy(point.y).toFixed(2)}`).join(" ");
    const lossPath = s.path
      .map((point, idx, arr) => `${idx ? "L" : "M"} ${((idx / Math.max(arr.length - 1, 1)) * 180).toFixed(1)} ${(70 - ((point.loss - 1.5) / Math.max(...arr.map((entry) => entry.loss - 1.5), 0.001)) * 70).toFixed(1)}`)
      .join(" ");
    const pathStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "path", { color: "#6be6ff" }) : { visible: true, color: "#6be6ff", hex: "#6be6ff" };
    const earlierStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "earlier", { color: "#83f0c8", alpha: 0.65 }) : { visible: true, color: "rgba(131,240,200,0.65)", hex: "#83f0c8" };
    const currentStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "current", { color: "#ff8d66" }) : { visible: true, color: "#ff8d66", hex: "#ff8d66" };

    return `<div class="viz" data-chart-key="${chartKey}">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--mint)">Machine Learning</div>
          <div class="vizTitle">Optimizer path across a loss landscape</div>
        </div>
        <div class="soft note" style="max-width:280px">
          ${S.mode === "learn" ? "Follow the parameter point as it descends the surface." : "Optimizer stress test mode"}
          <br><span class="muted">Step ${s.step}/${s.totalSteps}</span>
        </div>
        ${UI.legend([
          { id: "path", label: "Optimizer path", color: "#6be6ff", kind: "line" },
          { id: "earlier", label: "Earlier steps", color: "#83f0c8", kind: "dot" },
          { id: "current", label: "Current point", color: "#ff8d66", kind: "dot" },
        ])}
      </div>
      <svg viewBox="0 0 1000 320">
        ${[0, 1, 2, 3, 4, 5]
          .map(
            (i) => `<line x1="${(w / 5) * i}" y1="0" x2="${(w / 5) * i}" y2="${h}" stroke="rgba(255,255,255,.06)" />
              <line x1="0" y1="${(h / 5) * i}" x2="${w}" y2="${(h / 5) * i}" stroke="rgba(255,255,255,.06)" />`
          )
          .join("")}
        <ellipse cx="${sx(0)}" cy="${sy(0)}" rx="115" ry="82" fill="none" stroke="rgba(255,209,102,.16)" />
        <ellipse cx="${sx(0)}" cy="${sy(0)}" rx="210" ry="150" fill="none" stroke="rgba(255,209,102,.12)" />
        ${pathStyle.visible ? `<path d="${path}" fill="none" stroke="${pathStyle.color}" stroke-width="4" />` : ""}
        ${s.path
          .map((point, idx) => {
            const isCurrent = idx === s.path.length - 1;
            const visiblePoint = isCurrent ? currentStyle.visible : earlierStyle.visible;
            if (!visiblePoint) return "";
            return `<circle cx="${sx(point.x)}" cy="${sy(point.y)}" r="${isCurrent ? 7 : 3.5}" fill="${isCurrent ? currentStyle.color : earlierStyle.color}" />
              <circle
                cx="${sx(point.x)}"
                cy="${sy(point.y)}"
                r="10"
                fill="transparent"
                pointer-events="all"
                ${UI.tipAttrs({
                  kicker: `Step ${point.step}`,
                  title: "Optimizer state",
                  rows: [
                    { label: "Loss", value: fmtD(point.loss, 3) },
                    { label: "Parameter x", value: fmtD(point.x, 2) },
                    { label: "Parameter y", value: fmtD(point.y, 2) },
                  ],
                  footer: "A healthy optimizer trend usually heads downhill without bouncing wildly around the basin.",
                })}
              />`;
          })
          .join("")}
      </svg>
      <div class="notes" style="grid-template-columns:1.45fr 1fr">
        <div class="soft note">Each point is one optimizer update in parameter space. The goal is to move downhill without taking steps so aggressive that the path overshoots.</div>
        <div class="soft note">
          <b>Loss trend</b>
          <svg viewBox="0 0 180 70" style="height:70px;margin-top:8px">
            <path d="${lossPath}" fill="none" stroke="#ffd166" stroke-width="3" />
          </svg>
          <div class="muted" style="margin-top:8px">${S.compare ? "Future compare mode can contrast two learning-rate schedules." : "The sparkline shows whether the optimizer is settling or oscillating."}</div>
        </div>
      </div>
    </div>`;
  }

  const gradientDescent = {
    id: "gradient-descent-playground",
    dimension: "machine-learning",
    title: "Gradient Descent Playground",
    shortDescription: "Move a parameter point over a loss landscape and see how learning rate changes convergence.",
    longDescription: "An optimization module that isolates the behavior of gradient descent so learners can see step size, momentum, and convergence directly.",
    difficulty: "intermediate",
    tags: ["machine-learning", "optimization", "gradient descent"],
    defaultParams: { learningRate: 0.18, momentum: 0.35, startX: 4.8, startY: -4.2, steps: 24 },
    controls: [
      { id: "learningRate", type: "range", label: "Learning rate", min: 0.03, max: 0.5, step: 0.01, unit: "" },
      { id: "momentum", type: "range", label: "Momentum", min: 0, max: 0.9, step: 0.05, unit: "" },
      { id: "startX", type: "range", label: "Start x", min: -5, max: 5, step: 0.2, unit: "" },
      { id: "startY", type: "range", label: "Start y", min: -5, max: 5, step: 0.2, unit: "" },
      { id: "steps", type: "range", label: "Step budget", min: 8, max: 40, step: 2, unit: "" },
    ],
    presets: [
      { id: "stable-descent", title: "Stable descent", description: "A moderate learning rate gives steady convergence.", patch: { learningRate: 0.14, momentum: 0.2, startX: 4, startY: -3.5 } },
      { id: "overshoot-risk", title: "Overshoot risk", description: "A hotter learning rate can create bouncing instead of settling.", patch: { learningRate: 0.36, momentum: 0.1, startX: 4.8, startY: -4.2 } },
      { id: "momentum-assisted", title: "Momentum assisted", description: "Momentum can smooth the path and speed up progress.", patch: { learningRate: 0.16, momentum: 0.65, startX: 5, startY: -4 } },
    ],
    status: "live",
    createSimulation(p) {
      let s = gdState(p, 0, "The optimizer begins far from the basin so each update is easy to observe.");
      return {
        getState: () => s,
        setParams(n) {
          p = { ...p, ...n };
          s = gdState(p, 0, "Optimizer settings changed, so the parameter path restarted from the new starting point.");
        },
        step() {
          const next = clamp(s.step + 1, 0, s.totalSteps);
          s = gdState(p, next, next >= s.totalSteps ? "The configured optimizer run is complete." : "Another gradient step updated the parameters and changed the loss.");
          return s;
        },
        reset() {
          s = gdState(p, 0, "The optimizer path reset to the starting coordinates.");
          return s;
        },
        isComplete: () => s.step >= s.totalSteps,
      };
    },
    getMetrics: (s) => [
      { label: "Current loss", value: fmtD(s.loss, 3), helper: "Loss at the current parameter point" },
      { label: "Parameter x", value: fmtD(s.x, 2), helper: "Current x coordinate" },
      { label: "Parameter y", value: fmtD(s.y, 2), helper: "Current y coordinate" },
      { label: "Updates used", value: fmtD(s.step, 0), helper: "Number of optimizer steps applied" },
    ],
    getNarrative: (s, p, mode) => ({
      intro: "Gradient descent is easier to understand when you can separate the optimizer from the rest of a machine-learning model.",
      now: `At step ${s.step}, the optimizer is at (${fmtD(s.x, 2)}, ${fmtD(s.y, 2)}) with loss ${fmtD(s.loss, 3)}.`,
      changed: s.lastEvent,
      notice: mode === "learn" ? "Watch whether the path settles into the center or keeps zig-zagging around it." : "Push the learning rate upward until progress becomes unstable instead of helpful.",
      why: "This same tradeoff between step size and stability shows up inside many training algorithms.",
      tryNext: ["Raise the learning rate and look for overshooting in the path and sparkline.", "Add more momentum and see when it smooths the path versus when it carries too far."],
    }),
    render: (s, shellState) => gdRender(s, shellState),
  };

  upsert(dca, "compound-interest", "after");
  upsert(diversification, "dollar-cost-averaging", "after");
  upsert(gradientDescent, "linear-regression", "after");
})();
