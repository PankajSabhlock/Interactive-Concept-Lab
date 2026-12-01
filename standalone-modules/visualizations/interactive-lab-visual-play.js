(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function lavaState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    return {
      step: index,
      totalSteps: params.steps,
      softness: params.softness * params.blobCount,
      drift: params.buoyancy + params.wobble,
      lastEvent,
    };
  }

  const metaballLavaLamp = {
    id: "metaball-lava-lamp",
    dimension: "transitions-visualizations",
    title: "Metaball Lava Lamp",
    shortDescription:
      "Soft floating blobs merge, separate, and glow around your touch like a living lava lamp.",
    longDescription:
      "A playful organic scene built from drifting blobs, soft overlap, and touch-guided attraction.",
    difficulty: "beginner",
    tags: ["metaball", "lava lamp", "blobs", "fun", "organic"],
    defaultParams: {
      blobCount: 7,
      buoyancy: 0.8,
      wobble: 0.9,
      pull: 1.2,
      softness: 0.9,
      steps: 220,
    },
    controls: [
      { id: "blobCount", type: "range", label: "Blobs", min: 4, max: 12, step: 1, unit: "" },
      { id: "buoyancy", type: "range", label: "Buoyancy", min: 0.2, max: 1.6, step: 0.1, unit: "" },
      { id: "wobble", type: "range", label: "Wobble", min: 0.1, max: 1.6, step: 0.1, unit: "" },
      { id: "pull", type: "range", label: "Touch pull", min: 0.2, max: 2.2, step: 0.1, unit: "" },
      { id: "softness", type: "range", label: "Softness", min: 0.2, max: 1.4, step: 0.1, unit: "" },
    ],
    presets: [
      { id: "slow-float", title: "Slow float", description: "A calmer lamp with gentle merging.", patch: { blobCount: 6, buoyancy: 0.5, wobble: 0.6, pull: 0.9, softness: 1.1 } },
      { id: "classic-lamp", title: "Classic lamp", description: "Balanced buoyancy and organic motion.", patch: { blobCount: 7, buoyancy: 0.8, wobble: 0.9, pull: 1.2, softness: 0.9 } },
      { id: "party-lamp", title: "Party lamp", description: "Faster motion and stronger touch attraction.", patch: { blobCount: 10, buoyancy: 1.2, wobble: 1.3, pull: 1.8, softness: 0.8 } },
    ],
    status: "live",
    createSimulation(params) {
      let state = lavaState(
        params,
        0,
        "The lamp starts in a balanced drift so the blobs can slowly find each other."
      );
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = lavaState(params, 0, "Lava lamp settings changed, so the blob field reset.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = lavaState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The guided timeline finished, but the lamp keeps responding to touch."
              : "Another step shifted the balance between drift and merging."
          );
          return state;
        },
        reset() {
          state = lavaState(params, 0, "The lamp returned to its opening drift.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Softness", value: fmtD(state.softness, 1), helper: "How creamy and merge-ready the lamp feels" },
      { label: "Drift", value: fmtD(state.drift, 2), helper: "Combined upward float and wobble" },
      { label: "Blob count", value: fmtD(params.blobCount, 0), helper: "Organic forms in the lamp" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "Metaball Lava Lamp adds an organic, toy-like scene where soft overlapping blobs feel alive even with simple touch input.",
      now: `The lamp is running ${fmtD(params.blobCount, 0)} blobs with buoyancy ${fmtD(params.buoyancy, 1)} and softness ${fmtD(params.softness, 1)}.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Touch near a blob and let it lean toward your hand. The appeal comes from soft reaction, not speed."
          : "Use Party lamp if you want more theatrical motion and stronger merges.",
      why: "A blob scene feels premium and playful without needing hard-edged geometry.",
      tryNext: [
        "Try Slow float for a calmer lamp.",
        "Increase pull if you want direct touch control over the blobs.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Soft merging blobs",
        accent: "var(--sun)",
        hint: "Touch nearby blobs to pull them around.",
        hud: (currentState, params, shell) =>
          shell.play ? "Organic drift is active" : "Lamp is paused but touch-reactive",
        sub: (currentState, params) =>
          `Softness ${fmtD(currentState.softness, 1)} | Drift ${fmtD(currentState.drift, 2)}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "This scene works best with slow intentional touch."
            : "Think of touch as gently steering the lava, not grabbing it sharply.",
        body: (currentState, params) =>
          `Buoyancy lifts the blobs, wobble makes them feel alive, and softness changes how strongly the forms visually melt into one another.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode can later show a calm and energetic lamp together."
            : "A future compare view can contrast slow-float and party-lamp motion.",
        init(w, h, params) {
          const random = V.seeded(6101 + params.blobCount * 19);
          return {
            blobs: Array.from({ length: params.blobCount }, (_, index) => ({
              x: w * (0.2 + random() * 0.6),
              y: h * (0.2 + random() * 0.6),
              vx: (random() - 0.5) * 0.7,
              vy: (random() - 0.5) * 0.7,
              r: 26 + random() * 28,
              hue: 18 + index * 22 + random() * 12,
              phase: random() * Math.PI * 2,
            })),
          };
        },
        draw({ ctx, scene, w, h, dt, t, touches, params, shell }) {
          ctx.fillStyle = "rgba(8,12,24,0.94)";
          ctx.fillRect(0, 0, w, h);

          const lampGlow = ctx.createRadialGradient(w * 0.5, h * 0.52, 0, w * 0.5, h * 0.52, h * 0.62);
          lampGlow.addColorStop(0, "rgba(251,146,60,0.08)");
          lampGlow.addColorStop(1, "rgba(15,23,42,0)");
          ctx.fillStyle = lampGlow;
          ctx.fillRect(0, 0, w, h);

          scene.blobs.forEach((blob) => {
            blob.vy += -params.buoyancy * 0.01 * dt;
            blob.vx += Math.sin(t * 0.7 + blob.phase) * params.wobble * 0.01;
            blob.vy += Math.cos(t * 0.6 + blob.phase) * params.wobble * 0.008;

            touches.forEach((touch) => {
              const dx = touch.x - blob.x;
              const dy = touch.y - blob.y;
              const dist = Math.sqrt(dx * dx + dy * dy) + 1;
              const force = (params.pull * (touch.down ? 150 : 95)) / (dist + 30);
              blob.vx += (dx / dist) * force * 0.0012;
              blob.vy += (dy / dist) * force * 0.0012;
            });

            blob.vx *= 0.989;
            blob.vy *= 0.989;
            blob.x += blob.vx * dt * 0.08;
            blob.y += blob.vy * dt * 0.08;

            if (blob.x < blob.r * 0.5 || blob.x > w - blob.r * 0.5) blob.vx *= -0.96;
            if (blob.y < blob.r * 0.5 || blob.y > h - blob.r * 0.5) blob.vy *= -0.96;
            blob.x = clamp(blob.x, blob.r * 0.5, w - blob.r * 0.5);
            blob.y = clamp(blob.y, blob.r * 0.5, h - blob.r * 0.5);
          });

          for (let i = 0; i < scene.blobs.length; i += 1) {
            const a = scene.blobs[i];
            for (let j = i + 1; j < scene.blobs.length; j += 1) {
              const b = scene.blobs[j];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist > (a.r + b.r) * (1.4 + params.softness * 0.25)) continue;
              ctx.strokeStyle = `rgba(251,146,60,${0.06 + (1 - dist / (a.r + b.r + 90)) * 0.16})`;
              ctx.lineWidth = 8 * params.softness;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }

          scene.blobs.forEach((blob) => {
            const gradient = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r * (1.2 + params.softness * 0.3));
            gradient.addColorStop(0, `hsla(${blob.hue},95%,70%,0.42)`);
            gradient.addColorStop(0.55, `hsla(${blob.hue + 18},90%,58%,0.24)`);
            gradient.addColorStop(1, "rgba(251,146,60,0)");
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(blob.x, blob.y, blob.r * (1.2 + params.softness * 0.25), 0, Math.PI * 2);
            ctx.fill();
          });
        },
      });
    },
  };

  function kaleidoState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    return {
      step: index,
      totalSteps: params.steps,
      symmetry: params.slices * params.brushSize,
      bloom: params.burst * (2 - params.fade),
      lastEvent,
    };
  }

  const kaleidoscopeFlowPainter = {
    id: "kaleidoscope-flow-painter",
    dimension: "transitions-visualizations",
    title: "Kaleidoscope Flow Painter",
    shortDescription:
      "Paint mirrored motion trails and bursts through a kaleidoscopic touch canvas.",
    longDescription:
      "A creative drawing-like visualization where each gesture is mirrored into repeated slices around the center.",
    difficulty: "beginner",
    tags: ["fun", "painting", "kaleidoscope", "symmetric", "creative"],
    defaultParams: {
      slices: 8,
      brushSize: 1.3,
      fade: 0.08,
      burst: 0.8,
      paletteShift: 0.4,
      steps: 220,
    },
    controls: [
      { id: "slices", type: "range", label: "Slices", min: 4, max: 16, step: 1, unit: "" },
      { id: "brushSize", type: "range", label: "Brush size", min: 0.4, max: 2.4, step: 0.1, unit: "" },
      { id: "fade", type: "range", label: "Fade", min: 0.02, max: 0.2, step: 0.01, unit: "" },
      { id: "burst", type: "range", label: "Burst", min: 0.1, max: 1.6, step: 0.1, unit: "" },
      { id: "paletteShift", type: "range", label: "Palette shift", min: 0, max: 1.2, step: 0.05, unit: "" },
    ],
    presets: [
      { id: "snowflake", title: "Snowflake", description: "Smaller bursts and cleaner symmetry.", patch: { slices: 10, brushSize: 1.1, fade: 0.06, burst: 0.45, paletteShift: 0.3 } },
      { id: "festival-glass", title: "Festival glass", description: "Brighter mirrored bursts and more color swing.", patch: { slices: 8, brushSize: 1.5, fade: 0.08, burst: 0.95, paletteShift: 0.8 } },
      { id: "mandala-storm", title: "Mandala storm", description: "More slices and stronger mirrored splashes.", patch: { slices: 14, brushSize: 1.8, fade: 0.11, burst: 1.25, paletteShift: 1.05 } },
    ],
    status: "live",
    createSimulation(params) {
      let state = kaleidoState(
        params,
        0,
        "The canvas starts empty so every touch builds the pattern from scratch."
      );
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = kaleidoState(params, 0, "Painter settings changed, so the mirrored field reset.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = kaleidoState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The guided timeline finished, but the painter still mirrors every gesture."
              : "Another step shifted the symmetry and bloom balance."
          );
          return state;
        },
        reset() {
          state = kaleidoState(params, 0, "The painter returned to a blank field.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Slices", value: fmtD(params.slices, 0), helper: "Mirrored symmetry divisions" },
      { label: "Brush bloom", value: fmtD(state.bloom, 2), helper: "How much each gesture bursts outward" },
      { label: "Symmetry", value: fmtD(state.symmetry, 1), helper: "Combined slice count and brush scale" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "Kaleidoscope Flow Painter turns direct input into repeated mirrored strokes, so every gesture becomes a pattern instantly.",
      now: `The painter is using ${fmtD(params.slices, 0)} slices with brush size ${fmtD(params.brushSize, 1)}.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Draw one curved stroke, then stop. Symmetry is easiest to read one gesture at a time."
          : "Try changing slice count before anything else. That single control changes the whole feel.",
      why: "A mirrored painter makes the explorer view feel creative and playful, not only analytical.",
      tryNext: [
        "Use Snowflake for cleaner geometry.",
        "Raise burst and palette shift together if you want a louder pattern language.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Mirrored gesture painter",
        accent: "var(--mint)",
        hint: "Draw curves and let the slices do the rest.",
        hud: (currentState, params, shell) =>
          shell.play ? "Canvas bloom is active" : "Canvas is still but gesture-reactive",
        sub: (currentState, params) =>
          `${fmtD(params.slices, 0)} slices | Bloom ${fmtD(currentState.bloom, 2)}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "Keep strokes simple and curved to read the symmetry clearly."
            : "This scene rewards confident sweeping gestures more than tiny taps.",
        body: (currentState, params) =>
          `Slices define the symmetry, brush size controls line weight, burst adds outward splashes, and palette shift changes the color cycling of the mirrored forms.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode can later replay one gesture across two slice counts."
            : "A future compare view can place Snowflake and Mandala storm side by side.",
        init() {
          return { sparks: [] };
        },
        draw({ ctx, scene, w, h, dt, t, touches, params }) {
          ctx.fillStyle = `rgba(2,6,23,${Math.min(0.2, params.fade * 1.6)})`;
          ctx.fillRect(0, 0, w, h);
          const cx = w * 0.5;
          const cy = h * 0.5;

          touches.forEach((touch) => {
            if (!touch.active) return;
            scene.sparks.push({
              x: touch.x - cx,
              y: touch.y - cy,
              px: touch.x - cx - touch.dx,
              py: touch.y - cy - touch.dy,
              life: 1,
              hue: ((t * 70 + params.paletteShift * 180 + touch.id * 37) % 360 + 360) % 360,
              size: params.brushSize * (touch.down ? 5 : 3.2),
            });
          });

          scene.sparks.forEach((spark) => {
            spark.life *= 0.95;
          });
          scene.sparks = scene.sparks.filter((spark) => spark.life > 0.06);

          scene.sparks.forEach((spark) => {
            for (let slice = 0; slice < params.slices; slice += 1) {
              const angle = (slice / params.slices) * Math.PI * 2;
              const cos = Math.cos(angle);
              const sin = Math.sin(angle);
              const x1 = spark.px * cos - spark.py * sin;
              const y1 = spark.px * sin + spark.py * cos;
              const x2 = spark.x * cos - spark.y * sin;
              const y2 = spark.x * sin + spark.y * cos;

              ctx.strokeStyle = `hsla(${spark.hue + slice * 18},100%,66%,${0.14 + spark.life * 0.42})`;
              ctx.lineWidth = spark.size;
              ctx.beginPath();
              ctx.moveTo(cx + x1, cy + y1);
              ctx.lineTo(cx + x2, cy + y2);
              ctx.stroke();

              ctx.strokeStyle = `hsla(${spark.hue + 180 + slice * 18},100%,66%,${0.08 + spark.life * 0.3})`;
              ctx.beginPath();
              ctx.moveTo(cx - x1, cy + y1);
              ctx.lineTo(cx - x2, cy + y2);
              ctx.stroke();

              if (params.burst > 0.2 && spark.life > 0.5) {
                ctx.fillStyle = `hsla(${spark.hue + slice * 14},100%,70%,${0.05 + params.burst * 0.08})`;
                ctx.beginPath();
                ctx.arc(cx + x2, cy + y2, params.burst * 4, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          });
        },
      });
    },
  };

  V.upsert(metaballLavaLamp, "aurora-noise-field", "after");
  V.upsert(kaleidoscopeFlowPainter, "metaball-lava-lamp", "after");
})();
