(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function rippleState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    return {
      step: index,
      totalSteps: params.steps,
      serenity: (params.damping * 100) / Math.max(params.rippleSize, 0.2),
      bloom: params.bloom * (1 + params.autoPulse * 0.12),
      lastEvent,
    };
  }

  const zenRipplePond = {
    id: "zen-ripple-pond",
    dimension: "transitions-visualizations",
    title: "Zen Ripple Pond",
    shortDescription:
      "A peaceful touch pond with slow concentric ripples, stones, and gentle autonomous pulses.",
    longDescription:
      "A calm visualization for slow interaction, where touches create layered water rings around a minimal pond surface.",
    difficulty: "beginner",
    tags: ["peaceful", "water", "ripples", "touch", "calm"],
    defaultParams: {
      rippleSize: 1.2,
      damping: 0.95,
      bloom: 0.7,
      stoneCount: 5,
      autoPulse: 0.8,
      steps: 200,
    },
    controls: [
      { id: "rippleSize", type: "range", label: "Ripple size", min: 0.4, max: 2.4, step: 0.1, unit: "" },
      { id: "damping", type: "range", label: "Damping", min: 0.86, max: 0.99, step: 0.01, unit: "" },
      { id: "bloom", type: "range", label: "Glow bloom", min: 0.2, max: 1.3, step: 0.05, unit: "" },
      { id: "stoneCount", type: "range", label: "Stones", min: 0, max: 8, step: 1, unit: "" },
      { id: "autoPulse", type: "range", label: "Auto pulse", min: 0, max: 1.6, step: 0.1, unit: "" },
    ],
    presets: [
      {
        id: "morning-glass",
        title: "Morning glass",
        description: "Wide gentle rings and sparse stones.",
        patch: { rippleSize: 1.5, damping: 0.97, bloom: 0.52, stoneCount: 3, autoPulse: 0.5 },
      },
      {
        id: "garden-basin",
        title: "Garden basin",
        description: "A balanced calm pond with occasional autonomous drops.",
        patch: { rippleSize: 1.2, damping: 0.95, bloom: 0.72, stoneCount: 5, autoPulse: 0.9 },
      },
      {
        id: "echo-stone",
        title: "Echo stone",
        description: "More stones and slightly stronger ring contrast.",
        patch: { rippleSize: 0.9, damping: 0.93, bloom: 0.88, stoneCount: 7, autoPulse: 1.2 },
      },
    ],
    status: "live",
    createSimulation(params) {
      let state = rippleState(
        params,
        0,
        "The pond starts still so the first touch feels like a clear disturbance."
      );
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = rippleState(params, 0, "Pond parameters changed, so the surface returned to calm.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = rippleState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The guided timeline finished, but the pond still reacts to touch."
              : "Another step shifted the balance between quiet and pulse."
          );
          return state;
        },
        reset() {
          state = rippleState(params, 0, "The pond surface returned to its opening calm.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Serenity", value: fmtD(state.serenity, 1), helper: "Higher damping and wider rings feel calmer" },
      { label: "Bloom", value: fmtD(state.bloom, 2), helper: "Soft glow intensity around the ripples" },
      { label: "Stones", value: fmtD(params.stoneCount, 0), helper: "Quiet anchors in the pond" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "Zen Ripple Pond is a slower, more contemplative visualization where the point is to enjoy subtle response rather than chase complexity.",
      now: `The pond is running with damping ${fmtD(params.damping, 2)} and ${fmtD(params.stoneCount, 0)} stones.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Touch once and wait. The fading ring is the whole lesson here."
          : "Use two soft touches in different corners and watch the overlapping rings stay readable.",
      why: "A peaceful visualization adds emotional range to the app and gives the interaction system a calmer voice.",
      tryNext: [
        "Lower stone count and raise damping for the calmest possible surface.",
        "Increase auto pulse if you want the pond to feel alive even without interaction.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Peaceful touch ripples",
        accent: "var(--mint)",
        hint: "Tap or press gently to create rings.",
        hud: (currentState, params, shell) =>
          shell.play ? "Autonomous pond pulses are active" : "Surface is calm but touch-ready",
        sub: (currentState, params) =>
          `Serenity ${fmtD(currentState.serenity, 1)} | Step ${currentState.step}/${currentState.totalSteps}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "Single touches are enough. Give the pond time to breathe."
            : "Spread touches apart to keep the overlapping rings clean and meditative.",
        body: (currentState, params) =>
          `Ripple size shapes how wide each ring grows, damping controls how long it stays alive, and stones create quiet visual anchors that make the space feel intentional.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode can later contrast still water and echo-heavy water."
            : "A future compare view can place a minimal pond beside a livelier one.",
        init(w, h, params) {
          const random = V.seeded(3001 + Math.round(params.stoneCount * 41 + params.damping * 1000));
          return {
            ripples: [],
            lastPulse: 0,
            touchClock: {},
            stones: Array.from({ length: params.stoneCount }, () => ({
              x: w * (0.18 + random() * 0.64),
              y: h * (0.2 + random() * 0.56),
              r: 12 + random() * 26,
            })),
          };
        },
        draw({ ctx, scene, w, h, dt, t, touches, params, shell }) {
          const bg = ctx.createLinearGradient(0, 0, w, h);
          bg.addColorStop(0, "rgba(9,25,30,0.96)");
          bg.addColorStop(1, "rgba(4,12,18,0.98)");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          const light = ctx.createRadialGradient(w * 0.55, h * 0.38, 0, w * 0.55, h * 0.38, w * 0.7);
          light.addColorStop(0, `rgba(110,231,183,${0.08 + params.bloom * 0.05})`);
          light.addColorStop(1, "rgba(15,23,42,0)");
          ctx.fillStyle = light;
          ctx.fillRect(0, 0, w, h);

          touches.forEach((touch) => {
            if (!touch.down) return;
            if (!scene.touchClock[touch.id] || t - scene.touchClock[touch.id] > 0.16) {
              scene.touchClock[touch.id] = t;
              scene.ripples.push({
                x: touch.x,
                y: touch.y,
                r: 8,
                life: 1,
                speed: 46 + params.rippleSize * 18,
              });
            }
          });

          if (shell.play && params.autoPulse > 0 && t - scene.lastPulse > 1.15 - params.autoPulse * 0.3) {
            scene.lastPulse = t;
            const stone =
              scene.stones[Math.floor((Math.sin(t * 1.3) * 0.5 + 0.5) * Math.max(scene.stones.length - 1, 0))];
            const x = stone ? stone.x : w * (0.3 + ((Math.sin(t) + 1) * 0.2));
            const y = stone ? stone.y : h * (0.35 + ((Math.cos(t * 0.7) + 1) * 0.14));
            scene.ripples.push({
              x,
              y,
              r: 12,
              life: 0.92,
              speed: 36 + params.autoPulse * 10,
            });
          }

          scene.ripples.forEach((ripple) => {
            ripple.r += (ripple.speed * dt) / 1000;
            ripple.life *= params.damping;
          });

          scene.ripples = scene.ripples.filter((ripple) => ripple.life > 0.05 && ripple.r < Math.max(w, h));

          scene.ripples.forEach((ripple) => {
            for (let ring = 0; ring < 3; ring += 1) {
              const alpha = Math.max(0, ripple.life * (0.28 - ring * 0.06));
              ctx.strokeStyle = `rgba(125,211,252,${alpha})`;
              ctx.lineWidth = 1.4 + ring * 0.5;
              ctx.beginPath();
              ctx.arc(ripple.x, ripple.y, ripple.r + ring * (10 + params.rippleSize * 3), 0, Math.PI * 2);
              ctx.stroke();
            }
          });

          scene.stones.forEach((stone) => {
            const gradient = ctx.createRadialGradient(
              stone.x - stone.r * 0.2,
              stone.y - stone.r * 0.3,
              2,
              stone.x,
              stone.y,
              stone.r * 1.3
            );
            gradient.addColorStop(0, "rgba(203,213,225,0.18)");
            gradient.addColorStop(1, "rgba(51,65,85,0.9)");
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(stone.x, stone.y, stone.r, 0, Math.PI * 2);
            ctx.fill();
          });
        },
      });
    },
  };

  function poolState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    return {
      step: index,
      totalSteps: params.steps,
      turbulence: params.reflection * (2 - params.damping) * params.resolution * 0.1,
      lastEvent,
    };
  }

  const interactiveWaterPool = {
    id: "interactive-water-pool",
    dimension: "transitions-visualizations",
    title: "Interactive Water Pool",
    shortDescription:
      "A touch-reactive wave pool with reflective contour lines and floating leaves.",
    longDescription:
      "A more technical water surface built from a live ripple grid, designed to feel more like an interactive reflective pool than simple expanding circles.",
    difficulty: "intermediate",
    tags: ["water", "pool", "waves", "peaceful", "surface"],
    defaultParams: {
      resolution: 26,
      damping: 0.985,
      reflection: 0.72,
      leafCount: 5,
      impulse: 1.1,
      steps: 220,
    },
    controls: [
      { id: "resolution", type: "range", label: "Grid resolution", min: 18, max: 34, step: 2, unit: "" },
      { id: "damping", type: "range", label: "Damping", min: 0.94, max: 0.995, step: 0.005, unit: "" },
      { id: "reflection", type: "range", label: "Reflection", min: 0.2, max: 1.2, step: 0.05, unit: "" },
      { id: "leafCount", type: "range", label: "Leaves", min: 0, max: 10, step: 1, unit: "" },
      { id: "impulse", type: "range", label: "Touch impulse", min: 0.4, max: 2, step: 0.1, unit: "" },
    ],
    presets: [
      {
        id: "mirror-pool",
        title: "Mirror pool",
        description: "High damping and fewer leaves for cleaner reflections.",
        patch: { resolution: 22, damping: 0.992, reflection: 0.95, leafCount: 2, impulse: 0.8 },
      },
      {
        id: "garden-water",
        title: "Garden water",
        description: "Balanced ripples with drifting leaves.",
        patch: { resolution: 26, damping: 0.985, reflection: 0.72, leafCount: 5, impulse: 1.1 },
      },
      {
        id: "restless-surface",
        title: "Restless surface",
        description: "Sharper input and a livelier reflective mesh.",
        patch: { resolution: 30, damping: 0.972, reflection: 1.05, leafCount: 8, impulse: 1.6 },
      },
    ],
    status: "live",
    createSimulation(params) {
      let state = poolState(
        params,
        0,
        "The pool starts still so you can see each disturbance propagate through the surface."
      );
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = poolState(params, 0, "Pool parameters changed, so the surface grid reset.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = poolState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The guided timeline finished, but the pool still reacts to touch."
              : "Another step pushed more energy through the water surface."
          );
          return state;
        },
        reset() {
          state = poolState(params, 0, "The pool surface returned to a calm starting state.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Resolution", value: fmtD(params.resolution, 0), helper: "Grid rows shaping the water surface" },
      { label: "Reflection", value: fmtD(params.reflection, 2), helper: "Brightness of the contour shimmer" },
      { label: "Turbulence", value: fmtD(state.turbulence, 2), helper: "How lively the reflective mesh feels" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "Interactive Water Pool is more structural than the ripple pond. It simulates a low-resolution wave field so disturbances move across the whole surface.",
      now: `The pool is running with resolution ${fmtD(params.resolution, 0)} and damping ${fmtD(params.damping, 3)}.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Drag once and watch how the wave moves sideways through the whole pool instead of only radiating outward."
          : "Raise resolution and impulse together if you want a tighter, more responsive mesh.",
      why: "A second water module gives you a more technical counterpart to the softer ripple pond.",
      tryNext: [
        "Use Mirror pool for the cleanest surface lines.",
        "Add more leaves if you want extra motion cues drifting over the wave field.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Reflective wave pool",
        accent: "var(--cyan)",
        hint: "Press or drag to disturb the mesh.",
        hud: (currentState, params, shell) =>
          shell.play ? "Wave propagation is active" : "Still surface with live touch impulses",
        sub: (currentState, params) =>
          `Resolution ${fmtD(params.resolution, 0)} | Turbulence ${fmtD(currentState.turbulence, 2)}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "This surface spreads motion laterally, so watch neighboring rows after each touch."
            : "Use dragging for long ripples and taps for clean circular disturbances.",
        body: (currentState, params) =>
          `Resolution changes the fidelity of the mesh, damping controls how long the waves survive, and reflection makes the contour lines feel more mirror-like or more graphic.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode can later contrast mirror-calm and restless surfaces."
            : "A future compare view can replay the same touch path across two water profiles.",
        init(w, h, params) {
          const cols = Math.max(18, Math.round(params.resolution * 1.6));
          const rows = Math.max(12, Math.round(params.resolution));
          const count = cols * rows;
          const current = new Float32Array(count);
          const previous = new Float32Array(count);
          const next = new Float32Array(count);
          const random = V.seeded(4101 + cols * 11 + rows * 7 + params.leafCount * 31);
          return {
            cols,
            rows,
            current,
            previous,
            next,
            leaves: Array.from({ length: params.leafCount }, () => ({
              x: w * (0.15 + random() * 0.7),
              y: h * (0.18 + random() * 0.6),
              drift: 0.4 + random() * 0.9,
              rot: random() * Math.PI * 2,
              size: 8 + random() * 8,
            })),
          };
        },
        draw({ ctx, scene, w, h, dt, t, touches, params, shell }) {
          const { cols, rows, current, previous, next } = scene;
          const cellW = w / (cols - 1);
          const cellH = h / (rows - 1);
          const idx = (x, y) => y * cols + x;

          touches.forEach((touch) => {
            const gx = clamp(Math.round(touch.x / cellW), 1, cols - 2);
            const gy = clamp(Math.round(touch.y / cellH), 1, rows - 2);
            current[idx(gx, gy)] = params.impulse * (touch.down ? 1.7 : 1.1);
          });

          if (shell.play && Math.sin(t * 0.7) > 0.995) {
            const gx = clamp(Math.round((0.5 + Math.sin(t * 1.1) * 0.35) * cols), 1, cols - 2);
            const gy = clamp(Math.round((0.45 + Math.cos(t * 0.8) * 0.24) * rows), 1, rows - 2);
            current[idx(gx, gy)] = params.impulse * 0.9;
          }

          for (let y = 1; y < rows - 1; y += 1) {
            for (let x = 1; x < cols - 1; x += 1) {
              const i = idx(x, y);
              next[i] =
                (((current[idx(x - 1, y)] + current[idx(x + 1, y)] + current[idx(x, y - 1)] + current[idx(x, y + 1)]) * 0.5) -
                  previous[i]) *
                params.damping;
            }
          }

          previous.set(current);
          current.set(next);
          next.fill(0);

          const bg = ctx.createLinearGradient(0, 0, w, h);
          bg.addColorStop(0, "rgba(5,14,22,0.98)");
          bg.addColorStop(1, "rgba(3,10,15,1)");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          for (let y = 1; y < rows - 1; y += 1) {
            ctx.beginPath();
            for (let x = 0; x < cols; x += 1) {
              const height = current[idx(x, y)] * 7 * params.reflection;
              const px = x * cellW;
              const py = y * cellH + height;
              if (x === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.strokeStyle = `rgba(125,211,252,${0.08 + (y / rows) * 0.18 * params.reflection})`;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }

          scene.leaves.forEach((leaf) => {
            const gx = clamp(Math.round(leaf.x / cellW), 1, cols - 2);
            const gy = clamp(Math.round(leaf.y / cellH), 1, rows - 2);
            const height = current[idx(gx, gy)] * 7;
            leaf.x += Math.sin(t * 0.25 + leaf.drift) * 0.12;
            leaf.y += Math.cos(t * 0.22 + leaf.drift) * 0.08;
            leaf.rot += 0.004 * leaf.drift;

            ctx.save();
            ctx.translate(leaf.x, leaf.y + height);
            ctx.rotate(leaf.rot);
            ctx.fillStyle = "rgba(187,247,208,0.72)";
            ctx.beginPath();
            ctx.ellipse(0, 0, leaf.size, leaf.size * 0.48, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        },
      });
    },
  };

  V.upsert(zenRipplePond, "particle-blaster", "after");
  V.upsert(interactiveWaterPool, "zen-ripple-pond", "after");
})();
