"use strict";

// Shared duration categories for the monthly explorer and weekly replay.
// These describe time from arrival to admission, transfer or discharge.
window.visitDuration = Object.freeze({
  labels: Object.freeze(["4 hours or less", "Over 4 to 8 hours", "Over 8 to 12 hours", "Over 12 hours"]),
  bandForMinutes(minutes) {
    return minutes > 720 ? 3 : minutes > 480 ? 2 : minutes > 240 ? 1 : 0;
  },
  // Largest-remainder allocation: exactly 100 dots, with ties favouring
  // the longer band. Labels always use the original counts, not dot counts.
  allocate(counts, size = 100) {
    const total = counts.reduce((sum, count) => sum + count, 0);
    if (!total) return counts.map(() => 0);
    const quotas = counts.map((count, index) => ({
      index, dots: Math.floor(count * size / total), remainder: count * size % total
    }));
    const remaining = size - quotas.reduce((sum, q) => sum + q.dots, 0);
    [...quotas].sort((a, b) => b.remainder - a.remainder || b.index - a.index)
      .slice(0, remaining).forEach(q => q.dots++);
    return quotas.map(q => q.dots);
  }
});
