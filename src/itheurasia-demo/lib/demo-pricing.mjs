// Pure demo pricing: dates are inclusive ISO calendar days.
export function calculatePrice(rules, lotId, sectionId, day) {
  for (const [scope, target] of [
    ["catalog", "*"],
    ["section", sectionId],
    ["lot", lotId],
  ]) {
    const matching = rules.filter(
      (r) =>
        r.active &&
        r.scope === scope &&
        r.target === target &&
        r.from <= day &&
        (!r.to || day <= r.to),
    );
    if (matching.length > 1) throw new Error("overlap");
    if (matching.length === 1) return matching[0];
  }
  return null;
}
export function overlaps(a, b) {
  return (
    a.active &&
    b.active &&
    a.scope === b.scope &&
    a.target === b.target &&
    a.from <= (b.to || "9999-12-31") &&
    b.from <= (a.to || "9999-12-31")
  );
}
