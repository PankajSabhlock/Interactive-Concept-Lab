(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function fireflyState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    return {
      step: index,
      totalSteps: params.steps,
      glow: params.glow * params.swarmCount * 0.18,
      drift: params.breeze * (params.attraction + 0.6),
      lastEvent,
    };
  }

  const fireflyGarden = {
    id: "firefly-garden",
    dimension: "transitions-visualizations",
    title: "Firefly Garden",
    shortDescription:
      "A peaceful field of drifting lights that gather, scatter, and pulse around your touch.",
    longDescription:
      "A calm atmospheric module where fireflies drift through a dark garden and respond to soft attraction or brighter scatter.",
    difficulty: "beginner",
    tags: ["peaceful", "lights", "fireflies", "garden", "touch"],
    defaultParams: {
      swarmCount: 44,
      breeze: 0.8,
      attraction: 1.1,
      glow: 0.9,
      twinkle: 0.7,
      steps: 220,
    },
    controls: [
      { id: "swarmCount", type: "range", label: "Fireflies", min: 18, max: 80, step: 2, unit: "" },
      { id: "breeze", type: "range", label: "Breeze", min: 0.1, max: 1.8, step: 0.1, unit: "" },
      { id: "attraction", type: "range", label: "Attraction", min: 0.2, max: 2.2, step: 0.1, unit: "" },
      { id: "glow", type: "range", label: "Glow", min: 0.3, max: 1.5, step: 0.05, unit: "" },
      { id: "twinkle", type: "range", label: "Twinkle", min: 0.1, max: 1.3, step: 0.05, unit: "" },
    ],
    presets: [
      {
        id: "still-meadow",
        title: "Still meadow",
        description: "Fewer fireflies and a very light breeze.",
        patch: { swarmCount: 28, breeze: 0.4, attraction: 0.8, glow: 0.8, twinkle: 0.45 },
      },
      {
        id: "night-garden",
        title: "Night garden",
        description: "Balanced drift with soft responsive clustering.",
        patch: { swarmCount: 44, breeze: 0.8, attraction: 1.1, glow: 0.9, twinkle: 0.7 },
      },
      {
        id: "festival-lanterns",
        title: "Festival lanterns",
        description: "Denser glow and more lively twinkling.",
        patch: { swarmCount: 62, breeze: 1.1, attraction: 1.6, glow: 1.2, twinkle: 1.05 },
      },
    ],
    status: "live",
    createSimulation(params) {
      let state = fireflyState(
        params,
        0,
        "The garden starts quiet so the first touch feels like a gentle invitation."
      );
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = fireflyState(params, 0, "Garden settings changed, so the swarm resettled.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = fireflyState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The guided timeline finished, but the garden remains touch-reactive."
              : "Another step shifted the glow density and drift."
          );
          return state;
        },
        reset() {
          state = fireflyState(params, 0, "The garden returned to its opening hush.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Glow field", value: fmtD(state.glow, 1), helper: "Combined firefly brightness across the garden" },
      { label: "Drift", value: fmtD(state.drift, 2), helper: "How much the breeze nudges the swarm" },
      { label: "Swarm count", value: fmtD(params.swarmCount, 0), helper: "Visible lights in the scene" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "Firefly Garden is designed to be calm first: the lights drift on their own, then gather or scatter when you touch the space.",
      now: `The garden is running ${fmtD(params.swarmCount, 0)} lights with breeze ${fmtD(params.breeze, 1)} and attraction ${fmtD(params.attraction, 1)}.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Move slowly to gather them. Hold down to make the swarm react more dramatically."
          : "Use small gentle passes if you want clustering, and firmer presses if you want scatter bursts.",
      why: "A firefly scene gives the app a softer emotional register while still showing rich emergent motion.",
      tryNext: [
        "Try Still meadow for the calmest feel.",
        "Raise twinkle and glow together if you want a more magical scene.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Calm drifting lights",
        accent: "var(--sun)",
        hint: "Move softly to gather them. Hold to scatter them.",
        hud: (currentState, params, shell) =>
          shell.play ? "The garden is alive" : "The garden is resting but reactive",
        sub: (currentState, params) =>
          `Glow ${fmtD(currentState.glow, 1)} | Drift ${fmtD(currentState.drift, 2)}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "This scene rewards patience more than fast motion."
            : "Gesture strength changes whether the swarm feels welcoming or startled.",
        body: (currentState, params) =>
          `Breeze adds ambient drift, attraction shapes how strongly the lights respond, and twinkle controls how alive the scene feels even when you do nothing.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode can later contrast a quiet meadow and a lively lantern field."
            : "A future compare view can place two garden moods under the same gesture path.",
        init(w, h, params) {
          const random = V.seeded(5001 + params.swarmCount * 13);
          return {
            flies: Array.from({ length: params.swarmCount }, () => ({
              x: w * (0.08 + random() * 0.84),
              y: h * (0.1 + random() * 0.76),
              vx: (random() - 0.5) * 0.4,
              vy: (random() - 0.5) * 0.3,
              pulse: random() * Math.PI * 2,
              size: 1.5 + random() * 2.2,
              hue: 48 + random() * 28,
            })),
          };
        },
        draw({ ctx, scene, w, h, dt, t, touches, params, shell }) {
          const bg = ctx.createLinearGradient(0, 0, w, h);
          bg.addColorStop(0, "rgba(4,10,16,0.98)");
          bg.addColorStop(1, "rgba(3,8,12,1)");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          ctx.fillStyle = "rgba(16,40,32,0.28)";
          ctx.fillRect(0, h * 0.8, w, h * 0.2);

          scene.flies.forEach((fly) => {
            const driftX = Math.sin(t * 0.6 + fly.pulse) * params.breeze * 0.02;
            const driftY = Math.cos(t * 0.5 + fly.pulse * 0.7) * params.breeze * 0.012;

            fly.vx += driftX;
            fly.vy += driftY;

            touches.forEach((touch) => {
              const dx = touch.x - fly.x;
              const dy = touch.y - fly.y;
              const dist = Math.sqrt(dx * dx + dy * dy) + 1;
              const force = (params.attraction * (touch.down ? -110 : 80)) / (dist + 22);
              fly.vx += (dx / dist) * force * 0.001;
              fly.vy += (dy / dist) * force * 0.001;
            });

            fly.vx *= 0.985;
            fly.vy *= 0.985;
            fly.x += (fly.vx * dt) / 16;
            fly.y += (fly.vy * dt) / 16;

            if (fly.x < 0) fly.x = w;
            if (fly.x > w) fly.x = 0;
            if (fly.y < 0) fly.y = h * 0.72;
            if (fly.y > h * 0.82) fly.y = h * 0.08;

            const pulse = 0.45 + Math.sin(t * (1.8 + params.twinkle) + fly.pulse) * 0.35;
            const alpha = (0.28 + pulse * 0.4) * params.glow;

            const gradient = ctx.createRadialGradient(fly.x, fly.y, 0, fly.x, fly.y, 18 + fly.size * 8);
            gradient.addColorStop(0, `hsla(${fly.hue},100%,78%,${alpha})`);
            gradient.addColorStop(1, "rgba(250,204,21,0)");
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(fly.x, fly.y, 18 + fly.size * 8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `hsla(${fly.hue},100%,78%,${0.75 + pulse * 0.18})`;
            ctx.beginPath();
            ctx.arc(fly.x, fly.y, fly.size, 0, Math.PI * 2);
            ctx.fill();
          });
        },
      });
    },
  };

  function auroraState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    return {
      step: index,
      totalSteps: params.steps,
      drift: params.drift * params.bandCount,
      shimmer: params.shimmer * params.amplitude,
      lastEvent,
    };
  }

  const auroraNoiseField = {
    id: "aurora-noise-field",
    dimension: "transitions-visualizations",
    title: "Aurora Noise Field",
    shortDescription:
      "Slow atmospheric bands drift like an aurora and bend around your touch.",
    longDescription:
      "A peaceful ribbon field based on layered waves and touch influence, designed to feel like a calm aurora, dune field, or dreamlike atmosphere.",
    difficulty: "beginner",
    tags: ["aurora", "peaceful", "waves", "atmosphere", "ambient"],
    defaultParams: {
      bandCount: 7,
      amplitude: 0.8,
      drift: 0.7,
      shimmer: 0.6,
      palette: "aurora",
      steps: 220,
    },
    controls: [
      { id: "palette", type: "select", label: "Palette", options: [{ label: "Aurora", value: "aurora" }, { label: "Dawn", value: "dawn" }, { label: "Dusk", value: "dusk" }] },
      { id: "bandCount", type: "range", label: "Bands", min: 4, max: 12, step: 1, unit: "" },
      { id: "amplitude", type: "range", label: "Amplitude", min: 0.3, max: 1.6, step: 0.1, unit: "" },
      { id: "drift", type: "range", label: "Drift", min: 0.1, max: 1.6, step: 0.1, unit: "" },
      { id: "shimmer", type: "range", label: "Shimmer", min: 0, max: 1.4, step: 0.1, unit: "" },
    ],
    presets: [
      {
        id: "north-sky",
        title: "North sky",
        description: "Cool green-blue bands with a steady drift.",
        patch: { palette: "aurora", bandCount: 7, amplitude: 0.8, drift: 0.7, shimmer: 0.6 },
      },
      {
        id: "dawn-breath",
        title: "Dawn breath",
        description: "Warmer bands with a softer shimmer.",
        patch: { palette: "dawn", bandCount: 6, amplitude: 0.7, drift: 0.5, shimmer: 0.35 },
      },
      {
        id: "violet-dusk",
        title: "Violet dusk",
        description: "Richer layered ribbons with more motion.",
        patch: { palette: "dusk", bandCount: 9, amplitude: 1.1, drift: 0.9, shimmer: 0.9 },
      },
    ],
    status: "live",
    createSimulation(params) {
      let state = auroraState(
        params,
        0,
        "The field starts smooth so the first touch reads like a gentle bend in the ribbons."
      );
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = auroraState(params, 0, "Aurora settings changed, so the field reset to a clean drift.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = auroraState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The guided timeline finished, but the ribbons still respond to touch."
              : "Another step deepened the drift and shimmer."
          );
          return state;
        },
        reset() {
          state = auroraState(params, 0, "The aurora field returned to its opening stillness.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Bands", value: fmtD(params.bandCount, 0), helper: "Layered ribbons in the field" },
      { label: "Drift", value: fmtD(state.drift, 2), helper: "Overall motion through the scene" },
      { label: "Shimmer", value: fmtD(state.shimmer, 2), helper: "Fine texture and light variation" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "Aurora Noise Field is an ambient ribbon scene meant for slow visual drift, not hectic interaction.",
      now: `The field is using the ${params.palette} palette with ${fmtD(params.bandCount, 0)} bands and amplitude ${fmtD(params.amplitude, 1)}.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Touch once near the middle and watch how many bands respond together."
          : "Different palettes change the emotional tone more than the structure, so start there.",
      why: "An ambient ribbon field gives the app a calmer visual space that can still feel high-end.",
      tryNext: [
        "Use Dawn breath for the softest palette.",
        "Increase band count and shimmer together if you want a richer sky.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Ambient ribbon atmosphere",
        accent: "var(--mint)",
        hint: "Touch to bend the bands gently.",
        hud: (currentState, params, shell) =>
          shell.play ? "Atmospheric drift is active" : "Field is still but touch-reactive",
        sub: (currentState, params) =>
          `Bands ${fmtD(params.bandCount, 0)} | Shimmer ${fmtD(currentState.shimmer, 2)}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "One light touch is enough. This field is about subtle deformation."
            : "Choose the palette first, then tune the ribbon density and motion.",
        body: (currentState, params) =>
          `Band count controls layering, amplitude controls ribbon height, drift moves the whole field, and shimmer adds a finer animated texture.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode can later place Dawn and Dusk palettes side by side."
            : "A future compare view can contrast the same band structure under different palettes.",
        init() {
          return {};
        },
        draw({ ctx, w, h, t, touches, params }) {
          const palettes = {
            aurora: ["rgba(14,165,233,0.16)", "rgba(52,211,153,0.18)", "rgba(103,232,249,0.14)"],
            dawn: ["rgba(251,146,60,0.16)", "rgba(244,114,182,0.14)", "rgba(253,224,71,0.12)"],
            dusk: ["rgba(168,85,247,0.16)", "rgba(59,130,246,0.14)", "rgba(236,72,153,0.12)"],
          };
          const colors = palettes[params.palette];

          ctx.fillStyle = "rgba(2,6,23,0.98)";
          ctx.fillRect(0, 0, w, h);

          for (let band = 0; band < params.bandCount; band += 1) {
            const baseY = h * (0.14 + (band / params.bandCount) * 0.56);
            ctx.beginPath();
            for (let x = 0; x <= w; x += 18) {
              let influence = 0;
              touches.forEach((touch) => {
                const dx = x - touch.x;
                const falloff = Math.exp(-(dx * dx) / 24000);
                influence += falloff * (touch.down ? 18 : 10);
              });
              const y =
                baseY +
                Math.sin(x * 0.006 + t * params.drift + band * 0.8) * (14 + params.amplitude * 22) +
                Math.cos(x * 0.002 + t * (0.4 + params.shimmer) + band * 1.2) * params.shimmer * 16 +
                influence * Math.sin(t * 1.4 + band);
              if (x === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.lineWidth = 18 - band * 0.8;
            ctx.strokeStyle = colors[band % colors.length];
            ctx.stroke();
          }
        },
      });
    },
  };

  V.upsert(fireflyGarden, "interactive-water-pool", "after");
  V.upsert(auroraNoiseField, "firefly-garden", "after");
})();
