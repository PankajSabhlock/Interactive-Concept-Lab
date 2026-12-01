(() => {
  const D = window.LabData;
  const clamp = D.clamp;
  const fmtC = D.fmtC;
  const fmtP = D.fmtP;

  function replaceModule(mod) {
    const idx = D.modules.findIndex((m) => m.id === mod.id);
    if (idx >= 0) D.modules[idx] = mod;
    else D.modules.push(mod);
  }

  function payoffLabel(month) {
    const years = Math.floor(month / 12);
    const months = month % 12;
    return `${years}y ${months}m`;
  }

  function mortgageSchedule(p) {
    const totalMonths = p.years * 12;
    const monthlyRate = p.annualRate / 100 / 12;
    const basePayment =
      monthlyRate === 0
        ? p.loanAmount / Math.max(totalMonths, 1)
        : (p.loanAmount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -totalMonths));
    const scheduledPayment = basePayment + p.extraMonthlyPayment;
    const schedule = [
      {
        month: 0,
        balance: p.loanAmount,
        payment: 0,
        interestPaid: 0,
        principalPaid: 0,
        cumulativeInterest: 0,
        cumulativePrincipal: 0,
      },
    ];

    let balance = p.loanAmount;
    let cumulativeInterest = 0;
    let cumulativePrincipal = 0;

    for (let month = 1; month <= totalMonths && balance > 0.01; month += 1) {
      const interestPaid = balance * monthlyRate;
      const payment = Math.min(scheduledPayment, balance + interestPaid);
      const principalPaid = Math.max(payment - interestPaid, 0);
      balance = Math.max(balance - principalPaid, 0);
      cumulativeInterest += interestPaid;
      cumulativePrincipal += principalPaid;
      schedule.push({
        month,
        balance,
        payment,
        interestPaid,
        principalPaid,
        cumulativeInterest,
        cumulativePrincipal,
      });
    }

    return {
      schedule,
      scheduledPayment,
      payoffMonth: schedule[schedule.length - 1]?.month ?? 0,
    };
  }

  function mortgageState(p, step, msg) {
    const built = mortgageSchedule(p);
    const idx = clamp(step, 0, built.schedule.length - 1);
    const cur = built.schedule[idx];
    return {
      step: idx,
      totalSteps: built.schedule.length - 1,
      remainingBalance: cur.balance,
      scheduledPayment: built.scheduledPayment,
      currentPayment: cur.payment,
      currentInterest: cur.interestPaid,
      currentPrincipal: cur.principalPaid,
      cumulativeInterest: cur.cumulativeInterest,
      cumulativePrincipal: cur.cumulativePrincipal,
      payoffMonth: built.payoffMonth,
      schedule: built.schedule,
      lastEvent: msg,
    };
  }

  function mortgageRender(s, S) {
    const UI = window.LabChartUI || { legend: () => "", tipAttrs: () => "" };
    const chartKey = "mortgage-amortisation";
    const w = 1000;
    const h = 340;
    const padL = 40;
    const padR = 8;
    const padT = 16;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const totalYears = Math.max(1, Math.ceil(s.totalSteps / 12));
    const annual = [];

    for (let year = 1; year <= totalYears; year += 1) {
      const start = (year - 1) * 12 + 1;
      const end = Math.min(year * 12, s.totalSteps);
      let interest = 0;
      let principal = 0;
      for (let month = start; month <= end; month += 1) {
        const point = s.schedule[month];
        if (!point) continue;
        interest += point.interestPaid;
        principal += point.principalPaid;
      }
      annual.push({
        year,
        interest,
        principal,
        total: interest + principal,
        endingBalance: s.schedule[end]?.balance ?? 0,
      });
    }

    const currentYear = Math.max(1, Math.ceil(s.step / 12));
    const visibleAnnual = annual.filter((entry) => entry.year <= currentYear);
    const maxY = Math.max(...annual.map((entry) => entry.total), 1);
    const toY = (value) => padT + plotH - (value / maxY) * plotH;
    const barGap = 10;
    const barW = Math.max(8, plotW / annual.length - barGap);
    const interestStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "interest", { color: "#d98d6e", alpha: 0.95 }) : { visible: true, color: "rgba(217,141,110,0.95)", hex: "#d98d6e" };
    const principalStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "principal", { color: "#67bfa6", alpha: 0.95 }) : { visible: true, color: "rgba(103,191,166,0.95)", hex: "#67bfa6" };

    return `<div class="viz" data-chart-key="${chartKey}">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--sun)">Finance</div>
          <div class="vizTitle">Mortgage amortisation</div>
        </div>
        <div class="soft note" style="max-width:320px">
          ${S.mode === "learn" ? "Stacked annual payment mix: interest declines while principal rises." : "Reactive - adjust sliders to update repayment mix."}
          <br><span class="muted">Current point: ${payoffLabel(s.step)} | Year ${currentYear}/${totalYears}</span>
        </div>
        ${UI.legend([
          { id: "interest", label: "Yearly interest paid", color: "#d98d6e", kind: "fill" },
          { id: "principal", label: "Yearly principal paid", color: "#67bfa6", kind: "fill" },
        ])}
      </div>
      <svg viewBox="0 0 1000 340">
        ${[0, 1, 2, 3, 4]
          .map((i) => {
            const y = padT + (plotH / 4) * i;
            const value = ((maxY * (4 - i)) / 4) / 1000;
            return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(255,255,255,.08)" />
              <text x="${padL - 6}" y="${y + 4}" fill="rgba(255,255,255,.55)" font-size="10" text-anchor="end">GBP ${value.toFixed(0)}k</text>`;
          })
          .join("")}
        ${visibleAnnual
          .map((entry, idx) => {
            const x = padL + idx * (barW + barGap) + barGap * 0.5;
            const principalBase = 0;
            const interestBase = principalStyle.visible ? entry.principal : 0;
            const yPrincipal = toY(entry.principal);
            const principalHeight = Math.max(0, toY(principalBase) - yPrincipal);
            const yInterest = toY(interestBase + entry.interest);
            const interestHeight = Math.max(0, toY(interestBase) - yInterest);
            const totalHeight = (principalStyle.visible ? principalHeight : 0) + (interestStyle.visible ? interestHeight : 0);
            const frameTop = interestStyle.visible ? yInterest : principalStyle.visible ? yPrincipal : toY(0);
            const isActive = entry.year === currentYear;
            return `${principalStyle.visible ? `<rect x="${x}" y="${yPrincipal}" width="${barW}" height="${principalHeight}" fill="${principalStyle.color}" />` : ""}
              ${interestStyle.visible ? `<rect x="${x}" y="${yInterest}" width="${barW}" height="${interestHeight}" fill="${interestStyle.color}" />` : ""}
              ${isActive && totalHeight > 0 ? `<rect x="${x - 1}" y="${frameTop - 1}" width="${barW + 2}" height="${totalHeight + 2}" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.2" />` : ""}
              <rect
                x="${x}"
                y="${frameTop}"
                width="${barW}"
                height="${Math.max(totalHeight, 1)}"
                fill="transparent"
                pointer-events="all"
                ${UI.tipAttrs({
                  kicker: `Year ${entry.year}`,
                  title: "Mortgage payment mix for this year",
                  rows: [
                    { label: "Interest paid", value: fmtC(entry.interest) },
                    { label: "Principal paid", value: fmtC(entry.principal) },
                    { label: "Total paid", value: fmtC(entry.total) },
                    { label: "Balance after year", value: fmtC(entry.endingBalance) },
                  ],
                  footer: "Early years lean more heavily toward interest. Later years flip that mix toward principal.",
                })}
              />`;
          })
          .join("")}
        ${annual
          .map((entry, idx) => {
            if (idx % 3 !== 0 && idx !== annual.length - 1) return "";
            const x = padL + idx * (barW + barGap) + barW / 2 + barGap * 0.5;
            return `<text x="${x}" y="${h - 8}" fill="rgba(255,255,255,.55)" font-size="10" text-anchor="middle">Y${entry.year}</text>`;
          })
          .join("")}
      </svg>
      <div class="notes">
        <div class="soft note"><b>Orange</b> is yearly interest paid. <b>Green</b> is yearly principal paid. Hover a bar to see the exact annual split and remaining balance.</div>
        <div class="soft note">This month: ${fmtC(s.currentInterest)} interest and ${fmtC(s.currentPrincipal)} principal. Projected payoff: ${payoffLabel(s.payoffMonth)}.</div>
        <div class="soft note">${S.compare ? "Compare mode can later overlay two mortgage scenarios (for example, extra payment versus baseline)." : "Enable compare to stage baseline vs overpayment scenario next."}</div>
      </div>
    </div>`;
  }

  const mortgage = {
    id: "mortgage-amortisation",
    dimension: "finance",
    title: "Mortgage Amortisation",
    shortDescription: "See how each payment shifts from mostly interest to mostly principal over time.",
    longDescription: "A repayment module that shows how mortgage balance declines, why early payments lean toward interest, and how overpayments change payoff timing.",
    difficulty: "beginner",
    tags: ["finance", "mortgage", "repayment"],
    defaultParams: { loanAmount: 280000, annualRate: 5.2, years: 30, extraMonthlyPayment: 0 },
    controls: [
      { id: "loanAmount", type: "range", label: "Loan amount", min: 80000, max: 500000, step: 5000, unit: " GBP" },
      { id: "annualRate", type: "range", label: "Interest rate", min: 1.5, max: 9, step: 0.1, unit: " %" },
      { id: "years", type: "range", label: "Mortgage term", min: 10, max: 35, step: 1, unit: " years" },
      { id: "extraMonthlyPayment", type: "range", label: "Extra monthly payment", min: 0, max: 1000, step: 25, unit: " GBP" },
    ],
    presets: [
      { id: "standard-30", title: "Standard 30-year", description: "The baseline schedule with no extra overpayment.", patch: { years: 30, extraMonthlyPayment: 0, annualRate: 5.2 } },
      { id: "pay-extra", title: "Pay extra", description: "Add a monthly overpayment to shorten payoff and cut total interest.", patch: { extraMonthlyPayment: 250, years: 30 } },
      { id: "shorter-term", title: "Shorter term", description: "A shorter mortgage term raises payment but reduces interest drag.", patch: { years: 20, extraMonthlyPayment: 0, annualRate: 4.8 } },
    ],
    status: "live",
    createSimulation(p) {
      let s = mortgageState(p, 0, "The mortgage starts at full balance so you can watch principal and interest trade places over time.");
      return {
        getState: () => s,
        setParams(n) {
          p = { ...p, ...n };
          s = mortgageState(p, 0, "Mortgage settings changed, so the repayment schedule restarted from month zero.");
        },
        step() {
          const next = clamp(s.step + 1, 0, s.totalSteps);
          s = mortgageState(
            p,
            next,
            next >= s.totalSteps
              ? "The repayment schedule reached payoff under the current assumptions."
              : `Month ${next}: a new payment reduced balance and changed the interest-versus-principal split.`
          );
          return s;
        },
        reset() {
          s = mortgageState(p, 0, "Mortgage schedule reset to the starting balance.");
          return s;
        },
        isComplete: () => s.step >= s.totalSteps,
      };
    },
    getMetrics: (s) => [
      { label: "Remaining balance", value: fmtC(s.remainingBalance), helper: "Outstanding loan balance" },
      { label: "Scheduled payment", value: fmtC(s.scheduledPayment), helper: "Monthly payment under current settings" },
      { label: "Interest paid", value: fmtC(s.cumulativeInterest), helper: "Total interest paid so far" },
      { label: "Projected payoff", value: payoffLabel(s.payoffMonth), helper: "Time to clear the loan" },
    ],
    getNarrative: (s, p, mode) => ({
      intro: "Mortgage amortisation explains why early payments feel slow: a large share initially goes to interest rather than principal.",
      now: `At month ${s.step}, the remaining balance is ${fmtC(s.remainingBalance)} and the running interest paid is ${fmtC(s.cumulativeInterest)}.`,
      changed: s.lastEvent,
      notice: mode === "learn" ? "Watch how the balance falls slowly at first, then more quickly later as interest stops dominating each payment." : "Increase extra payment and see how surprisingly much sooner the payoff point arrives.",
      why: `On a ${p.years}-year mortgage, payment timing matters because interest is charged on the remaining balance every month.`,
      tryNext: ["Add an extra monthly payment and compare the payoff timing.", "Shorten the term and notice how the payment rises but the interest total drops."],
    }),
    render: (s, shellState) => mortgageRender(s, shellState),
  };

  function inflationSeries(p) {
    const series = [];
    for (let year = 0; year <= p.years; year += 1) {
      const nominalValue = p.startingAmount * Math.pow(1 + p.annualGrowth / 100, year);
      const priceIndex = Math.pow(1 + p.annualInflation / 100, year);
      const realValue = nominalValue / priceIndex;
      series.push({ year, nominalValue, realValue, priceIndex, inflationGap: nominalValue - realValue });
    }
    return series;
  }

  function inflationState(p, step, msg) {
    const series = inflationSeries(p);
    const idx = clamp(step, 0, series.length - 1);
    const cur = series[idx];
    return {
      step: idx,
      totalSteps: series.length - 1,
      nominalValue: cur.nominalValue,
      realValue: cur.realValue,
      priceIndex: cur.priceIndex,
      inflationGap: cur.inflationGap,
      series,
      lastEvent: msg,
    };
  }

  function inflationRender(s, S) {
    const UI = window.LabChartUI || { legend: () => "", tipAttrs: () => "" };
    const chartKey = "inflation-erosion";
    const w = 1000;
    const h = 340;
    const padL = 50;
    const padR = 16;
    const padT = 18;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const visible = s.series.slice(0, s.step + 1);
    const maxY = Math.max(...s.series.map((point) => point.nominalValue), 1);
    const toX = (year) => padL + (year / Math.max(s.totalSteps, 1)) * plotW;
    const toY = (value) => padT + plotH - (value / maxY) * plotH;
    const lineNominal = visible.map((point, idx) => `${idx ? "L" : "M"} ${toX(point.year).toFixed(2)} ${toY(point.nominalValue).toFixed(2)}`).join(" ");
    const lineReal = visible.map((point, idx) => `${idx ? "L" : "M"} ${toX(point.year).toFixed(2)} ${toY(point.realValue).toFixed(2)}`).join(" ");
    const gapFill =
      visible.length > 1
        ? `${lineNominal} ${visible
            .slice()
            .reverse()
            .map((point) => `L ${toX(point.year).toFixed(2)} ${toY(point.realValue).toFixed(2)}`)
            .join(" ")} Z`
        : "";
    const gapStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "gap", { color: "#ff8d66", alpha: 0.18 }) : { visible: true, color: "rgba(255,141,102,0.18)", hex: "#ff8d66" };
    const nominalStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "nominal", { color: "#d9c48e" }) : { visible: true, color: "#d9c48e", hex: "#d9c48e" };
    const realStyle = UI.seriesStyle ? UI.seriesStyle(chartKey, "real", { color: "#8dc7c1" }) : { visible: true, color: "#8dc7c1", hex: "#8dc7c1" };

    return `<div class="viz" data-chart-key="${chartKey}">
      <div class="vizTop">
        <div>
          <div class="label" style="color:var(--cyan)">Finance</div>
          <div class="vizTitle">Inflation erosion: headline value versus real value</div>
        </div>
        <div class="soft note" style="max-width:300px">
          ${S.mode === "learn" ? "The shaded band is the purchasing-power loss created by inflation over time." : "Cleaner inflation view focused on the widening real-value gap."}
          <br><span class="muted">Year ${s.step}/${s.totalSteps}</span>
        </div>
        ${UI.legend([
          { id: "gap", label: "Inflation erosion gap", color: "#ff8d66", kind: "fill" },
          { id: "nominal", label: "Nominal value", color: "#d9c48e", kind: "line" },
          { id: "real", label: "Real value", color: "#8dc7c1", kind: "line" },
        ])}
      </div>
      <svg viewBox="0 0 1000 340">
        ${[0, 1, 2, 3, 4]
          .map((i) => {
            const y = padT + (plotH / 4) * i;
            const value = ((maxY * (4 - i)) / 4) / 1000;
            return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(255,255,255,.08)" />
              <text x="${padL - 8}" y="${y + 4}" fill="rgba(255,255,255,.55)" font-size="10" text-anchor="end">GBP ${value.toFixed(0)}k</text>`;
          })
          .join("")}
        ${gapStyle.visible && gapFill ? `<path d="${gapFill}" fill="${gapStyle.color}" stroke="none" />` : ""}
        ${nominalStyle.visible ? `<path d="${lineNominal}" fill="none" stroke="${nominalStyle.color}" stroke-width="3" />` : ""}
        ${realStyle.visible ? `<path d="${lineReal}" fill="none" stroke="${realStyle.color}" stroke-width="3.5" />` : ""}
        ${visible
          .map((point, idx) => {
            const x = toX(point.year);
            const yNominal = toY(point.nominalValue);
            const yReal = toY(point.realValue);
            return `${gapStyle.visible && idx !== 0 ? `<line x1="${x}" y1="${yReal}" x2="${x}" y2="${yNominal}" stroke="${UI.rgbaFromHex ? UI.rgbaFromHex(gapStyle.hex, 0.22) : "rgba(255,141,102,0.22)"}" stroke-width="2" />` : ""}
              ${nominalStyle.visible ? `<circle cx="${x}" cy="${yNominal}" r="4.5" fill="${nominalStyle.color}" />` : ""}
              ${realStyle.visible ? `<circle cx="${x}" cy="${yReal}" r="4.5" fill="${realStyle.color}" />` : ""}
              <rect
                x="${x - 10}"
                y="${padT}"
                width="20"
                height="${plotH}"
                fill="transparent"
                pointer-events="all"
                ${UI.tipAttrs({
                  kicker: `Year ${point.year}`,
                  title: "Nominal value versus purchasing power",
                  rows: [
                    { label: "Nominal value", value: fmtC(point.nominalValue) },
                    { label: "Real value", value: fmtC(point.realValue) },
                    { label: "Inflation gap", value: fmtC(point.inflationGap) },
                    { label: "Price level", value: `${point.priceIndex.toFixed(2)}x` },
                  ],
                  footer: "The gap widens when prices rise faster than the money itself grows.",
                })}
              />`;
          })
          .join("")}
      </svg>
      <div class="notes">
        <div class="soft note"><b>Gold</b> shows the headline amount. <b>Teal</b> shows what that amount is still worth after inflation. Hover each year to quantify the hidden erosion.</div>
        <div class="soft note">The shaded coral band is the purchasing-power loss. This reads more directly than a separate bar axis because all quantities stay in the same money unit.</div>
        <div class="soft note">${S.compare ? "Compare mode can later contrast two inflation regimes directly." : "Future compare can overlay low- versus high-inflation environments."}</div>
      </div>
    </div>`;
  }

  const inflation = {
    id: "inflation-erosion",
    dimension: "finance",
    title: "Inflation Erosion",
    shortDescription: "Compare nominal growth with real purchasing power and see what inflation quietly removes.",
    longDescription: "A purchasing-power module that makes inflation visible by tracking the widening gap between nominal amounts and inflation-adjusted value.",
    difficulty: "beginner",
    tags: ["finance", "inflation", "purchasing power"],
    defaultParams: { startingAmount: 10000, annualInflation: 3.5, annualGrowth: 1, years: 20 },
    controls: [
      { id: "startingAmount", type: "range", label: "Starting amount", min: 1000, max: 50000, step: 1000, unit: " GBP" },
      { id: "annualInflation", type: "range", label: "Annual inflation", min: 0.5, max: 10, step: 0.1, unit: " %" },
      { id: "annualGrowth", type: "range", label: "Nominal growth", min: 0, max: 12, step: 0.1, unit: " %" },
      { id: "years", type: "range", label: "Years", min: 5, max: 35, step: 1, unit: " years" },
    ],
    presets: [
      { id: "cash-savings", title: "Cash savings", description: "Flat or low-growth cash steadily loses purchasing power under inflation.", patch: { annualGrowth: 0.5, annualInflation: 4.5, years: 20 } },
      { id: "keeps-up", title: "Keeps up", description: "Nominal growth roughly matches inflation, so real value holds steadier.", patch: { annualGrowth: 4, annualInflation: 4, years: 18 } },
      { id: "outruns-inflation", title: "Outruns inflation", description: "Stronger nominal growth can still build real purchasing power after inflation.", patch: { annualGrowth: 7, annualInflation: 3, years: 20 } },
    ],
    status: "live",
    createSimulation(p) {
      let s = inflationState(p, 0, "The comparison starts with nominal and real value aligned before inflation has had time to bite.");
      return {
        getState: () => s,
        setParams(n) {
          p = { ...p, ...n };
          s = inflationState(p, 0, "Inflation assumptions changed, so the purchasing-power timeline restarted from year zero.");
        },
        step() {
          const next = clamp(s.step + 1, 0, s.totalSteps);
          s = inflationState(
            p,
            next,
            next >= s.totalSteps
              ? "The full inflation horizon has been applied to the amount."
              : `Year ${next}: price growth changed the gap between nominal value and real purchasing power.`
          );
          return s;
        },
        reset() {
          s = inflationState(p, 0, "Inflation comparison reset to the starting year.");
          return s;
        },
        isComplete: () => s.step >= s.totalSteps,
      };
    },
    getMetrics: (s) => [
      { label: "Nominal value", value: fmtC(s.nominalValue), helper: "Headline amount before inflation adjustment" },
      { label: "Real value", value: fmtC(s.realValue), helper: "Inflation-adjusted purchasing power" },
      { label: "Inflation gap", value: fmtC(s.inflationGap), helper: "Difference between nominal and real value" },
      { label: "Price level", value: `${s.priceIndex.toFixed(2)}x`, helper: "How much the general price level has multiplied" },
    ],
    getNarrative: (s, p, mode) => ({
      intro: "Inflation erosion is the quiet gap between how big a number looks and what that number can still buy.",
      now: `At year ${s.step}, the nominal amount is ${fmtC(s.nominalValue)}, but the inflation-adjusted value is ${fmtC(s.realValue)}.`,
      changed: s.lastEvent,
      notice: mode === "learn" ? "Focus on the space opening between the nominal and real lines. That gap is the teaching moment." : "Raise inflation or lower nominal growth and see how quickly purchasing power weakens.",
      why: `If inflation runs at ${fmtP(p.annualInflation, 1)}, flat-looking money values can still hide a real loss in living-standard terms.`,
      tryNext: ["Set nominal growth below inflation and watch the real line slide backward.", "Push nominal growth above inflation and see when real purchasing power starts compounding upward."],
    }),
    render: (s, shellState) => inflationRender(s, shellState),
  };

  replaceModule(mortgage);
  replaceModule(inflation);
})();
