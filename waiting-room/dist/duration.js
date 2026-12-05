"use strict";

// A shared visual vocabulary. One mark always represents one attendance.
(() => {
  const labels = Object.freeze(["4 hours or less", "Over 4 to 8 hours", "Over 8 to 12 hours", "Over 12 hours", "Duration unavailable"]);
  const colors = Object.freeze(["#47776b", "#b7a36c", "#bd755e", "#735a89", "#aab8b6"]);
  const bandForMinutes = minutes => minutes > 720 ? 3 : minutes > 480 ? 2 : minutes > 240 ? 1 : 0;

  function layout(count, width, height, maxPitch = 60) {
    const padding = 12;
    const w = width - 2 * padding, h = height - 2 * padding;
    const columns = Math.max(1, Math.ceil(Math.sqrt(count * w / h)));
    const rows = Math.max(1, Math.ceil(count / columns));
    const pitch = Math.min(maxPitch, w / columns, h / rows);
    return { columns, rows, pitch, left: padding, top: padding, radius: pitch * .36 };
  }

  function fromCounts(counts) {
    return counts.flatMap((count, band) => Array(Math.max(0, count)).fill(band));
  }

  function createDotField(canvas, onSelect) {
    const ctx = canvas.getContext("2d");
    let items = [], selection = null, grid = layout(0, canvas.width, canvas.height);
    let frame = null, positions = new Map();
    const bandOf = item => typeof item === "number" ? item : item.band;
    const point = (index, g = grid) => [
      g.left + (index % g.columns + .5) * g.pitch,
      g.top + (Math.floor(index / g.columns) + .5) * g.pitch
    ];
    function draw(progress = 1, previous = null) {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.getBoundingClientRect().width || canvas.width;
      const visibleScale = width / canvas.width;
      const coords = items.map((item, index) => {
        const [x,y] = point(index);
        const old = previous && typeof item === "object" ? previous.get(item.id) : null;
        const start = old || [canvas.width * .5, 0, Math.min(22, grid.radius * 2)];
        return previous ? [start[0]+(x-start[0])*progress, start[1]+(y-start[1])*progress,
          start[2]+(grid.radius-start[2])*progress] : [x,y,grid.radius];
      });
      // Each visit has exactly one mark at every animation frame.
      colors.forEach((color, band) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        items.forEach((item, index) => {
          if (bandOf(item) !== band) return;
          const [x,y,r] = coords[index];
          ctx.moveTo(x+r,y);
          ctx.arc(x,y,r,0,Math.PI*2);
        });
        ctx.fill();
      });
      // At readable scale, a simple human silhouette inside each mark.
      // At dense scale the same mark resolves to a dot, not a new statistic.
      ctx.fillStyle = "#faf9f6";
      ctx.beginPath();
      coords.forEach(([x,y,r]) => {
        if (r * visibleScale < 7) return;
        ctx.moveTo(x+r*.24,y-r*.27);
        ctx.arc(x,y-r*.27,r*.24,0,Math.PI*2);
        ctx.moveTo(x-r*.48,y+r*.48);
        ctx.quadraticCurveTo(x-r*.47,y+r*.04,x,y+r*.04);
        ctx.quadraticCurveTo(x+r*.47,y+r*.04,x+r*.48,y+r*.48);
        ctx.closePath();
      });
      ctx.fill();
      positions = new Map();
      items.forEach((item,index) => { if (typeof item === "object") positions.set(item.id,coords[index]); });
      if (selection !== null && positions.has(selection)) {
        const [x,y,r] = positions.get(selection);
        ctx.beginPath();
        ctx.arc(x,y,r+Math.max(3,grid.pitch*.16),0,Math.PI*2);
        ctx.strokeStyle = "#202825";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    function finish() {
      if (frame !== null) { window.cancelAnimationFrame?.(frame); frame = null; }
      draw();
    }
    if (onSelect) {
      canvas.addEventListener("click", event => {
        const bounds = canvas.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
        const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
        // Hit-test the actual displayed positions, including during animation.
        let closest = null, distance = Infinity;
        for (const item of items) {
          const p = positions.get(item.id);
          if (!p) continue;
          const d = Math.hypot(x-p[0],y-p[1]);
          if (d < distance && d <= Math.max(p[2]+3,grid.pitch*.71)) {
            closest = item; distance = d;
          }
        }
        if (closest) { finish(); onSelect(closest,true); }
      });
      canvas.addEventListener("keydown", event => {
        const steps = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-grid.columns, ArrowDown:grid.columns};
        if (!(event.key in steps) || !items.length) return;
        event.preventDefault();
        finish();
        const current = items.findIndex(item => item.id === selection);
        const index = current < 0 ? 0 : Math.max(0, Math.min(items.length - 1, current + steps[event.key]));
        onSelect(items[index], false);
      });
    }
    return {
      set(next, selectedId = null, animate = false, referenceCount = null) {
        const oldCount = items.length;
        const previous = positions;
        if (frame !== null) { window.cancelAnimationFrame?.(frame); frame = null; }
        items = next; selection = selectedId;
        // Monthly comparisons anchor the grid to a constant reference population.
        // The weekly replay keeps its existing growing-population zoom.
        grid = layout(Math.max(items.length, referenceCount ?? 0), canvas.width, canvas.height,
          referenceCount === null ? 60 : 90);
        const motion = animate && items.length > oldCount && items.length-oldCount <= 12 &&
          typeof window.requestAnimationFrame === "function" &&
          !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        if (!motion) { draw(); return; }
        let start = null;
        function tick(now) {
          if (start === null) start = now;
          const t = Math.min(1,(now-start)/330);
          draw(1-Math.pow(1-t,3),previous);
          frame = t < 1 ? window.requestAnimationFrame(tick) : null;
        }
        draw(0,previous);
        frame = window.requestAnimationFrame(tick);
      },
      select(id) { if (selection !== id) { selection = id; finish(); } },
      count() { return items.length; }
    };
  }
  window.visitDuration = Object.freeze({ labels, colors, bandForMinutes, fromCounts, layout, createDotField });
  // The article's weekly reference chart is independent of the national data bundle.
  document.querySelectorAll("canvas[data-duration-counts]").forEach(canvas => {
    const counts = canvas.dataset.durationCounts.split(",").map(Number);
    createDotField(canvas).set(fromCounts(counts));
  });
})();
