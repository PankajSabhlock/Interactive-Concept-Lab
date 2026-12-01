(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function particleState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    const progress = index / Math.max(params.steps, 1);
    const styleLift =
      params.style === "confetti"
        ? 1.2
        : params.style === "nebula"
          ? 0.95
          : params.style === "smoke"
            ? 0.84
            : 1.08;

    return {
      step: index,
      totalSteps: params.steps,
      density: params.emissionRate * styleLift,
      reach:
        params.blastSpeed * (2 - params.gravity) * (1 + params.spread * 0.1) +
        Math.sin(progress * Math.PI * 2.2) * params.pointerForce,
      lastEvent,
    };
  }

  const particleBlaster = {
    id: "particle-blaster",
    dimension: "transitions-visualizations",
    title: "Particle Blaster",
    shortDescription:
      "A richer emitter playground with style presets, shaped emitters, and touch-driven bursts.",
    longDescription:
      "An upgraded particle canvas that supports multiple emitter styles, launch shapes, and stronger burst interaction.",
    difficulty: "intermediate",
    tags: ["particles", "visualization", "toy", "touch", "emitter"],
    defaultParams: {
      emissionRate: 80,
      blastSpeed: 3.1,
      spread: 1.3,
      gravity: 0.18,
      pointerForce: 1.6,
      glow: 0.7,
      pointerMode: "attract",
      emitterShape: "cone",
      style: "nebula",
      steps: 220,
    },
    controls: [
      { id: "style", type: "select", label: "Style", options: [{ label: "Nebula", value: "nebula" }, { label: "Comet", value: "comet" }, { label: "Spark", value: "spark" }, { label: "Confetti", value: "confetti" }, { label: "Smoke", value: "smoke" }] },
      { id: "emitterShape", type: "select", label: "Emitter shape", options: [{ label: "Cone", value: "cone" }, { label: "Fan", value: "fan" }, { label: "Ring", value: "ring" }] },
      { id: "pointerMode", type: "select", label: "Pointer mode", options: [{ label: "Attract", value: "attract" }, { label: "Repel", value: "repel" }, { label: "Burst", value: "burst" }] },
      { id: "emissionRate", type: "range", label: "Emission rate", min: 20, max: 160, step: 4, unit: "" },
      { id: "blastSpeed", type: "range", label: "Blast speed", min: 1, max: 5.8, step: 0.1, unit: "" },
      { id: "spread", type: "range", label: "Spread", min: 0.3, max: 2.8, step: 0.1, unit: "" },
      { id: "gravity", type: "range", label: "Gravity", min: 0, max: 0.7, step: 0.01, unit: "" },
      { id: "pointerForce", type: "range", label: "Pointer force", min: 0.2, max: 3, step: 0.1, unit: "" },
      { id: "glow", type: "range", label: "Glow", min: 0.1, max: 1.2, step: 0.05, unit: "" },
    ],
    presets: [
      {
        id: "soft-nebula",
        title: "Soft nebula",
        description: "Broader glowing plumes with calm steering.",
        patch: { style: "nebula", emitterShape: "fan", pointerMode: "attract", emissionRate: 84, blastSpeed: 2.7, spread: 1.9, gravity: 0.12, pointerForce: 1.4, glow: 0.95 },
      },
      {
        id: "comet-ribbon",
        title: "Comet ribbon",
        description: "Fast streaks that bend into long comet tails.",
        patch: { style: "comet", emitterShape: "cone", pointerMode: "attract", emissionRate: 64, blastSpeed: 4.3, spread: 0.8, gravity: 0.1, pointerForce: 1.7, glow: 0.8 },
      },
      {
        id: "festival-burst",
        title: "Festival burst",
        description: "Confetti-like launches with stronger touch bursts.",
        patch: { style: "confetti", emitterShape: "ring", pointerMode: "burst", emissionRate: 118, blastSpeed: 3.4, spread: 1.2, gravity: 0.28, pointerForce: 2.3, glow: 0.45 },
      },
    ],
    status: "live",
    createSimulation(params) {
      let state = particleState(
        params,
        0,
        "The emitter starts centered so style and pointer mode are easy to compare."
      );

      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = particleState(
            params,
            0,
            "Particle parameters changed, so the emitter restarted from a clean plume."
          );
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = particleState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The timeline completed, but the emitter still responds to gestures."
              : "Another playback step changed plume density and reach."
          );
          return state;
        },
        reset() {
          state = particleState(params, 0, "The emitter returned to its opening state.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Style", value: params.style, helper: "Current particle character" },
      { label: "Density", value: fmtD(state.density, 0), helper: "Particles released into the plume" },
      { label: "Reach", value: fmtD(state.reach, 2), helper: "How far the plume tends to travel" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "This upgraded particle blaster is more like a visual toy box, with distinct emitter styles, launch shapes, and gesture-driven bursts.",
      now: `The emitter is running in ${params.style} style with a ${params.emitterShape} launch shape and ${params.pointerMode} pointer mode.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Switch style before touching any sliders. The style presets are the fastest way to feel the difference."
          : "Use ring emitters with Burst mode for playful shockwaves, or Nebula with Attract for calmer motion.",
      why: "Emitter style names make particle systems feel legible instead of just parameter-heavy.",
      tryNext: [
        "Load Festival burst and hold down to trigger extra pulses.",
        "Switch to Soft nebula and draw slow arcs through the plume.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Emitter styles and touch bursts",
        accent: "var(--sun)",
        hint: "Hold to trigger stronger local bursts.",
        hud: (currentState, params, shell) =>
          shell.play ? "Emitter loop is active" : "Paused loop, live local bursts",
        sub: (currentState, params) =>
          `${params.style} | ${params.pointerMode} | Reach ${fmtD(currentState.reach, 2)}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "Treat style and shape like a visual vocabulary, not just settings."
            : "Swap emitter styles first, then fine-tune speed, spread, and gravity.",
        body: (currentState, params) =>
          `Style changes color and motion feel, emitter shape changes the launch geometry, and pointer mode controls whether your gesture pulls, pushes, or detonates the plume.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode can later replay the same gesture across two emitter styles."
            : "A future compare view can put Nebula and Confetti under the same launch path.",
        init(w, h, params) {
          return {
            random: V.seeded(
              1701 +
                Math.round(
                  params.emissionRate * 13 +
                    params.blastSpeed * 100 +
                    params.spread * 100 +
                    params.gravity * 1000
                )
            ),
            particles: [],
            carry: 0,
            burstClock: 0,
          };
        },
        draw({ ctx, scene, w, h, dt, t, p, touches, params, shell }) {
          const motion = shell.play ? 0.88 + shell.speed * 0.15 : 0.46;
          const emitterX = p.active ? p.x : w * 0.5 + Math.sin(t * 1.05) * w * 0.14;
          const emitterY = h * 0.8;

          ctx.fillStyle = "rgba(2,6,23,0.14)";
          ctx.fillRect(0, 0, w, h);

          const glow = ctx.createRadialGradient(emitterX, emitterY, 0, emitterX, emitterY, h * 0.56);
          glow.addColorStop(0, `rgba(245,158,11,${0.08 + params.glow * 0.06})`);
          glow.addColorStop(1, "rgba(15,23,42,0)");
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, w, h);

          function spawn(originX, originY, multiplier) {
            const random = scene.random;
            let angle;
            if (params.emitterShape === "ring") angle = random() * Math.PI * 2;
            else if (params.emitterShape === "fan") angle = -Math.PI / 2 + (random() - 0.5) * params.spread * 1.4;
            else angle = -Math.PI / 2 + (random() - 0.5) * params.spread * 0.75;

            const speed = (params.blastSpeed * 8 + random() * params.blastSpeed * 9) * multiplier;
            const styles = {
              nebula: { hue: 210 + random() * 80, size: 2 + random() * 4, alpha: 0.28, trail: 1.2 },
              comet: { hue: 190 + random() * 40, size: 1.8 + random() * 2.2, alpha: 0.42, trail: 1.9 },
              spark: { hue: 26 + random() * 22, size: 1.4 + random() * 1.6, alpha: 0.46, trail: 1.3 },
              confetti: { hue: random() * 360, size: 2.4 + random() * 2.6, alpha: 0.52, trail: 0.5 },
              smoke: { hue: 210 + random() * 24, size: 3 + random() * 3, alpha: 0.2, trail: 0.9 },
            };
            const style = styles[params.style];

            scene.particles.push({
              x: originX,
              y: originY,
              px: originX,
              py: originY,
              vx: Math.cos(angle) * speed + (random() - 0.5) * 10,
              vy: Math.sin(angle) * speed + (random() - 0.5) * 10,
              life: 32 + random() * 48,
              max: 32 + random() * 48,
              hue: style.hue,
              size: style.size,
              alpha: style.alpha,
              trail: style.trail,
            });
          }

          scene.carry += (params.emissionRate / 60) * (dt / 16) * motion;
          while (scene.carry >= 1) {
            spawn(emitterX, emitterY, 1);
            scene.carry -= 1;
          }

          if (touches.length && t - scene.burstClock > 0.06) {
            const needsBurst = touches.some((touch) => touch.down || Math.abs(touch.dx) + Math.abs(touch.dy) > 9);
            if (needsBurst) {
              scene.burstClock = t;
              touches.forEach((touch) => {
                for (let i = 0; i < 7; i += 1) spawn(touch.x, touch.y, 1.05 + params.pointerForce * 0.1);
              });
            }
          }

          if (scene.particles.length > 720) {
            scene.particles.splice(0, scene.particles.length - 720);
          }

          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          scene.particles.forEach((particle) => {
            particle.px = particle.x;
            particle.py = particle.y;

            touches.forEach((touch) => {
              const dx = touch.x - particle.x;
              const dy = touch.y - particle.y;
              const dist = Math.sqrt(dx * dx + dy * dy) + 1;
              const force = (params.pointerForce * 120) / (dist + 24);
              const dir = params.pointerMode === "repel" ? -1 : 1;

              if (params.pointerMode === "burst") {
                particle.vx += ((dx / dist) * force * 0.002 + touch.dx * 0.016) * (touch.down ? 1.6 : 0.82);
                particle.vy += ((dy / dist) * force * 0.002 + touch.dy * 0.016) * (touch.down ? 1.6 : 0.82);
              } else {
                particle.vx += (dx / dist) * force * 0.0038 * dir;
                particle.vy += (dy / dist) * force * 0.0038 * dir;
              }
            });

            if (params.style === "smoke") {
              particle.vx *= 0.992;
              particle.vy *= 0.992;
            }

            particle.vy += params.gravity * 0.046 * dt;
            particle.x += particle.vx * (dt / 16) * motion;
            particle.y += particle.vy * (dt / 16) * motion;
            particle.life -= dt * 0.036;

            const alpha = Math.max(0, Math.min(1, particle.life / particle.max));
            ctx.strokeStyle = `hsla(${particle.hue},100%,64%,${particle.alpha * alpha})`;
            ctx.lineWidth = particle.trail;
            ctx.beginPath();
            ctx.moveTo(particle.px, particle.py);
            ctx.lineTo(particle.x, particle.y);
            ctx.stroke();

            ctx.fillStyle = `hsla(${particle.hue},100%,62%,${particle.alpha * 0.7 * alpha})`;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size * (0.6 + alpha * 0.7), 0, Math.PI * 2);
            ctx.fill();
          });

          ctx.restore();

          scene.particles = scene.particles.filter(
            (particle) =>
              particle.life > 0 &&
              particle.x > -50 &&
              particle.x < w + 50 &&
              particle.y > -60 &&
              particle.y < h + 60
          );

          ctx.strokeStyle = "rgba(245,158,11,0.38)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(emitterX - 18, emitterY + 12);
          ctx.lineTo(emitterX, emitterY - 12);
          ctx.lineTo(emitterX + 18, emitterY + 12);
          ctx.stroke();
        },
      });
    },
  };

  V.upsert(particleBlaster, "multi-ball-playground", "after");
})();
