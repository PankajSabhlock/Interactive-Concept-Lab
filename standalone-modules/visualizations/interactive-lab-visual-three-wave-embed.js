(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function makeState(params, step, lastEvent) {
    return {
      step: clamp(step, 0, params.steps),
      totalSteps: params.steps,
      amplitude: params.amplitude,
      frequency: params.frequency,
      pointSize: params.pointSize,
      lastEvent,
    };
  }

  const moduleDef = {
    id: "three-points-wave-extended",
    dimension: "transitions-visualizations",
    title: "Three.js Points Wave (Extended)",
    shortDescription: "Runs the full extended Three.js wave demo from this project in an embedded frame.",
    longDescription: "This module calls the local points-wave.html extended wave page so you can use your new UI inside the existing Interactive Lab shell.",
    difficulty: "intermediate",
    tags: ["threejs", "points", "waves", "webgl", "embed"],
    defaultParams: {
      amplitude: 1,
      frequency: 2,
      pointSize: 6,
      steps: 220,
    },
    controls: [
      { id: "amplitude", type: "range", label: "Amplitude hint", min: 0, max: 3, step: 0.01, unit: "" },
      { id: "frequency", type: "range", label: "Frequency hint", min: 0.1, max: 10, step: 0.1, unit: "" },
      { id: "pointSize", type: "range", label: "Point size hint", min: 1, max: 60, step: 1, unit: "" },
    ],
    presets: [
      { id: "calm", title: "Calm", description: "Softer values aligned with the wave page preset.", patch: { amplitude: 0.6, frequency: 1.2, pointSize: 5 } },
      { id: "storm", title: "Storm", description: "High-energy values aligned with the wave page preset.", patch: { amplitude: 2.2, frequency: 4.5, pointSize: 8 } },
      { id: "disco", title: "Disco", description: "Fast and punchy values aligned with the wave page preset.", patch: { amplitude: 1.6, frequency: 6.0, pointSize: 10 } },
    ],
    status: "live",
    createSimulation(params) {
      let state = makeState(params, 0, "Embedded extended wave scene is ready.");
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = makeState(params, 0, "Shell control hints updated.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = makeState(params, nextStep, "Shell timeline advanced.");
          return state;
        },
        reset() {
          state = makeState(params, 0, "Shell timeline reset.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (s) => [
      { label: "Amplitude", value: fmtD(s.amplitude, 2), helper: "Current shell-side hint value" },
      { label: "Frequency", value: fmtD(s.frequency, 1), helper: "Current shell-side hint value" },
      { label: "Point Size", value: fmtD(s.pointSize, 0), helper: "Current shell-side hint value" },
    ],
    getNarrative: (s, p, mode) => ({
      intro: "This card hosts your full extended Three.js page directly from the local modular project.",
      now: `The embedded scene is active. Shell hints are amplitude ${fmtD(s.amplitude, 2)}, frequency ${fmtD(s.frequency, 1)}, and size ${fmtD(s.pointSize, 0)}.`,
      changed: s.lastEvent,
      notice: mode === "learn" ? "Use the controls inside the embedded scene for full behavior, including manual time and blending." : "Use the shell as a launcher, then tune everything in the embedded panel.",
      why: "You get deep Three.js controls without rewriting the existing lab shell architecture.",
      tryNext: ["Open the embedded controls and test Calm/Storm/Disco presets.", "Try point sprite upload and blending modes for different looks."],
    }),
    mountViz(el) {
      el.innerHTML =
        `<div class="viz">` +
        `<div class="vizTop">` +
        `<div><div class="label" style="color:var(--cyan)">Transitions & Visualizations</div><div class="vizTitle">Extended Three.js wave scene</div></div>` +
        `<div class="soft note" style="max-width:340px">This view calls <code>./points-wave.html</code> from the same project. Use that panel for play/pause, manual time, blending, sprite upload, and grid rebuild.</div>` +
        `</div>` +
        `<div class="vizCanvasWrap" style="height:min(72vh,760px); padding:0; overflow:hidden;">` +
        `<iframe title="Three.js Points Wave Extended" src="./points-wave.html" style="width:100%;height:100%;border:0;display:block;background:#05070f;"></iframe>` +
        `</div>` +
        `<div class="notes"><div class="soft note">If the frame is blank, verify internet access for the Three.js CDN scripts referenced by <code>points-wave.html</code>.</div></div>` +
        `</div>`;

      return {
        update() {},
        cleanup() {},
      };
    },
  };

  V.upsert(moduleDef, "point-wave-canopy", "after");
})();
