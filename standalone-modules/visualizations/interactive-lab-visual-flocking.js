(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function flockState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    return {
      step: index,
      totalSteps: params.steps,
      cohesionScore: params.cohesion * params.alignment * params.separation,
      pace: params.speed * params.flockCount * 0.05,
      lastEvent,
    };
  }

  const flockingSky = {
    id: "flocking-sky",
    dimension: "transitions-visualizations",
    title: "Flocking Sky",
    shortDescription: "A richer boids sky with natural bird motion and interactive steering modes.",
    longDescription: "Inspired by Reynolds-style flocking and modern bird demos: separation, alignment, cohesion, plus mouse modes for repel, attract, and swirl steering.",
    difficulty: "intermediate",
    tags: ["flocking", "birds", "boids", "organic", "interactive"],
    defaultParams: {
      flockCount: 42,
      cohesion: 0.85,
      alignment: 1.0,
      separation: 1.15,
      neighborhood: 110,
      speed: 1.15,
      touchBias: 1.3,
      touchRadius: 130,
      mouseMode: "repel",
      wingFlap: 1.15,
      trail: 0.2,
      palette: "dusk",
      steps: 220,
    },
    controls: [
      { id: "palette", type: "select", label: "Sky palette", options: [{ label: "Dusk", value: "dusk" }, { label: "Day", value: "day" }, { label: "Night", value: "night" }] },
      { id: "mouseMode", type: "select", label: "Mouse mode", options: [{ label: "Repel", value: "repel" }, { label: "Attract", value: "attract" }, { label: "Swirl", value: "swirl" }] },
      { id: "flockCount", type: "range", label: "Flock count", min: 16, max: 80, step: 2, unit: "" },
      { id: "cohesion", type: "range", label: "Cohesion", min: 0.2, max: 2.0, step: 0.05, unit: "" },
      { id: "alignment", type: "range", label: "Alignment", min: 0.2, max: 2.0, step: 0.05, unit: "" },
      { id: "separation", type: "range", label: "Separation", min: 0.2, max: 2.2, step: 0.05, unit: "" },
      { id: "neighborhood", type: "range", label: "Neighbor radius", min: 50, max: 190, step: 5, unit: "px" },
      { id: "speed", type: "range", label: "Speed", min: 0.4, max: 2.4, step: 0.05, unit: "" },
      { id: "touchBias", type: "range", label: "Mouse force", min: 0.2, max: 2.8, step: 0.05, unit: "" },
      { id: "touchRadius", type: "range", label: "Mouse radius", min: 40, max: 260, step: 5, unit: "px" },
      { id: "wingFlap", type: "range", label: "Wing flap", min: 0.4, max: 2.2, step: 0.05, unit: "" },
      { id: "trail", type: "range", label: "Motion trail", min: 0.02, max: 0.45, step: 0.01, unit: "" },
    ],
    presets: [
      {
        id: "glide-flock",
        title: "Glide flock",
        description: "Calm drifting birds with soft turns.",
        patch: { palette: "day", mouseMode: "repel", flockCount: 26, cohesion: 0.72, alignment: 0.82, separation: 0.95, neighborhood: 130, speed: 0.78, touchBias: 0.85, touchRadius: 140, wingFlap: 0.85, trail: 0.16 },
      },
      {
        id: "murmuration",
        title: "Murmuration",
        description: "Dense synchronized sweeps and fast flock turns.",
        patch: { palette: "dusk", mouseMode: "swirl", flockCount: 58, cohesion: 1.08, alignment: 1.35, separation: 1.22, neighborhood: 95, speed: 1.45, touchBias: 1.75, touchRadius: 120, wingFlap: 1.3, trail: 0.24 },
      },
      {
        id: "predator-pass",
        title: "Predator pass",
        description: "Strong avoidance response when you move through the flock.",
        patch: { palette: "night", mouseMode: "repel", flockCount: 46, cohesion: 0.95, alignment: 1.05, separation: 1.55, neighborhood: 105, speed: 1.35, touchBias: 2.35, touchRadius: 170, wingFlap: 1.55, trail: 0.2 },
      },
      {
        id: "gather-flight",
        title: "Gather flight",
        description: "Pointer attracts birds into a tight guided band.",
        patch: { palette: "day", mouseMode: "attract", flockCount: 38, cohesion: 1.25, alignment: 0.95, separation: 0.72, neighborhood: 120, speed: 1.02, touchBias: 1.6, touchRadius: 150, wingFlap: 1.0, trail: 0.18 },
      },
    ],
    status: "live",
    createSimulation(params) {
      let state = flockState(params, 0, "The flock initializes with natural spacing and heading diversity.");
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = flockState(params, 0, "Flocking rules changed and the flock re-balanced.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = flockState(params, nextStep, nextStep >= state.totalSteps ? "Timeline ended; boids still run live." : "Step advanced flock behavior.");
          return state;
        },
        reset() {
          state = flockState(params, 0, "The flock reset to a fresh seed.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Flock Sync", value: fmtD(state.cohesionScore, 2), helper: "Combined cohesion, alignment, separation tuning" },
      { label: "Pace", value: fmtD(state.pace, 2), helper: "Estimated collective velocity" },
      { label: "Birds", value: fmtD(params.flockCount, 0), helper: "Active boids" },
    ],
    getNarrative: (state, params, mode) => ({
      intro: "This version upgrades flocking with stronger steering composition and real bird-like wing cadence.",
      now: `Mode ${params.mouseMode} with ${fmtD(params.flockCount, 0)} birds, speed ${fmtD(params.speed, 2)}, neighbor radius ${fmtD(params.neighborhood, 0)}.`,
      changed: state.lastEvent,
      notice: mode === "learn" ? "Try Repel first, then Swirl. You can feel the difference in steering field shape." : "For cinematic motion: moderate speed, higher alignment, medium trail, and swirl mouse mode.",
      why: "Layered steering plus interaction modes makes the flock feel alive rather than purely procedural.",
      tryNext: ["Use Murmuration for tight synchronized flow.", "Use Predator pass and drag quickly through the flock to open dynamic lanes."],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Organic flock motion",
        accent: "var(--cyan)",
        hint: "Move mouse to steer birds. Hold click for stronger influence.",
        hud: (s, p, shell) => `${shell.play ? "Flock live" : "Flock slowed"} • Mouse ${p.mouseMode}`,
        sub: (s, p) => `Birds ${fmtD(p.flockCount, 0)} | Pace ${fmtD(s.pace, 2)}`,
        modeNote: (s, p, shell) => shell.mode === "learn" ? "Repel behaves like a predator. Attract behaves like a feeding zone." : "Swirl creates a curved velocity field around the cursor.",
        body: (s, p) => `Cohesion pulls neighbors together, alignment synchronizes heading, separation avoids collisions, and mouse mode injects local steering force.`,
        compareNote: (s, p, shell) => shell.compare ? "Compare mode can contrast repel vs attract steering patterns." : "Use presets to quickly benchmark different flock personalities.",
        init(w, h, params) {
          const random = V.seeded(9103 + params.flockCount * 13);
          return {
            birds: Array.from({ length: params.flockCount }, () => {
              const angle = random() * Math.PI * 2;
              return {
                x: w * (0.1 + random() * 0.8),
                y: h * (0.16 + random() * 0.56),
                vx: Math.cos(angle) * (0.6 + random() * 1.2),
                vy: Math.sin(angle) * (0.6 + random() * 1.2),
                flap: random() * Math.PI * 2,
              };
            }),
          };
        },
        draw({ ctx, scene, w, h, dt, touches, params }) {
          const frame = Math.max(0.45, Math.min(2.2, dt / 16.6667));
          const skies = {
            dusk: ["rgba(12,20,42,1)", "rgba(85,65,145,0.22)", "rgba(224,231,255,0.82)"],
            day: ["rgba(10,85,140,0.98)", "rgba(120,220,255,0.2)", "rgba(3,19,37,0.72)"],
            night: ["rgba(3,8,26,1)", "rgba(39,57,95,0.22)", "rgba(241,245,249,0.8)"],
          };
          const sky = skies[params.palette];

          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, sky[0]);
          bg.addColorStop(1, "rgba(2,8,20,1)");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          ctx.fillStyle = `rgba(4,10,24,${Math.max(0, Math.min(0.7, params.trail))})`;
          ctx.fillRect(0, 0, w, h);

          const glow = ctx.createRadialGradient(w * 0.74, h * 0.2, 0, w * 0.74, h * 0.2, h * 0.64);
          glow.addColorStop(0, sky[1]);
          glow.addColorStop(1, "rgba(15,23,42,0)");
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, w, h);

          const birds = scene.birds;
          const neighborR = params.neighborhood;
          const sepR = Math.max(14, params.neighborhood * 0.28);
          const maxSpeed = 1.5 + params.speed * 2.2;
          const minSpeed = 0.35 + params.speed * 0.35;
          const maxForce = 0.028 + params.speed * 0.022;
          const margin = 40;

          for (let i = 0; i < birds.length; i += 1) {
            const b = birds[i];
            let sepX = 0;
            let sepY = 0;
            let aliX = 0;
            let aliY = 0;
            let cohX = 0;
            let cohY = 0;
            let n = 0;
            let sn = 0;

            for (let j = 0; j < birds.length; j += 1) {
              if (i === j) continue;
              const o = birds[j];
              const dx = o.x - b.x;
              const dy = o.y - b.y;
              const d2 = dx * dx + dy * dy;
              if (d2 <= 0.0001 || d2 > neighborR * neighborR) continue;
              n += 1;
              aliX += o.vx;
              aliY += o.vy;
              cohX += o.x;
              cohY += o.y;

              if (d2 < sepR * sepR) {
                const d = Math.sqrt(d2) + 0.0001;
                sepX -= dx / d;
                sepY -= dy / d;
                sn += 1;
              }
            }

            let ax = 0;
            let ay = 0;
            if (n > 0) {
              aliX /= n; aliY /= n;
              cohX = cohX / n - b.x;
              cohY = cohY / n - b.y;
              ax += (aliX - b.vx) * (0.022 * params.alignment);
              ay += (aliY - b.vy) * (0.022 * params.alignment);
              ax += cohX * (0.00036 * params.cohesion);
              ay += cohY * (0.00036 * params.cohesion);
            }
            if (sn > 0) {
              sepX /= sn; sepY /= sn;
              ax += sepX * (0.078 * params.separation);
              ay += sepY * (0.078 * params.separation);
            }

            if (b.x < margin) ax += (margin - b.x) * 0.0025;
            if (b.x > w - margin) ax -= (b.x - (w - margin)) * 0.0025;
            if (b.y < margin) ay += (margin - b.y) * 0.0025;
            if (b.y > h * 0.8) ay -= (b.y - h * 0.8) * 0.0032;

            for (let t = 0; t < touches.length; t += 1) {
              const touch = touches[t];
              const dx = touch.x - b.x;
              const dy = touch.y - b.y;
              const d2 = dx * dx + dy * dy;
              if (d2 > params.touchRadius * params.touchRadius) continue;
              const d = Math.sqrt(d2) + 0.0001;
              const falloff = 1 - d / params.touchRadius;
              const strength = (0.12 + (touch.down ? 0.2 : 0)) * params.touchBias * falloff;
              if (params.mouseMode === "attract") {
                ax += (dx / d) * strength;
                ay += (dy / d) * strength;
              } else if (params.mouseMode === "swirl") {
                const sx = -dy / d;
                const sy = dx / d;
                ax += sx * strength;
                ay += sy * strength;
              } else {
                ax -= (dx / d) * strength;
                ay -= (dy / d) * strength;
              }
            }

            const am = Math.sqrt(ax * ax + ay * ay) || 1;
            if (am > maxForce) {
              ax = (ax / am) * maxForce;
              ay = (ay / am) * maxForce;
            }

            b.vx = (b.vx + ax * frame) * 0.992;
            b.vy = (b.vy + ay * frame) * 0.992;
            let sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
            if (sp > maxSpeed) {
              b.vx = (b.vx / sp) * maxSpeed;
              b.vy = (b.vy / sp) * maxSpeed;
              sp = maxSpeed;
            } else if (sp < minSpeed) {
              b.vx = (b.vx / sp) * minSpeed;
              b.vy = (b.vy / sp) * minSpeed;
              sp = minSpeed;
            }

            b.x += b.vx * frame * 1.6;
            b.y += b.vy * frame * 1.6;
            if (b.x < -30) b.x = w + 30;
            if (b.x > w + 30) b.x = -30;
            if (b.y < 10) b.y = h * 0.75;
            if (b.y > h * 0.82) b.y = 10;

            b.flap += (0.18 + sp * 0.06) * params.wingFlap * frame;
          }

          for (let i = 0; i < birds.length; i += 1) {
            const b = birds[i];
            const angle = Math.atan2(b.vy, b.vx);
            const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
            const wing = 2.2 + Math.sin(b.flap) * (2.0 + params.wingFlap * 0.9);
            const body = 6.2 + sp * 0.75;

            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(angle);

            ctx.strokeStyle = sky[2];
            ctx.lineWidth = 1.55;
            ctx.beginPath();
            ctx.moveTo(-body, 0);
            ctx.quadraticCurveTo(-2, -wing, 0, -1.2);
            ctx.quadraticCurveTo(2, -wing, body, 0);
            ctx.stroke();

            ctx.strokeStyle = "rgba(15,23,42,0.35)";
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(-1.5, 0);
            ctx.lineTo(2.2, 0);
            ctx.stroke();
            ctx.restore();
          }
        },
      });
    },
  };

  V.upsert(flockingSky, "kaleidoscope-flow-painter", "after");
})();
