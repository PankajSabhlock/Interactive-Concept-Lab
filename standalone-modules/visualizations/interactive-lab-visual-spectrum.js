(() => {
  const V = window.LabVisual, D = V.D, clamp = D.clamp, fmtD = D.fmtD;
  const palettes = {
    ocean: ["#34d399", "#0ea5e9"],
    sunset: ["#fb7185", "#f59e0b"],
    neon: ["#8b5cf6", "#22d3ee"],
    citrus: ["#a3e635", "#f97316"],
  };
  const rgb = (hex) => ({ r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16) });
  const mix = (a, b, t) => {
    const x = rgb(a), y = rgb(b);
    return `rgba(${Math.round(x.r + (y.r - x.r) * t)},${Math.round(x.g + (y.g - x.g) * t)},${Math.round(x.b + (y.b - x.b) * t)},0.96)`;
  };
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

  const interpolationState = (p, step, lastEvent) => ({ step: clamp(step, 0, p.steps), totalSteps: p.steps, smoothness: p.blend * p.bandCount, tempo: p.drift * (p.contrast + 0.8), lastEvent });
  const colorInterpolationStudio = {
    id: "color-interpolation-studio", dimension: "transitions-visualizations", title: "Color Interpolation Studio",
    shortDescription: "A living gradient field where bands fade between palettes and bend around your touch.",
    longDescription: "A palette-driven color interpolation scene inspired by spectrum studies, rebuilt as a live animated studio with touch-reactive blending.",
    difficulty: "beginner", tags: ["color", "gradient", "spectrum", "calm", "interactive"],
    defaultParams: { palette: "ocean", bandCount: 10, blend: 0.8, drift: 0.7, contrast: 0.9, steps: 220 },
    controls: [
      { id: "palette", type: "select", label: "Palette", options: [{ label: "Ocean", value: "ocean" }, { label: "Sunset", value: "sunset" }, { label: "Neon", value: "neon" }, { label: "Citrus", value: "citrus" }] },
      { id: "bandCount", type: "range", label: "Bands", min: 5, max: 18, step: 1, unit: "" },
      { id: "blend", type: "range", label: "Blend", min: 0.2, max: 1.4, step: 0.05, unit: "" },
      { id: "drift", type: "range", label: "Drift", min: 0, max: 1.6, step: 0.05, unit: "" },
      { id: "contrast", type: "range", label: "Contrast", min: 0.3, max: 1.8, step: 0.05, unit: "" },
    ],
    presets: [
      { id: "quiet-sea", title: "Quiet sea", description: "Cool water tones with broad soft transitions.", patch: { palette: "ocean", bandCount: 9, blend: 0.92, drift: 0.45, contrast: 0.8 } },
      { id: "sunset-poster", title: "Sunset poster", description: "Warmer transitions with stronger separation between bands.", patch: { palette: "sunset", bandCount: 11, blend: 0.72, drift: 0.65, contrast: 1.2 } },
      { id: "neon-ladder", title: "Neon ladder", description: "Sharper electric interpolation with livelier drift.", patch: { palette: "neon", bandCount: 13, blend: 0.6, drift: 1.15, contrast: 1.4 } },
    ],
    status: "live", createSimulation(params) { return sim(interpolationState, params, "The interpolation field starts stable so palette changes stay easy to read."); },
    getMetrics: (s, p) => [{ label: "Bands", value: fmtD(p.bandCount, 0), helper: "Interpolated stripes across the field" }, { label: "Smoothness", value: fmtD(s.smoothness, 1), helper: "How continuous the palette transition feels" }, { label: "Tempo", value: fmtD(s.tempo, 2), helper: "How quickly the gradient breathes" }],
    getNarrative: (s, p, mode) => ({ intro: "Color Interpolation Studio turns static palette examples into a gentle animated field that still teaches how intermediate hues emerge.", now: `The field is using the ${p.palette} palette with ${fmtD(p.bandCount, 0)} bands and blend ${fmtD(p.blend, 2)}.`, changed: s.lastEvent, notice: mode === "learn" ? "Move slowly across the stripes and watch the midpoint colors shift before the endpoints feel different." : "Use contrast and blend together. Their relationship matters more than either slider alone.", why: "This makes color transition feel alive instead of frozen, while staying visually simple and readable.", tryNext: ["Load Quiet sea for the calmest spectrum study.", "Use Neon ladder if you want stronger band identity and livelier motion."] }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations", title: "Living spectrum bands", accent: "var(--mint)", hint: "Sweep across the spectrum to bend the midpoint colors.",
        hud: (s, p, shell) => shell.play ? "Gradient drift is active" : "Gradient is paused but touch-reactive",
        sub: (s, p) => `${p.palette} palette | Smoothness ${fmtD(s.smoothness, 1)}`,
        modeNote: (s, p, shell) => shell.mode === "learn" ? "Focus on the in-between colors. They are the whole lesson here." : "Touch nudges the midpoint, so the stripes feel more like a living ramp than a static swatch.",
        body: (s, p) => `Band count controls visual rhythm, blend controls how gentle the transition feels, and contrast controls how strongly each stripe keeps its own identity.`,
        compareNote: (s, p, shell) => shell.compare ? "Compare mode can later place two palette ramps side by side." : "A future compare view can contrast smooth and high-contrast interpolation with the same gesture path.",
        init() { return {}; },
        draw({ ctx, w, h, t, p, params, shell }) {
          const pair = palettes[params.palette] || palettes.ocean;
          const bandHeight = h / params.bandCount;
          const bias = p.active ? (p.x / Math.max(w, 1) - 0.5) * 0.35 : 0;
          const drift = shell.play ? t * params.drift * 0.4 : 0;
          ctx.fillStyle = "rgba(6,10,18,1)";
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < params.bandCount; i += 1) {
            const center = params.bandCount <= 1 ? 0.5 : i / (params.bandCount - 1);
            const wave = Math.sin(drift + i * 0.6 + bias * Math.PI * 2) * 0.18 * params.drift;
            const eased = V.clamp01(center * (0.7 + params.contrast * 0.3) + wave + bias + (0.5 - center) * (1 - params.blend) * 0.35);
            const y = i * bandHeight;
            ctx.fillStyle = mix(pair[0], pair[1], eased);
            ctx.fillRect(0, y, w, bandHeight + 1);
          }
          if (p.active) {
            ctx.strokeStyle = "rgba(255,255,255,0.18)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(p.x, 0);
            ctx.lineTo(p.x, h);
            ctx.stroke();
          }
        },
      });
    },
  };

  const wheelState = (p, step, lastEvent) => ({ step: clamp(step, 0, p.steps), totalSteps: p.steps, spread: p.segments * p.radiusScale, spin: p.spin * (p.hueOffset + 1), lastEvent });
  const colorWheelStudio = {
    id: "color-wheel-studio", dimension: "transitions-visualizations", title: "Color Wheel Studio",
    shortDescription: "A touch-twist color wheel with orbiting hues, spoke labels, and animated spectral balance.",
    longDescription: "A color wheel scene inspired by classic hue-circle examples, rebuilt as a playful orbiting wheel you can twist and rebalance with touch.",
    difficulty: "beginner", tags: ["color wheel", "spectrum", "education", "playful", "touch"],
    defaultParams: { segments: 12, spin: 0.6, radiusScale: 1, hueOffset: 0.4, pulse: 0.7, steps: 220 },
    controls: [
      { id: "segments", type: "range", label: "Segments", min: 6, max: 18, step: 1, unit: "" },
      { id: "spin", type: "range", label: "Spin", min: 0, max: 1.8, step: 0.05, unit: "" },
      { id: "radiusScale", type: "range", label: "Radius", min: 0.7, max: 1.25, step: 0.05, unit: "" },
      { id: "hueOffset", type: "range", label: "Hue shift", min: 0, max: 1.2, step: 0.05, unit: "" },
      { id: "pulse", type: "range", label: "Pulse", min: 0, max: 1.5, step: 0.05, unit: "" },
    ],
    presets: [
      { id: "teaching-wheel", title: "Teaching wheel", description: "A cleaner slower wheel for reading hue relationships.", patch: { segments: 12, spin: 0.2, radiusScale: 0.95, hueOffset: 0.25, pulse: 0.35 } },
      { id: "gallery-wheel", title: "Gallery wheel", description: "Balanced orbit and mild pulsing.", patch: { segments: 12, spin: 0.6, radiusScale: 1, hueOffset: 0.4, pulse: 0.7 } },
      { id: "festival-wheel", title: "Festival wheel", description: "More segments, brighter pulse, and stronger spin.", patch: { segments: 16, spin: 1.2, radiusScale: 1.1, hueOffset: 0.9, pulse: 1.15 } },
    ],
    status: "live", createSimulation(params) { return sim(wheelState, params, "The wheel starts centered so hue relationships are easy to read."); },
    getMetrics: (s, p) => [{ label: "Segments", value: fmtD(p.segments, 0), helper: "Visible hue stops around the ring" }, { label: "Spread", value: fmtD(s.spread, 1), helper: "How large and roomy the wheel feels" }, { label: "Spin", value: fmtD(s.spin, 2), helper: "Rotational motion through the ring" }],
    getNarrative: (s, p, mode) => ({ intro: "Color Wheel Studio takes a familiar color wheel and makes it tactile, so rotation and hue order feel interactive instead of diagrammatic.", now: `The wheel is running ${fmtD(p.segments, 0)} segments with spin ${fmtD(p.spin, 2)} and pulse ${fmtD(p.pulse, 2)}.`, changed: s.lastEvent, notice: mode === "learn" ? "Drag around the outer ring instead of across the center. It makes the hue shift easier to feel." : "Use more segments for nuance, but keep pulse lower if you want the layout to stay legible.", why: "A live wheel helps users feel hue continuity rather than only reading it as a static reference chart.", tryNext: ["Use Teaching wheel for the clearest hue relationships.", "Switch to Festival wheel if you want a more decorative orbiting display."] }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations", title: "Orbiting hue circle", accent: "var(--sun)", hint: "Sweep around the edge to twist the wheel.",
        hud: (s, p, shell) => shell.play ? "Hue orbit is active" : "Wheel is paused but touch-twist is active",
        sub: (s, p) => `${fmtD(p.segments, 0)} segments | Spin ${fmtD(s.spin, 2)}`,
        modeNote: (s, p, shell) => shell.mode === "learn" ? "Read the circle like a teaching tool first, then treat it like a toy." : "A small drag around the perimeter gives a better twist than a big swipe through the center.",
        body: (s, p) => `Segments define hue resolution, hue shift rotates the spectrum itself, and pulse changes how much the dots breathe in and out over time.`,
        compareNote: (s, p, shell) => shell.compare ? "Compare mode can later contrast a teaching wheel and a decorative wheel." : "A future compare view can align two segment counts under the same twist gesture.",
        init() { return {}; },
        draw({ ctx, w, h, t, p, params, shell }) {
          const cx = w * 0.5, cy = h * 0.54, radius = Math.min(w, h) * 0.28 * params.radiusScale;
          const twist = p.active ? Math.atan2(p.y - cy, p.x - cx) * 0.2 : 0;
          const spin = shell.play ? t * params.spin * 0.35 : 0;
          ctx.fillStyle = "rgba(249,250,251,1)";
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < params.segments; i += 1) {
            const base = i / params.segments;
            const angle = base * Math.PI * 2 + spin + twist - Math.PI / 2;
            const hue = ((base + params.hueOffset * 0.18 + spin * 0.08) * 360) % 360;
            const pulse = 1 + Math.sin(t * (1 + params.pulse) + i * 0.4) * params.pulse * 0.09;
            const x = cx + Math.cos(angle) * radius, y = cy + Math.sin(angle) * radius;
            ctx.strokeStyle = "rgba(15,23,42,0.08)";
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
            ctx.fillStyle = `hsl(${hue}, 86%, 54%)`;
            ctx.beginPath(); ctx.arc(x, y, 16 * pulse, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = "rgba(15,23,42,0.92)";
          ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
        },
      });
    },
  };

  const bezierState = (p, step, lastEvent) => ({ step: clamp(step, 0, p.steps), totalSteps: p.steps, flow: p.ribbonCount * p.drift * 0.18, bend: p.curvature * p.spread, lastEvent });
  const bezierRibbonLab = {
    id: "bezier-ribbon-lab", dimension: "transitions-visualizations", title: "Bezier Ribbon Lab",
    shortDescription: "Rainbow bezier ribbons arc across a dark stage and bend toward your pointer.",
    longDescription: "A ribbon-based drawing scene inspired by curve studies, rebuilt as an animated bezier lab with touch-guided control points.",
    difficulty: "beginner", tags: ["bezier", "curves", "ribbons", "drawing", "creative"],
    defaultParams: { ribbonCount: 13, curvature: 0.9, spread: 1, drift: 0.7, glow: 0.6, steps: 220 },
    controls: [
      { id: "ribbonCount", type: "range", label: "Ribbons", min: 6, max: 20, step: 1, unit: "" },
      { id: "curvature", type: "range", label: "Curvature", min: 0.2, max: 1.8, step: 0.05, unit: "" },
      { id: "spread", type: "range", label: "Spread", min: 0.5, max: 1.6, step: 0.05, unit: "" },
      { id: "drift", type: "range", label: "Drift", min: 0, max: 1.5, step: 0.05, unit: "" },
      { id: "glow", type: "range", label: "Glow", min: 0, max: 1.2, step: 0.05, unit: "" },
    ],
    presets: [
      { id: "lecture-curve", title: "Lecture curve", description: "A clearer calmer curve family for teaching shape change.", patch: { ribbonCount: 10, curvature: 0.7, spread: 0.85, drift: 0.35, glow: 0.35 } },
      { id: "studio-ribbon", title: "Studio ribbon", description: "Balanced curve layering with mild movement.", patch: { ribbonCount: 13, curvature: 0.9, spread: 1, drift: 0.7, glow: 0.6 } },
      { id: "electric-arc", title: "Electric arc", description: "More ribbons, stronger glow, and more dramatic bend.", patch: { ribbonCount: 18, curvature: 1.35, spread: 1.2, drift: 1.1, glow: 0.95 } },
    ],
    status: "live", createSimulation(params) { return sim(bezierState, params, "The ribbon field starts clean so each curve is easy to follow."); },
    getMetrics: (s, p) => [{ label: "Ribbons", value: fmtD(p.ribbonCount, 0), helper: "Curves spanning the field" }, { label: "Flow", value: fmtD(s.flow, 2), helper: "How lively the ribbon family feels" }, { label: "Bend", value: fmtD(s.bend, 2), helper: "How strongly the curve family spreads and arcs" }],
    getNarrative: (s, p, mode) => ({ intro: "Bezier Ribbon Lab turns a static curve example into a living family of arcs, so users can feel control points and spacing through motion.", now: `The ribbon lab is running ${fmtD(p.ribbonCount, 0)} curves with curvature ${fmtD(p.curvature, 2)} and spread ${fmtD(p.spread, 2)}.`, changed: s.lastEvent, notice: mode === "learn" ? "Move near the center of the field. Small pointer shifts reveal how the whole family bends together." : "Push glow and curvature up together if you want a more theatrical arc.", why: "A ribbon study makes bezier ideas feel visual and playful instead of only technical.", tryNext: ["Use Lecture curve for the clearest family of arcs.", "Try Electric arc if you want a more expressive stage."] }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations", title: "Rainbow curve family", accent: "var(--coral)", hint: "Move near the center to bend the ribbons.",
        hud: (s, p, shell) => shell.play ? "Ribbon drift is active" : "Ribbons are paused but pointer bend is active",
        sub: (s, p) => `${fmtD(p.ribbonCount, 0)} ribbons | Bend ${fmtD(s.bend, 2)}`,
        modeNote: (s, p, shell) => shell.mode === "learn" ? "Read the shared arc first, then notice how each ribbon departs from it." : "Touch acts like a moving control point for the whole family.",
        body: (s, p) => `Curvature shapes the main arc, spread controls how far the ribbons fan apart, drift keeps the family alive, and glow makes the stage feel more atmospheric.`,
        compareNote: (s, p, shell) => shell.compare ? "Compare mode can later replay the same pointer path across two curve families." : "A future compare view can contrast a teaching arc and a theatrical arc side by side.",
        init() { return {}; },
        draw({ ctx, w, h, t, p, params, shell }) {
          const cx = p.active ? p.x : w * 0.52, cy = p.active ? p.y : h * 0.46, drift = shell.play ? Math.sin(t * params.drift * 0.6) : 0;
          ctx.fillStyle = "rgba(7,10,15,0.96)";
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < params.ribbonCount; i += 1) {
            const r = params.ribbonCount <= 1 ? 0.5 : i / (params.ribbonCount - 1);
            const offset = (r - 0.5) * h * 0.24 * params.spread;
            const hue = 18 + r * 170;
            ctx.strokeStyle = `hsla(${hue}, 92%, 68%, ${0.5 + params.glow * 0.18})`;
            ctx.lineWidth = 1.4 + r * 1.2;
            ctx.beginPath();
            ctx.moveTo(w * 0.16, h * 0.72 + offset * 0.45);
            ctx.bezierCurveTo(w * (0.34 + drift * 0.05), h * (0.9 - params.curvature * 0.32) + offset * 0.35, cx * 0.62 + w * 0.24, cy * 0.74 + offset * 0.7 - params.curvature * 45, w * 0.84, h * 0.22 + offset);
            ctx.stroke();
          }
        },
      });
    },
  };

  V.upsert(colorInterpolationStudio, "flocking-sky", "after");
  V.upsert(colorWheelStudio, "color-interpolation-studio", "after");
  V.upsert(bezierRibbonLab, "color-wheel-studio", "after");
})();
