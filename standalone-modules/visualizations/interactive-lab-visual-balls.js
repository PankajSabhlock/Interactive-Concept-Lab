(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function multiBallState(params, step, lastEvent) {
    const index = clamp(step, 0, params.steps);
    const progress = index / Math.max(params.steps, 1);
    const modeLift =
      params.motionMode === "orbit"
        ? 1.2
        : params.motionMode === "magnet"
          ? 1.1
          : params.motionMode === "spring"
            ? 1.15
            : 0.95;

    return {
      step: index,
      totalSteps: params.steps,
      energy: params.ballCount * params.bounce * modeLift + params.gravity * 36,
      coherence: params.linkStrength * 0.8 + params.pointerForce * 0.55 + Math.sin(progress * Math.PI * 3) * 0.4,
      lastEvent,
    };
  }

  const multiBallPlayground = {
    id: "multi-ball-playground",
    dimension: "transitions-visualizations",
    title: "Multi-Ball Playground",
    shortDescription:
      "Switch between bounce, orbit, magnet, and spring modes, with direct dragging and touch steering.",
    longDescription:
      "A more intuitive multi-ball playground with mode-based motion behavior, grab-and-drag interaction, and optional spring links.",
    difficulty: "beginner",
    tags: ["visualization", "balls", "motion", "drag", "playful"],
    defaultParams: {
      ballCount: 14,
      gravity: 0.22,
      bounce: 0.9,
      pointerForce: 1.3,
      linkStrength: 0.4,
      trailFade: 0.08,
      motionMode: "bounce",
      steps: 220,
    },
    controls: [
      { id: "motionMode", type: "select", label: "Motion mode", options: [{ label: "Bounce", value: "bounce" }, { label: "Orbit", value: "orbit" }, { label: "Magnet", value: "magnet" }, { label: "Spring", value: "spring" }] },
      { id: "ballCount", type: "range", label: "Ball count", min: 6, max: 26, step: 2, unit: "" },
      { id: "gravity", type: "range", label: "Gravity", min: 0, max: 0.7, step: 0.02, unit: "" },
      { id: "bounce", type: "range", label: "Bounce", min: 0.72, max: 0.99, step: 0.01, unit: "" },
      { id: "pointerForce", type: "range", label: "Pointer pull", min: 0.2, max: 2.6, step: 0.1, unit: "" },
      { id: "linkStrength", type: "range", label: "Link strength", min: 0, max: 1.2, step: 0.05, unit: "" },
      { id: "trailFade", type: "range", label: "Trail fade", min: 0.03, max: 0.18, step: 0.01, unit: "" },
    ],
    presets: [
      {
        id: "orbit-weave",
        title: "Orbit weave",
        description: "Light gravity with coherent circular motion.",
        patch: { motionMode: "orbit", ballCount: 12, gravity: 0.08, bounce: 0.94, pointerForce: 1.4, linkStrength: 0.45, trailFade: 0.06 },
      },
      {
        id: "magnet-field",
        title: "Magnet field",
        description: "Balls cluster and reorganize around your pointer.",
        patch: { motionMode: "magnet", ballCount: 16, gravity: 0.12, bounce: 0.88, pointerForce: 2, linkStrength: 0.35, trailFade: 0.08 },
      },
      {
        id: "spring-mesh",
        title: "Spring mesh",
        description: "Soft linked balls that stretch and rebound.",
        patch: { motionMode: "spring", ballCount: 18, gravity: 0.18, bounce: 0.84, pointerForce: 1.6, linkStrength: 0.9, trailFade: 0.1 },
      },
    ],
    status: "live",
    createSimulation(params) {
      let state = multiBallState(
        params,
        0,
        "The stage starts neutral so each motion mode feels distinct when you switch."
      );

      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = multiBallState(
            params,
            0,
            "Multi-ball settings changed, so the stage reset with a new motion character."
          );
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = multiBallState(
            params,
            nextStep,
            nextStep >= state.totalSteps
              ? "The timeline completed, but the balls still react to dragging and touch."
              : "Another playback step shifted the balance between gravity and group coherence."
          );
          return state;
        },
        reset() {
          state = multiBallState(params, 0, "The multi-ball stage returned to its opening layout.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (state, params) => [
      { label: "Mode", value: params.motionMode, helper: "Current motion behavior" },
      { label: "Coherence", value: fmtD(state.coherence, 2), helper: "How strongly the group wants to stay organized" },
      { label: "Ball count", value: fmtD(params.ballCount, 0), helper: "Bodies active in the stage" },
    ],
    getNarrative: (state, params, mode) => ({
      intro:
        "This upgraded playground is mode-first, so the user can immediately feel the difference between bouncing, orbiting, magnetic gathering, and spring-linked motion.",
      now: `The stage is running in ${params.motionMode} mode with ${fmtD(params.ballCount, 0)} balls and link strength ${fmtD(params.linkStrength, 2)}.`,
      changed: state.lastEvent,
      notice:
        mode === "learn"
          ? "Press and drag a nearby ball. Direct grabbing makes the mode differences much easier to understand."
          : "Switch from Bounce to Spring and compare how the same gesture changes the whole group.",
      why: "Mode naming and direct dragging make abstract motion systems feel much more intuitive.",
      tryNext: [
        "Grab a ball and drag it across the stage in Spring mesh.",
        "Load Magnet field and use two touches or quick sweeps to reorganize the cluster.",
      ],
    }),
    mountViz(el, state, shellState) {
      return V.mountCanvas(el, state, shellState, {
        eyebrow: "Transitions & Visualizations",
        title: "Mode-driven multi-ball motion",
        accent: "var(--coral)",
        hint: "Press a nearby ball to drag it directly.",
        hud: (currentState, params, shell) =>
          shell.play ? "Physics loop is active" : "Paused loop, live direct manipulation",
        sub: (currentState, params) =>
          `${params.motionMode} mode | Coherence ${fmtD(currentState.coherence, 2)}`,
        modeNote: (currentState, params, shell) =>
          shell.mode === "learn"
            ? "Dragging a ball is the fastest way to understand each mode."
            : "Use the motion mode switch like a behavior palette, not just a tuning slider.",
        body: (currentState, params) =>
          `Bounce keeps impacts crisp, Orbit wraps the group around the center, Magnet pulls toward touches, and Spring turns the stage into a soft elastic mesh.`,
        compareNote: (currentState, params, shell) =>
          shell.compare
            ? "Compare mode can later place two motion modes side by side."
            : "A future compare view can replay the same drag path in Bounce and Spring.",
        init(w, h, params) {
          const random = V.seeded(
            901 +
              Math.round(
                params.ballCount * 13 +
                  params.gravity * 1000 +
                  params.bounce * 1000 +
                  params.pointerForce * 100
              )
          );
          return {
            grabbed: -1,
            balls: Array.from({ length: params.ballCount }, (_, index) => ({
              x: w * (0.2 + random() * 0.6),
              y: h * (0.18 + random() * 0.58),
              vx: (random() - 0.5) * 1.8,
              vy: (random() - 0.5) * 1.3,
              r: 12 + random() * 8,
              hue: 175 + index * 9 + (random() - 0.5) * 18,
            })),
          };
        },
        draw({ ctx, scene, w, h, dt, p, touches, params, shell }) {
          const motion = shell.play ? 0.84 + shell.speed * 0.14 : 0.36;

          ctx.fillStyle = `rgba(2,6,23,${Math.min(0.22, params.trailFade * 1.8)})`;
          ctx.fillRect(0, 0, w, h);

          const centerX = w * 0.5;
          const centerY = h * 0.5;

          if (!p.down) scene.grabbed = -1;
          if (p.down && scene.grabbed < 0) {
            let best = -1;
            let bestDist = 46;
            scene.balls.forEach((ball, index) => {
              const dx = ball.x - p.x;
              const dy = ball.y - p.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < bestDist) {
                best = index;
                bestDist = dist;
              }
            });
            scene.grabbed = best;
          }

          scene.balls.forEach((ball, index) => {
            if (scene.grabbed === index && p.down) {
              ball.x = p.x;
              ball.y = p.y;
              ball.vx = p.dx * 0.12;
              ball.vy = p.dy * 0.12;
              return;
            }

            touches.forEach((touch) => {
              const dx = touch.x - ball.x;
              const dy = touch.y - ball.y;
              const dist = Math.sqrt(dx * dx + dy * dy) + 1;
              const pull = params.pointerForce * (touch.down ? 0.018 : 0.01) * dt;

              if (params.motionMode === "magnet") {
                ball.vx += (dx / dist) * pull;
                ball.vy += (dy / dist) * pull;
              } else if (params.motionMode === "orbit") {
                ball.vx += (-dy / dist) * pull * 0.75;
                ball.vy += (dx / dist) * pull * 0.75;
              } else {
                ball.vx += (dx / dist) * pull * 0.55;
                ball.vy += (dy / dist) * pull * 0.55;
              }
            });

            const dxCenter = centerX - ball.x;
            const dyCenter = centerY - ball.y;
            const distCenter = Math.sqrt(dxCenter * dxCenter + dyCenter * dyCenter) + 1;

            if (params.motionMode === "orbit") {
              ball.vx += (-dyCenter / distCenter) * 0.024 * dt;
              ball.vy += (dxCenter / distCenter) * 0.024 * dt;
            } else if (params.motionMode === "spring") {
              ball.vx += (dxCenter / distCenter) * params.linkStrength * 0.014 * dt;
              ball.vy += (dyCenter / distCenter) * params.linkStrength * 0.014 * dt;
            }

            ball.vy += params.gravity * 0.036 * dt * motion;
            ball.x += ball.vx * dt * motion;
            ball.y += ball.vy * dt * motion;

            if (ball.x - ball.r < 0) {
              ball.x = ball.r;
              ball.vx = Math.abs(ball.vx) * params.bounce;
            }
            if (ball.x + ball.r > w) {
              ball.x = w - ball.r;
              ball.vx = -Math.abs(ball.vx) * params.bounce;
            }
            if (ball.y - ball.r < 0) {
              ball.y = ball.r;
              ball.vy = Math.abs(ball.vy) * params.bounce;
            }
            if (ball.y + ball.r > h) {
              ball.y = h - ball.r;
              ball.vy = -Math.abs(ball.vy) * params.bounce;
            }
          });

          for (let i = 0; i < scene.balls.length; i += 1) {
            for (let j = i + 1; j < scene.balls.length; j += 1) {
              const a = scene.balls[i];
              const b = scene.balls[j];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              const minDist = a.r + b.r;

              if (dist < minDist) {
                const overlap = (minDist - dist) * 0.5;
                const nx = dx / dist;
                const ny = dy / dist;
                a.x -= nx * overlap;
                a.y -= ny * overlap;
                b.x += nx * overlap;
                b.y += ny * overlap;

                const rvx = b.vx - a.vx;
                const rvy = b.vy - a.vy;
                const impulse = (-(1 + params.bounce) * (rvx * nx + rvy * ny)) / 2;

                if (impulse > 0) {
                  a.vx -= impulse * nx;
                  a.vy -= impulse * ny;
                  b.vx += impulse * nx;
                  b.vy += impulse * ny;
                }
              }

              if (params.linkStrength > 0.05 && dist < 170) {
                const target = params.motionMode === "spring" ? 110 : 80;
                const delta = dist - target;
                const nx = dx / dist;
                const ny = dy / dist;
                const spring = delta * params.linkStrength * 0.0008 * dt;
                a.vx += nx * spring;
                a.vy += ny * spring;
                b.vx -= nx * spring;
                b.vy -= ny * spring;

                ctx.strokeStyle = `rgba(125,211,252,${0.08 + (1 - dist / 180) * 0.18})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
              }
            }
          }

          scene.balls.forEach((ball, index) => {
            const gradient = ctx.createRadialGradient(
              ball.x - ball.r * 0.3,
              ball.y - ball.r * 0.3,
              2,
              ball.x,
              ball.y,
              ball.r * 1.4
            );
            gradient.addColorStop(0, `hsla(${ball.hue},95%,78%,0.96)`);
            gradient.addColorStop(1, `hsla(${ball.hue + 28},88%,56%,0.34)`);
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
            ctx.fill();

            if (scene.grabbed === index && p.down) {
              ctx.strokeStyle = "rgba(251,146,60,0.9)";
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(ball.x, ball.y, ball.r + 6, 0, Math.PI * 2);
              ctx.stroke();
            }
          });
        },
      });
    },
  };

  V.upsert(multiBallPlayground, "fluid-flow-studio", "after");
})();
