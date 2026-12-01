(() => {
  const D = window.LabData;

  function ensureDim(id, label, summary) {
    if (!D.dims.some((item) => item.id === id)) {
      D.dims.push({ id, label, summary });
    }
  }

  function upsert(module, anchorId, position = "after") {
    const oldIndex = D.modules.findIndex((item) => item.id === module.id);
    if (oldIndex >= 0) D.modules.splice(oldIndex, 1);

    const anchorIndex = anchorId
      ? D.modules.findIndex((item) => item.id === anchorId)
      : -1;

    if (anchorIndex < 0) {
      D.modules.push(module);
      return;
    }

    D.modules.splice(position === "before" ? anchorIndex : anchorIndex + 1, 0, module);
  }

  function hashParams(params) {
    return Object.keys(params)
      .sort()
      .map((key) => `${key}:${params[key]}`)
      .join("|");
  }

  function seeded(seed) {
    let value = seed % 2147483647;
    if (value <= 0) value += 2147483646;
    return () => ((value = (value * 16807) % 2147483647) - 1) / 2147483646;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp01(value) {
    return Math.min(Math.max(value, 0), 1);
  }

  function makePrimaryPointer(pointerMap) {
    const touches = Array.from(pointerMap.values()).sort((a, b) => Number(b.down) - Number(a.down));
    return (
      touches[0] || {
        id: -1,
        x: 0,
        y: 0,
        dx: 0,
        dy: 0,
        active: false,
        down: false,
      }
    );
  }

  function mountCanvas(el, state, shellState, options) {
    el.innerHTML =
      `<div class="viz">` +
      `<div class="vizTop">` +
      `<div><div class="label" style="color:${options.accent}">${options.eyebrow}</div><div class="vizTitle">${options.title}</div></div>` +
      `<div class="soft note vizStat" style="max-width:320px"><div class="vizHud"></div><div class="muted vizSub"></div></div>` +
      `</div>` +
      `<div class="vizCanvasWrap"><canvas class="vizCanvas"></canvas><div class="vizFloat vizHint"></div><div class="vizFloat vizMode"></div></div>` +
      `<div class="notes"><div class="soft note vizBody"></div><div class="soft note vizCompare"></div></div>` +
      `</div>`;

    const canvas = el.querySelector("canvas");
    const hud = el.querySelector(".vizHud");
    const sub = el.querySelector(".vizSub");
    const hint = el.querySelector(".vizHint");
    const mode = el.querySelector(".vizMode");
    const body = el.querySelector(".vizBody");
    const compare = el.querySelector(".vizCompare");
    const ctx = canvas.getContext("2d");

    let params = { ...shellState.params };
    let shell = {
      mode: shellState.mode,
      compare: shellState.compare,
      play: shellState.play,
      speed: shellState.speed,
    };
    let currentState = state;
    let scene = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    const pointerMap = new Map();

    function syncUi() {
      hud.textContent = options.hud(currentState, params, shell);
      sub.textContent = options.sub(currentState, params, shell);
      hint.textContent = options.hint;
      mode.textContent = options.modeNote(currentState, params, shell);
      body.textContent = options.body(currentState, params, shell);
      compare.textContent = options.compareNote(currentState, params, shell);
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect.width || canvas.clientWidth || 1));
      const nextHeight = Math.max(1, Math.round(rect.height || canvas.clientHeight || 1));
      const nextDpr = window.devicePixelRatio || 1;

      if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      scene = options.init(width, height, params, currentState, { seeded, lerp, clamp01 });
    }

    function updatePointer(event, down) {
      const rect = canvas.getBoundingClientRect();
      const prev =
        pointerMap.get(event.pointerId) || {
          id: event.pointerId,
          x: 0,
          y: 0,
          dx: 0,
          dy: 0,
          active: true,
          down: false,
        };
      const nextX = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * width;
      const nextY = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * height;

      pointerMap.set(event.pointerId, {
        id: event.pointerId,
        x: nextX,
        y: nextY,
        dx: nextX - prev.x,
        dy: nextY - prev.y,
        active: true,
        down,
      });
    }

    function handleDown(event) {
      canvas.setPointerCapture(event.pointerId);
      updatePointer(event, true);
    }

    function handleMove(event) {
      const prev = pointerMap.get(event.pointerId);
      updatePointer(event, prev ? prev.down : false);
    }

    function handleUp(event) {
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      updatePointer(event, false);
    }

    function handleLeave(event) {
      pointerMap.delete(event.pointerId);
    }

    canvas.addEventListener("pointerdown", handleDown);
    canvas.addEventListener("pointermove", handleMove);
    canvas.addEventListener("pointerup", handleUp);
    canvas.addEventListener("pointerleave", handleLeave);
    canvas.addEventListener("pointercancel", handleLeave);

    function frame(time) {
      resize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const touches = Array.from(pointerMap.values());

      options.draw({
        ctx,
        scene,
        w: width,
        h: height,
        dt: Math.min(48, last ? time - last : 16),
        t: time / 1000,
        p: makePrimaryPointer(pointerMap),
        touches,
        params,
        state: currentState,
        shell,
        helpers: { seeded, lerp, clamp01 },
      });

      touches.forEach((touch) => {
        touch.dx *= 0.86;
        touch.dy *= 0.86;
        pointerMap.set(touch.id, touch);
      });

      last = time;
      raf = requestAnimationFrame(frame);
    }

    syncUi();
    resize();
    raf = requestAnimationFrame(frame);

    return {
      update(nextState, nextShellState) {
        const prevSig = hashParams(params);
        currentState = nextState;
        params = { ...nextShellState.params };
        shell = {
          mode: nextShellState.mode,
          compare: nextShellState.compare,
          play: nextShellState.play,
          speed: nextShellState.speed,
        };

        if (prevSig !== hashParams(params)) {
          scene = options.init(width, height, params, currentState, { seeded, lerp, clamp01 });
        }

        syncUi();
      },
      cleanup() {
        cancelAnimationFrame(raf);
        canvas.removeEventListener("pointerdown", handleDown);
        canvas.removeEventListener("pointermove", handleMove);
        canvas.removeEventListener("pointerup", handleUp);
        canvas.removeEventListener("pointerleave", handleLeave);
        canvas.removeEventListener("pointercancel", handleLeave);
      },
    };
  }

  ensureDim(
    "transitions-visualizations",
    "Transitions & Visualizations",
    "Fluid motion, calm atmospheres, playful particle systems, and touch-first interactive visuals."
  );

  window.LabVisual = {
    D,
    ensureDim,
    upsert,
    seeded,
    lerp,
    clamp01,
    mountCanvas,
  };
})();
