export const NEW_YEAR_URL = "https://www.warframe.com/en/news/prime-resurgence-new-years-event-2027";
export const eventFrames = Object.freeze(["Limbo", "Trinity", "Atlas", "Vauban", "Gauss", "Grendel", "Chroma", "Zephyr"].map(name => name + " Prime"));
export const eventStart = "2027-01-07T19:00:00Z";
export const eventEnd = "2027-02-04T19:00:00Z";

export function supportedLineup(names) {
  return Array.isArray(names) && new Set(names).size === names.length
    && (names.length === 2 || (names.length === eventFrames.length && eventFrames.every(name => names.includes(name))));
}

const UTC_RFC3339_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

function normalizedText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function slugify(value) {
  return normalizedText(value)
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function candidateWarframeNames(lineupOrWarframes) {
  const entries = Array.isArray(lineupOrWarframes?.warframes) ? lineupOrWarframes.warframes : lineupOrWarframes;
  if (!Array.isArray(entries) || ![2, 8].includes(entries.length)) throw new Error("Candidate identity requires two or eight Prime Warframes.");
  return entries.map((entry) => typeof entry === "string" ? entry : entry?.name);
}

export function candidateIdFor(lineupOrWarframes, startsAt = null, effectiveDate = null) {
  const names = candidateWarframeNames(lineupOrWarframes);
  if (!supportedLineup(names)) throw new Error("Unsupported or duplicate Prime Warframes.");
  const pair = names
    .map((name) => {
      if (typeof name !== "string" || !name.endsWith(" Prime")) throw new Error(`Invalid Prime Warframe candidate identity: ${name || "missing"}`);
      return slugify(name).replace(/-prime$/, "");
    })
    .sort()
    .join("-");
  const date = startsAt || effectiveDate;
  return date ? `${pair}-${date.slice(0, 7)}` : `${pair}-time-pending`;
}

export function normalizeOfficialTimestamp(value) {
  if (typeof value !== "string" || !UTC_RFC3339_TIMESTAMP.test(value)) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}
