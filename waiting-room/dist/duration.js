"use strict";

// A shared visual vocabulary. One mark always represents one attendance.
(() => {
  const labels = Object.freeze(["4 hours or less", "Over 4 to 8 hours", "Over 8 to 12 hours", "Over 12 hours", "Duration unavailable"]);
  const colors = Object.freeze(["#47776b", "#b7a36c", "#bd755e", "#735a89", "#aab8b6"]);
  const bandForMinutes = minutes => minutes > 720 ? 3 : minutes > 480 ? 2 : minutes > 240 ? 1 : 0;

  function layout(count, width, height) {
    const padding = 12;
    const w = width - 2 * padding, h = height - 2 * padding;
    const columns = Math.max(1, Math.ceil(Math.sqrt(count * w / h)));
    const rows = Math.max(1, Math.ceil(count / columns));
    const pitch = Math.min(60, w / columns, h / rows);
    return { columns, rows, pitch, left: padding, top: padding, radius: pitch * .36 };
  }

  function fromCounts(counts) {
    return counts.flatMap((count, band) => Array(Math.max(0, count)).fill(band));
  }

  function createDotField(canvas, onSelect) {
    const ctx = canvas.getContext("2d");
    let items = [], selection = null, grid = layout(0, canvas.width, canvas.height);
    const bandOf = item => typeof item === "number" ? item : item.band;
    const point = index => [
      grid.left + (index % grid.columns + .5) * grid.pitch,
      grid.top + (Math.floor(index / grid.columns) + .5) * grid.pitch
    ];
    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      grid = layout(items.length, canvas.width, canvas.height);
      // Batch each colour in a single path; every attendance still gets its own circle.
      colors.forEach((color, band) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        items.forEach((item, index) => {
          if (bandOf(item) !== band) return;
          const [x, y] = point(index);
          ctx.moveTo(x + grid.radius, y);
          ctx.arc(x, y, grid.radius, 0, Math.PI * 2);
        });
        ctx.fill();
      });
      if (selection !== null) {
        const index = items.findIndex(item => typeof item === "object" && item.id === selection);
        if (index >= 0) {
          const [x, y] = point(index);
          ctx.beginPath();
          ctx.arc(x, y, grid.radius + Math.max(3, grid.pitch * .2), 0, Math.PI * 2);
          ctx.strokeStyle = "#202825";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
    if (onSelect) {
      canvas.addEventListener("click", event => {
        const bounds = canvas.getBoundingClientRect();
        const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
        const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
        const col = Math.floor((x - grid.left) / grid.pitch), row = Math.floor((y - grid.top) / grid.pitch);
        if (col < 0 || col >= grid.columns || row < 0 || row >= grid.rows) return;
        const item = items[row * grid.columns + col];
        if (item !== undefined) onSelect(item, true);
      });
      canvas.addEventListener("keydown", event => {
        const steps = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-grid.columns, ArrowDown:grid.columns};
        if (!(event.key in steps) || !items.length) return;
        event.preventDefault();
        const current = items.findIndex(item => item.id === selection);
        const index = current < 0 ? 0 : Math.max(0, Math.min(items.length - 1, current + steps[event.key]));
        onSelect(items[index], false);
      });
    }
    return {
      set(next, selectedId = null) { items = next; selection = selectedId; draw(); },
      select(id) { if (selection !== id) { selection = id; draw(); } },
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
