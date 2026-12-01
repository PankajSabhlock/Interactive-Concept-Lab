(() => {
  const V = window.LabVisual;
  const D = V.D;
  const clamp = D.clamp;
  const fmtD = D.fmtD;

  function makeState(params, step, lastEvent) {
    return {
      step: clamp(step, 0, params.steps),
      totalSteps: params.steps,
      birds: params.birds,
      interaction: params.interaction,
      lastEvent,
    };
  }

  const threeBirdsGpgpu = {
    id: "threejs-gpgpu-birds",
    dimension: "transitions-visualizations",
    title: "Three.js GPGPU Birds",
    shortDescription: "High-performance flocking demo pattern with intuitive mouse disturbance behavior.",
    longDescription: "Embeds the Three.js GPGPU birds interaction model directly in the lab shell. Use it when you want larger flock counts and benchmark-level performance behavior.",
    difficulty: "advanced",
    tags: ["threejs", "gpgpu", "birds", "flocking", "performance"],
    defaultParams: {
      birds: 1024,
      interaction: "mouse-disturb",
      steps: 220,
    },
    controls: [
      {
        id: "birds",
        type: "select",
        label: "Bird count profile",
        options: [
          { label: "Light (512)", value: 512 },
          { label: "Balanced (1024)", value: 1024 },
          { label: "Heavy (2048)", value: 2048 },
        ],
      },
      {
        id: "interaction",
        type: "select",
        label: "Interaction mode",
        options: [
          { label: "Mouse disturb", value: "mouse-disturb" },
          { label: "Predator-style feel", value: "predator-feel" },
        ],
      },
    ],
    presets: [
      { id: "benchmark", title: "Benchmark", description: "Balanced high-performance baseline.", patch: { birds: 1024, interaction: "mouse-disturb" } },
      { id: "dense-flight", title: "Dense flight", description: "Heavier visual density profile.", patch: { birds: 2048, interaction: "mouse-disturb" } },
      { id: "predator-pass", title: "Predator pass", description: "Interaction phrased as predator disturbance style.", patch: { birds: 1024, interaction: "predator-feel" } },
    ],
    status: "live",
    createSimulation(params) {
      let state = makeState(params, 0, "GPGPU birds module ready.");
      return {
        getState: () => state,
        setParams(next) {
          params = { ...params, ...next };
          state = makeState(params, 0, "Settings changed.");
        },
        step() {
          const nextStep = clamp(state.step + 1, 0, state.totalSteps);
          state = makeState(params, nextStep, "Stepped timeline.");
          return state;
        },
        reset() {
          state = makeState(params, 0, "Timeline reset.");
          return state;
        },
        isComplete: () => state.step >= state.totalSteps,
      };
    },
    getMetrics: (s) => [
      { label: "Bird Profile", value: fmtD(s.birds, 0), helper: "Configured count profile for this mode" },
      { label: "Interaction", value: s.interaction, helper: "Pointer behavior style" },
      { label: "Pipeline", value: "GPU", helper: "Computation strategy in the source demo" },
    ],
    getNarrative: (s) => ({
      intro: "This module follows the official Three.js birds interaction style as a performance-oriented reference.",
      now: `Bird profile ${fmtD(s.birds, 0)} with interaction ${s.interaction}.`,
      changed: s.lastEvent,
      notice: "Move mouse through the flock to disturb trajectories. Fast sweeps create more dramatic disruption.",
      why: "Use this when you want a forward-looking flock baseline tuned for larger simulated populations.",
      tryNext: ["Compare this with Flocking Sky to choose your preferred visual direction.", "Use Dense flight for heavier scene stress testing."],
    }),
    mountViz(el) {
      el.innerHTML =
        `<div class="viz">` +
        `<div class="vizTop">` +
        `<div><div class="label" style="color:var(--cyan)">Transitions & Visualizations</div><div class="vizTitle">three.js webgl - gpgpu - flocking</div></div>` +
        `<div class="soft note" style="max-width:360px">Reference mode: move mouse to disturb birds. This follows the official Three.js interaction pattern and gives a high-performance flocking baseline.</div>` +
        `</div>` +
        `<div class="vizCanvasWrap" style="height:min(72vh,760px); padding:0; overflow:hidden;">` +
        `<iframe title="Three.js GPGPU Birds" src="https://threejs.org/examples/webgl_gpgpu_birds.html" style="width:100%;height:100%;border:0;display:block;background:#05070f;"></iframe>` +
        `</div>` +
        `<div class="notes"><div class="soft note">If this frame does not load, check network policy for external sites. Your in-project <b>Flocking Sky</b> module remains available for local-first operation.</div></div>` +
        `</div>`;

      return {
        update() {},
        cleanup() {},
      };
    },
  };

  V.upsert(threeBirdsGpgpu, "flocking-sky", "after");
})();
