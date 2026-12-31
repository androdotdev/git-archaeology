export function normalizeRepo(input) {
  return input
    .trim()
    .split(/[?#]/, 1)[0]
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .replace(/\/+$/, "")
    .replace(/\.git$/i, "");
}

export function indexReports(reports) {
  return new Map(
    reports.map((report) => [normalizeRepo(report.repo).toLowerCase(), report]),
  );
}

export function shuffle(reports) {
  const list = reports.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
export function nextSix({ list, offset }) {
  if (offset + 6 < list.length) return { list, offset: offset + 6 };
  // At the cycle boundary, avoid showing any of the last six immediately.
  return {
    list: [...shuffle(list.slice(0, offset)), ...shuffle(list.slice(offset))],
    offset: 0,
  };
}
