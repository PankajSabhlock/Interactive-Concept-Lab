(() => {
  const V = window.LabVisual, D = V.D, clamp = D.clamp, fmtD = D.fmtD;
  const sim = (maker, params, start) => {
    let state = maker(params, 0, start);
    return {
      getState: () => state,
      setParams(next) { params = { ...params, ...next }; state = maker(params, 0, "Settings changed, so the scene reset."); },
      step() {
        const next = clamp(state.step + 1, 0, state.totalSteps);
        state = maker(params, next, next >= state.totalSteps ? "The guided pass finished, but touch interaction remains live." : "Another step advanced the scene's motion.");
        return state;
      },
      reset() { state = maker(params, 0, "The scene returned to its opening arrangement."); return state; },
      isComplete: () => state.step >= state.totalSteps,
    };
  };

  const dotState = (p, step, lastEvent) => ({ step: clamp(step, 0, p.steps), totalSteps: p.steps, density: p.columns * p.rows, motion: p.amplitude * (p.scroll + p.pointerLift), lastEvent });
  const dotGridPulse = {
    id: "dot-grid-pulse", dimension: "transitions-visualizations", title: "Dot Grid Pulse",
    shortDescription: "A responsive dot matrix where waves, pressure zones, and touch create a living halftone field.",
    longDescription: "A tactile grid study inspired by dot-wave examples, rebuilt as an interactive pulse field with scrolling motion and local touch distortion.",
    difficulty: "beginner", tags: ["dots", "grid", "waves", "halftone", "interactive"],
    defaultParams: { columns: 22, rows: 12, amplitude: 0.9, scroll: 0.8, pointerLift: 1.1, steps: 220 },
    controls: [
      { id: "columns", type: "range", label: "Columns", min: 10, max: 32, step: 1, unit: "" },
      { id: "rows", type: "range", label: "Rows", min: 6, max: 18, step: 1, unit: "" },
      { id: "amplitude", type: "range", label: "Amplitude", min: 0.2, max: 1.8, step: 0.05, unit: "" },
      { id: "scroll", type: "range", label: "Scroll", min: 0, max: 1.8, step: 0.05, unit: "" },
      { id: "pointerLift", type: "range", label: "Touch lift", min: 0.2, max: 2.2, step: 0.05, unit: "" },
    ],
    presets: [
      { id: "quiet-matrix", title: "Quiet matrix", description: "Cleaner spacing and slower pulsing.", patch: { columns: 18, rows: 10, amplitude: 0.55, scroll: 0.35, pointerLift: 0.8 } },
      { id: "signal-field", title: "Signal field", description: "Balanced dot motion with clear touch response.", patch: { columns: 22, rows: 12, amplitude: 0.9, scroll: 0.8, pointerLift: 1.1 } },
      { id: "pressure-wall", title: "Pressure wall", description: "Denser dots and stronger pointer influence.", patch: { columns: 28, rows: 15, amplitude: 1.2, scroll: 1.1, pointerLift: 1.8 } },
    ],
    status: "live", createSimulation(params) { return sim(dotState, params, "The grid starts even so local changes are easy to notice."); },
    getMetrics: (s, p) => [{ label: "Dots", value: fmtD(s.density, 0), helper: "Active points in the field" }, { label: "Motion", value: fmtD(s.motion, 2), helper: "Combined traveling wave and touch lift" }, { label: "Rows", value: fmtD(p.rows, 0), helper: "Vertical dot layers" }],
    getNarrative: (s, p, mode) => ({ intro: "Dot Grid Pulse recreates the feel of a responsive dot-wave wall, but keeps it touch-first and easy to tune inside the lab shell.", now: `The field is running ${fmtD(p.columns, 0)} by ${fmtD(p.rows, 0)} dots with amplitude ${fmtD(p.amplitude, 2)}.`, changed: s.lastEvent, notice: mode === "learn" ? "Pause over one cluster and watch the surrounding rings of scale change." : "Use more columns for texture, but keep amplitude moderate if you want the pattern to stay readable.", why: "A dot field turns abstract wave math into something tactile and immediately satisfying.", tryNext: ["Try Quiet matrix for the cleanest halftone feel.", "Use Pressure wall if you want stronger touch deformation."] }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations", title: "Traveling dot field", accent: "var(--cyan)", hint: "Hover or press to swell the nearby dots.",
        hud: (s, p, shell) => shell.play ? "Dot pulse is active" : "Dot pulse is paused but touch-reactive",
        sub: (s, p) => `${fmtD(p.columns, 0)} x ${fmtD(p.rows, 0)} | Motion ${fmtD(s.motion, 2)}`,
        modeNote: (s, p, shell) => shell.mode === "learn" ? "Watch a local patch of dots first, then zoom out mentally to the traveling wave." : "Touch acts like a pressure source, not a paintbrush.",
        body: (s, p) => `Columns and rows shape the lattice, amplitude drives how much sizes change, and touch lift determines how strongly your pointer locally swells the field.`,
        compareNote: (s, p, shell) => shell.compare ? "Compare mode can later contrast a quiet and high-pressure dot wall." : "A future compare view can replay the same touch path across two matrix densities.",
        init() { return {}; },
        draw({ ctx, w, h, t, p, params, shell }) {
          const padX = w * 0.05, padY = h * 0.12, cellX = (w - padX * 2) / Math.max(params.columns - 1, 1), cellY = (h - padY * 2) / Math.max(params.rows - 1, 1);
          ctx.fillStyle = "rgba(250,250,250,1)";
          ctx.fillRect(0, 0, w, h);
          for (let row = 0; row < params.rows; row += 1) {
            for (let col = 0; col < params.columns; col += 1) {
              const x = padX + col * cellX, y = padY + row * cellY;
              const wave = Math.sin(col * 0.56 + t * params.scroll * (shell.play ? 2.1 : 0.4)) + Math.cos(row * 0.7 + t * params.scroll * (shell.play ? 1.4 : 0.2));
              let lift = wave * params.amplitude * 0.8;
              if (p.active) {
                const dx = x - p.x, dy = y - p.y, dist = Math.sqrt(dx * dx + dy * dy);
                lift += Math.max(0, 1 - dist / 180) * params.pointerLift * 2.3;
              }
              ctx.fillStyle = "rgba(10,10,10,0.96)";
              ctx.beginPath(); ctx.arc(x, y, Math.max(1.8, 2.4 + lift * 2.2), 0, Math.PI * 2); ctx.fill();
            }
          }
        },
      });
    },
  };

  const causticState = (p, step, lastEvent) => ({ step: clamp(step, 0, p.steps), totalSteps: p.steps, shimmer: p.intensity * p.refraction, lattice: p.lineCount * p.drift * 0.12, lastEvent });
  const waterCausticsLab = {
    id: "water-caustics-lab", dimension: "transitions-visualizations", title: "Water Caustics Lab",
    shortDescription: "Shimmering underwater caustic lines drift across a pool and tighten around your touch.",
    longDescription: "A light-pattern study inspired by water caustics references, rebuilt as a layered 2D caustic field with touch-driven refraction ripples.",
    difficulty: "intermediate", tags: ["caustics", "water", "light", "shimmer", "pool"],
    defaultParams: { lineCount: 18, intensity: 0.9, refraction: 1, drift: 0.7, poolTint: 0.8, steps: 220 },
    controls: [
      { id: "lineCount", type: "range", label: "Line bands", min: 8, max: 28, step: 1, unit: "" },
      { id: "intensity", type: "range", label: "Intensity", min: 0.2, max: 1.8, step: 0.05, unit: "" },
      { id: "refraction", type: "range", label: "Refraction", min: 0.3, max: 1.8, step: 0.05, unit: "" },
      { id: "drift", type: "range", label: "Drift", min: 0, max: 1.6, step: 0.05, unit: "" },
      { id: "poolTint", type: "range", label: "Pool tint", min: 0.2, max: 1.4, step: 0.05, unit: "" },
    ],
    presets: [
      { id: "shallow-pool", title: "Shallow pool", description: "Clearer brighter caustics with a lighter tint.", patch: { lineCount: 16, intensity: 1.1, refraction: 0.9, drift: 0.55, poolTint: 1.05 } },
      { id: "glass-water", title: "Glass water", description: "Balanced shimmer and slower pattern drift.", patch: { lineCount: 18, intensity: 0.9, refraction: 1, drift: 0.7, poolTint: 0.8 } },
      { id: "sun-splinter", title: "Sun splinter", description: "Sharper lines and a stronger refractive response.", patch: { lineCount: 24, intensity: 1.35, refraction: 1.5, drift: 1.05, poolTint: 0.9 } },
    ],
    status: "live", createSimulation(params) { return sim(causticState, params, "The pool starts calm so the light lattice is easy to read."); },
    getMetrics: (s, p) => [{ label: "Shimmer", value: fmtD(s.shimmer, 2), helper: "Combined brightness and refraction" }, { label: "Bands", value: fmtD(p.lineCount, 0), helper: "Caustic ribbons across the pool" }, { label: "Drift", value: fmtD(s.lattice, 2), helper: "How much the light web travels" }],
    getNarrative: (s, p, mode) => ({ intro: "Water Caustics Lab brings the feel of refracted pool light into the app without copying a 3D shader directly, keeping it modular and tweakable in canvas.", now: `The pool is running ${fmtD(p.lineCount, 0)} light bands with intensity ${fmtD(p.intensity, 2)} and refraction ${fmtD(p.refraction, 2)}.`, changed: s.lastEvent, notice: mode === "learn" ? "Touch lightly and watch the light web tighten before it relaxes back out." : "Higher refraction sharpens the lattice quickly, so pair it with lower drift if you want elegance over noise.", why: "Caustics add a more premium light-behavior study to the visualization set.", tryNext: ["Use Shallow pool for the clearest summer-water feel.", "Switch to Sun splinter for a brighter more dramatic surface."] }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations", title: "Shimmering underwater light", accent: "var(--mint)", hint: "Touch to tighten the light lattice.",
        hud: (s, p, shell) => shell.play ? "Caustic shimmer is active" : "Caustic shimmer is paused but touch-reactive",
        sub: (s, p) => `Shimmer ${fmtD(s.shimmer, 2)} | Bands ${fmtD(p.lineCount, 0)}`,
        modeNote: (s, p, shell) => shell.mode === "learn" ? "Look at the line intersections first. That is where the caustic feeling becomes most visible." : "Touch works like a local refractive lens in the pool.",
        body: (s, p) => `Line count shapes the lattice, intensity controls brightness, refraction sharpens the pattern, and pool tint changes the depth mood of the water.`,
        compareNote: (s, p, shell) => shell.compare ? "Compare mode can later contrast a shallow and deep water light field." : "A future compare view can replay the same touch ripple across two caustic settings.",
        init() { return {}; },
        draw({ ctx, w, h, t, p, params, shell }) {
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, `rgba(6,36,54,${0.88 + params.poolTint * 0.08})`);
          bg.addColorStop(1, "rgba(2,17,29,1)");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          const lx = p.active ? p.x : w * (0.52 + Math.sin(t * 0.3) * 0.08), ly = p.active ? p.y : h * (0.42 + Math.cos(t * 0.26) * 0.05);
          for (let band = 0; band < params.lineCount; band += 1) {
            const yBase = (band / Math.max(params.lineCount - 1, 1)) * h;
            ctx.strokeStyle = `rgba(186,230,253,${0.04 + params.intensity * 0.045})`;
            ctx.lineWidth = 1.1 + params.intensity * 0.65;
            ctx.beginPath();
            for (let x = -20; x <= w + 20; x += 14) {
              const dx = x - lx, dy = yBase - ly, dist = Math.sqrt(dx * dx + dy * dy) + 1;
              const lens = p.active ? Math.max(0, 1 - dist / 220) * params.refraction * 24 : 0;
              const y = yBase + Math.sin(x * 0.018 + band * 0.7 + t * params.drift * (shell.play ? 1.4 : 0.2)) * 18 * params.refraction + Math.cos(x * 0.041 - band * 0.45 + t * params.drift * 0.7) * 9 * params.intensity - lens;
              if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        },
      });
    },
  };

  const pointWaveState = (p, step, lastEvent) => ({ step: clamp(step, 0, p.steps), totalSteps: p.steps, field: p.columns * p.rows, swell: p.height * (p.drift + p.pointerLift), lastEvent });
  const pointWaveCanopy = {
    id: "point-wave-canopy", dimension: "transitions-visualizations", title: "Point Wave Canopy",
    shortDescription: "A depthy point-wave landscape that rises and falls like a calm digital sea.",
    longDescription: "A point-field surface inspired by wave-grid examples, rebuilt as a layered canopy of points with touch-driven swells and depth shading.",
    difficulty: "intermediate", tags: ["points", "waves", "surface", "ambient", "depth"],
    defaultParams: { columns: 26, rows: 18, height: 0.9, drift: 0.7, perspective: 1, pointerLift: 1, steps: 220 },
    controls: [
      { id: "columns", type: "range", label: "Columns", min: 12, max: 36, step: 1, unit: "" },
      { id: "rows", type: "range", label: "Rows", min: 10, max: 26, step: 1, unit: "" },
      { id: "height", type: "range", label: "Wave height", min: 0.2, max: 1.8, step: 0.05, unit: "" },
      { id: "drift", type: "range", label: "Drift", min: 0, max: 1.6, step: 0.05, unit: "" },
      { id: "perspective", type: "range", label: "Perspective", min: 0.6, max: 1.5, step: 0.05, unit: "" },
      { id: "pointerLift", type: "range", label: "Touch lift", min: 0.2, max: 2, step: 0.05, unit: "" },
    ],
    presets: [
      { id: "glass-plane", title: "Glass plane", description: "A cleaner calmer point surface.", patch: { columns: 22, rows: 14, height: 0.55, drift: 0.35, perspective: 0.9, pointerLift: 0.8 } },
      { id: "tidal-grid", title: "Tidal grid", description: "Balanced swell and readable point depth.", patch: { columns: 26, rows: 18, height: 0.9, drift: 0.7, perspective: 1, pointerLift: 1 } },
      { id: "night-canopy", title: "Night canopy", description: "Denser field and stronger lift for a more dramatic scene.", patch: { columns: 32, rows: 22, height: 1.25, drift: 1.05, perspective: 1.2, pointerLift: 1.5 } },
    ],
    status: "live", createSimulation(params) { return sim(pointWaveState, params, "The canopy starts flat enough for the first swell to read clearly."); },
    getMetrics: (s, p) => [{ label: "Points", value: fmtD(s.field, 0), helper: "Visible points in the surface" }, { label: "Swell", value: fmtD(s.swell, 2), helper: "Combined wave height and interaction lift" }, { label: "Perspective", value: fmtD(p.perspective, 2), helper: "Depth compression through the field" }],
    getNarrative: (s, p, mode) => ({ intro: "Point Wave Canopy gives the app a calm digital-surface scene inspired by point-wave fields, but shaped to stay maintainable in the current modular canvas system.", now: `The canopy is running ${fmtD(p.columns, 0)} by ${fmtD(p.rows, 0)} points with height ${fmtD(p.height, 2)}.`, changed: s.lastEvent, notice: mode === "learn" ? "Touch near the lower half of the field. The perspective makes the swell read more clearly there." : "Use perspective and height together. Too much of both can make the surface harder to read.", why: "A point-wave field adds depth and atmosphere without losing the app's touch-first feel.", tryNext: ["Use Glass plane for the most minimal point surface.", "Load Night canopy for a denser and more cinematic field."] }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations", title: "Depthy point surface", accent: "var(--cyan)", hint: "Touch the field to raise a local swell.",
        hud: (s, p, shell) => shell.play ? "Surface drift is active" : "Surface is paused but touch-reactive",
        sub: (s, p) => `${fmtD(p.columns, 0)} x ${fmtD(p.rows, 0)} | Swell ${fmtD(s.swell, 2)}`,
        modeNote: (s, p, shell) => shell.mode === "learn" ? "Read the rows front to back. Perspective is part of the lesson here." : "Touch works like a local lift in the surface, not a direct drag.",
        body: (s, p) => `Wave height controls vertical energy, drift keeps the surface moving, perspective changes depth compression, and touch lift creates a local rising mound in the canopy.`,
        compareNote: (s, p, shell) => shell.compare ? "Compare mode can later contrast a flat glass plane and a dramatic night canopy." : "A future compare view can replay the same swell across two surface densities.",
        init() { return {}; },
        draw({ ctx, w, h, t, p, params, shell }) {
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, "rgba(3,7,18,1)");
          bg.addColorStop(1, "rgba(7,24,44,1)");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          const topY = h * 0.18, bottomY = h * 0.82;
          for (let row = 0; row < params.rows; row += 1) {
            const rowT = row / Math.max(params.rows - 1, 1);
            const y = topY + rowT * (bottomY - topY);
            const rowWidth = w * (0.2 + rowT * 0.76 * params.perspective);
            const left = w * 0.5 - rowWidth * 0.5;
            for (let col = 0; col < params.columns; col += 1) {
              const colT = col / Math.max(params.columns - 1, 1), x = left + colT * rowWidth;
              let lift = Math.sin(colT * Math.PI * 4 + t * params.drift * (shell.play ? 1.6 : 0.2)) * params.height * 10 + Math.cos(rowT * Math.PI * 3 + t * params.drift * 0.9) * params.height * 8;
              if (p.active) {
                const dx = x - p.x, dy = y - p.y, dist = Math.sqrt(dx * dx + dy * dy);
                lift += Math.max(0, 1 - dist / 190) * params.pointerLift * 24;
              }
              ctx.fillStyle = `hsla(${186 + rowT * 44}, 88%, ${60 + rowT * 18}%, ${0.4 + rowT * 0.45})`;
              ctx.beginPath(); ctx.arc(x, y - lift, 1.2 + rowT * 1.8 + Math.max(0, lift) * 0.015, 0, Math.PI * 2); ctx.fill();
            }
          }
        },
      });
    },
  };

  V.upsert(dotGridPulse, "bezier-ribbon-lab", "after");
  V.upsert(waterCausticsLab, "dot-grid-pulse", "after");
  V.upsert(pointWaveCanopy, "water-caustics-lab", "after");
})();
