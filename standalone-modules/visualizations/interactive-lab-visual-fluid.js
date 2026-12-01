(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function flowState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    const progress = index / Math.max(params.steps, 1);
    const moodLift =
      params.mood === "storm" ? 1.3 : params.mood === "ink" ? 1.1 : 0.86;

    return {
      step: index,
      totalSteps: params.steps,
      energy:
        params.flowStrength * 30 * moodLift +
        params.streamCount * 0.18 +
        Math.sin(progress * Math.PI * 2.4) * params.pointerForce * 5,
      wake: params.pointerForce * (2.1 - params.viscosity) * moodLift,
      hueShift: params.mood === "storm" ? 28 : params.mood === "ink" ? -8 : -18,
      lastEvent,
    };
  }

  const fluidFlowStudio = {
    id: "fluid-flow-studio",
    dimension: "transitions-visualizations",
    title: "Fluid Flow Studio",
    shortDescription:
      "Stir a calmer or more dramatic flow field with mouse or touch, complete with soft obstacles and mood presets.",
    longDescription:
      "An upgraded fluid-like canvas with mood-aware palettes, central obstacle flow, multi-touch stirring, and more readable wake behavior.",
    difficulty: "beginner",
    tags: ["visualization", "fluid", "touch", "multi-touch", "calm"],
    defaultParams: {
      flowStrength: 1.1,
      streamCount: 180,
      viscosity: 0.93,
      pointerForce: 1.5,
      trailFade: 0.08,
      obstacleRadius: 0.18,
      mood: "calm",
      steps: 220,
    },
    controls: [
      { id: "mood", type: "select", label: "Mood", options: [{ label: "Calm", value: "calm" }, { label: "Ink", value: "ink" }, { label: "Storm", value: "storm" }] },
      { id: "flowStrength", type: "range", label: "Flow strength", min: 0.4, max: 2.6, step: 0.1, unit: "" },
      { id: "streamCount", type: "range", label: "Stream count", min: 80, max: 260, step: 20, unit: "" },
      { id: "viscosity", type: "range", label: "Viscosity", min: 0.84, max: 0.98, step: 0.01, unit: "" },
      { id: "pointerForce", type: "range", label: "Pointer force", min: 0.4, max: 3, step: 0.1, unit: "" },
      { id: "trailFade", type: "range", label: "Trail fade", min: 0.03, max: 0.16, step: 0.01, unit: "" },
      { id: "obstacleRadius", type: "range", label: "Obstacle size", min: 0, max: 0.32, step: 0.02, unit: "" },
    ],
    presets: [
      {
        id: "zen-water",
        title: "Zen water",
        description: "Slow soft wakes with a gentle central stone.",
        patch: { mood: "calm", flowStrength: 0.8, streamCount: 160, viscosity: 0.96, pointerForce: 1, trailFade: 0.05, obstacleRadius: 0.16 },
      },
      {
        id: "ink-bloom",
        title: "Ink bloom",
        description: "Dense drifting dye with stronger hand-drawn swirls.",
        patch: { mood: "ink", flowStrength: 1.2, streamCount: 210, viscosity: 0.92, pointerForce: 1.7, trailFade: 0.09, obstacleRadius: 0.12 },
      },
      {
        id: "storm-cell",
        title: "Storm cell",
        description: "Sharper disturbance and more dramatic wake shear.",
        patch: { mood: "storm", flowStrength: 2.1, streamCount: 240, viscosity: 0.87, pointerForce: 2.5, trailFade: 0.13, obstacleRadius: 0.2 },
      },
    ],
    status: "live",
    createSimulation(params) {
      let state = flowState(
        params,
        0,
        "The field starts calm so your first gesture sets the tone of the flow."
      );

      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = flowState(
            params,
            0,
            "Fluid parameters changed, so the wake field restarted from a clean surface."
          );
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = flowState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The timeline completed, but touch input can keep the current alive."
              : "Another playback step deepened the drift and wake pattern."
          );
          return state;
        },
        reset() {
          state = flowState(params, 0, "The fluid surface returned to its opening state.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Flow energy", value: fmtD(state.energy, 1), helper: "Overall drift and stirring intensity" },
      { label: "Wake response", value: fmtD(state.wake, 2), helper: "How strongly gestures carve the field" },
      { label: "Stream count", value: fmtD(params.streamCount, 0), helper: "Visible dye carriers in motion" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "This upgraded fluid studio uses mood presets, central obstacles, and multi-touch gestures so the wake pattern feels more intentional and readable.",
      now: `The field is in ${params.mood} mood with ${fmtD(params.streamCount, 0)} streams and viscosity ${fmtD(params.viscosity, 2)}.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Try one finger, then two. Twin gestures create a much clearer split wake around the obstacle."
          : "Switch between Calm and Storm and compare how the same gesture path feels completely different.",
      why: "Fluid visuals feel intuitive when they respond differently to calm drift, sharp stirring, and obstacles.",
      tryNext: [
        "Load Zen water and trace slow circles.",
        "Turn the obstacle size up and split the wake with two fingers or two quick mouse drags.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Mood-based fluid field",
        accent: "var(--cyan)",
        hint: "Drag to stir. Two touches split the wake.",
        hud: (currentState, params, shell) =>
          shell.play ? "Autonomous drift is active" : "Paused drift, live touch response",
        sub: (currentState) =>
          `Wake ${fmtD(currentState.wake, 2)} | Step ${currentState.step}/${currentState.totalSteps}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "Slow gestures reveal how the obstacle bends the dye."
            : "Fast sweeps and two-finger passes create the strongest split vortices.",
        body: (currentState, params) =>
          `The ${params.mood} mood changes palette and motion feel, while viscosity, obstacle size, and pointer force shape how readable or chaotic the wake becomes.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode is ready for side-by-side calm and storm passes later."
            : "A future compare view can place identical gestures across two fluid moods.",
        init(w, h, params) {
          const random = V.seeded(
            101 +
              Math.round(
                params.flowStrength * 100 +
                  params.streamCount * 7 +
                  params.viscosity * 1000 +
                  params.pointerForce * 100
              )
          );
          const spawn = () => ({
            x: w * (0.12 + random() * 0.76),
            y: h * (0.12 + random() * 0.76),
            vx: (random() - 0.5) * 0.8,
            vy: (random() - 0.5) * 0.8,
            life: 100 + random() * 120,
            max: 100 + random() * 120,
            tint: random() * 90,
            width: 0.9 + random() * 1.6,
          });
          return {
            particles: Array.from({ length: params.streamCount }, spawn),
            spawn,
          };
        },
        draw({ ctx, scene, w, h, dt, t, touches, params, state, shell }) {
          const motion = shell.play ? 0.78 + shell.speed * 0.16 : 0.34;
          const fade = Math.min(0.2, params.trailFade * 1.8);
          const obstacle = Math.min(w, h) * params.obstacleRadius;
          const cx = w * 0.5;
          const cy = h * 0.5;
          const palette =
            params.mood === "storm"
              ? ["rgba(15,23,42,0.94)", "rgba(14,116,144,0.18)", "rgba(239,68,68,0.14)"]
              : params.mood === "ink"
                ? ["rgba(4,10,18,0.94)", "rgba(67,56,202,0.16)", "rgba(14,165,233,0.12)"]
                : ["rgba(3,12,18,0.94)", "rgba(45,212,191,0.14)", "rgba(103,232,249,0.1)"];

          ctx.fillStyle = `rgba(2,6,23,${fade})`;
          ctx.fillRect(0, 0, w, h);

          const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.65);
          glow.addColorStop(0, palette[1]);
          glow.addColorStop(0.55, palette[2]);
          glow.addColorStop(1, "rgba(15,23,42,0)");
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, w, h);

          ctx.save();
          ctx.globalCompositeOperation = "screen";

          scene.particles.forEach((particle) => {
            const prevX = particle.x;
            const prevY = particle.y;
            const dxc = particle.x - cx;
            const dyc = particle.y - cy;
            const distCenter = Math.sqrt(dxc * dxc + dyc * dyc) + 1;
            const swirl =
              (params.flowStrength * 0.26 + Math.sin(t * 0.7 + particle.tint * 0.1) * 0.04) *
              (params.mood === "storm" ? 1.8 : params.mood === "ink" ? 1.2 : 0.8);

            particle.vx += (-dyc / distCenter) * swirl * dt * motion;
            particle.vy += (dxc / distCenter) * swirl * dt * motion;

            touches.forEach((touch) => {
              const dx = touch.x - particle.x;
              const dy = touch.y - particle.y;
              const dist = Math.sqrt(dx * dx + dy * dy) + 1;
              const force = (params.pointerForce * (touch.down ? 280 : 180)) / (dist + 40);
              particle.vx += ((dx / dist) * force + touch.dx * 8) * 0.0028;
              particle.vy += ((dy / dist) * force + touch.dy * 8) * 0.0028;
            });

            if (obstacle > 0 && distCenter < obstacle + 10) {
              const nx = dxc / distCenter;
              const ny = dyc / distCenter;
              particle.x = cx + nx * (obstacle + 10);
              particle.y = cy + ny * (obstacle + 10);
              particle.vx += nx * 0.16 * dt;
              particle.vy += ny * 0.16 * dt;
            }

            particle.vx *= params.viscosity;
            particle.vy *= params.viscosity;
            particle.x += particle.vx * dt * motion;
            particle.y += particle.vy * dt * motion;
            particle.life -= dt * 0.024 * (1 + params.trailFade * 3);

            if (
              particle.life <= 0 ||
              particle.x < -30 ||
              particle.x > w + 30 ||
              particle.y < -30 ||
              particle.y > h + 30
            ) {
              Object.assign(particle, scene.spawn());
            }

            const alpha = Math.max(0, Math.min(1, particle.life / particle.max));
            const hueBase =
              params.mood === "storm" ? 194 : params.mood === "ink" ? 222 : 176;
            ctx.strokeStyle = `hsla(${hueBase + state.hueShift + particle.tint},92%,66%,${0.06 + alpha * 0.34})`;
            ctx.lineWidth = particle.width;
            ctx.beginPath();
            ctx.moveTo(prevX, prevY);
            ctx.lineTo(particle.x, particle.y);
            ctx.stroke();
          });

          ctx.restore();

          if (obstacle > 0) {
            ctx.fillStyle = "rgba(8,15,18,0.78)";
            ctx.strokeStyle = "rgba(148,163,184,0.3)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, obstacle, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          touches.forEach((touch) => {
            ctx.strokeStyle = touch.down
              ? "rgba(251,146,60,0.85)"
              : "rgba(125,211,252,0.7)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(touch.x, touch.y, touch.down ? 28 : 18, 0, Math.PI * 2);
            ctx.stroke();
          });
        },
      });
    },
  };

  V.upsert(fluidFlowStudio, "transformations-playground", "after");
})();
