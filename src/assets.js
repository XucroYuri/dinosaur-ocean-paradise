const data = document.getElementById("archive");
const archive = data ? JSON.parse(data.textContent) : {};
const root = document.documentElement?.dataset.root ?? "";
data?.remove();

export function asset(name) {
  return archive[name] ?? `${root}assets/${name}`;
}
