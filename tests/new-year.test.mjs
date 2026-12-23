import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseNewYearArticle, announcementCandidate, parsePrimeResurgencePages, candidateIdFor, selectNearRotationCandidate } from "../scripts/lib/prime-resurgence-sync.mjs";
import { lineupFromInventory } from "../scripts/lib/prime-vault-inventory.mjs";
import { validateAnnouncementCandidates } from "../js/data-validation.js";
import { resolveRotationState } from "../js/rotation-schedule.js";
import { selectAnnouncementPreview } from "../js/rotation-ui-controller.js";

const news = readFileSync(new URL("./fixtures/new-year-2027.html", import.meta.url), "utf8");
const article = parseNewYearArticle(news);
const candidate = announcementCandidate(article, "2026-12-23T02:00:00.000Z");
const names = candidate.primeWarframes;

test("one eight-frame announcement, Eastern winter time and order-independent identity", () => {
  assert.equal(candidate.effectiveAt, "2027-01-07T19:00:00Z");
  assert.equal(candidate.endsAt, "2027-02-04T19:00:00Z");
  assert.equal(names.length, 8);
  assert.equal(candidateIdFor([...names].reverse(), candidate.effectiveAt), candidate.id);
  assert.throws(() => candidateIdFor([...names.slice(1), names[2]], candidate.effectiveAt));
  assert.throws(() => parseNewYearArticle(news.replace("Atlas", "Gauss")));
  assert.throws(() => parseNewYearArticle(news.replace("February 4", "February 5")));
  const data = { schemaVersion: 1, candidates: [candidate] };
  assert.ok(validateAnnouncementCandidates(data));
  assert.throws(() => validateAnnouncementCandidates({ ...data, candidates: [candidate, candidate] }));
  assert.throws(() => validateAnnouncementCandidates({ ...data, candidates: [{ ...candidate, verified: true }] }));
  assert.equal(selectNearRotationCandidate(data, new Date(candidate.effectiveAt)).candidate.id, candidate.id);
});

test("pending event remains display only and published window is half open", () => {
  const start = Date.parse(candidate.effectiveAt);
  const end = Date.parse(candidate.endsAt);
  const event = { id: candidate.id, startsAt: candidate.effectiveAt, endsAt: candidate.endsAt };
  assert.equal(selectAnnouncementPreview([candidate], start), candidate);
  assert.equal(selectAnnouncementPreview([candidate], end), null);
  for (const time of [start - 1, start, end - 1, end]) {
    assert.equal(resolveRotationState([event], time).activeRotation, time >= start && time < end ? event : null);
  }
});

test("bilingual event cards and mock trader require the complete lineup", () => {
  const page = prefix => `<section id="current"><div class="SectionTitle">Prime Resurgence New Year’s Event</div>
    <div class="ContentSection-content desktopOnly">${names.map((name, i) => `<div class="CurrentGridCell">
      <img class="CurrentGridCell-image" src="https://content.warframe.com/${i}.png">
      <div class="CurrentGridCell-title">${prefix}${name}<p>Warframe</p></div></div>`).join("")}</div></section>`;
  assert.deepEqual(parsePrimeResurgencePages(page(""), page("测试")).warframes.map(item => item.name), names);
  assert.throws(() => parsePrimeResurgencePages(page("").replace("Zephyr", "Hydroid"), page("测试")));
  const inputs = JSON.parse(readFileSync(new URL("./fixtures/prime-vault-inventory.json", import.meta.url)));
  const equipmentEn = names.map((name, i) => ({ name, uniqueName: "/Lotus/Powersuits/Test" + i, productCategory: "Suits" }));
  const manifest = equipmentEn.map(item => ({ ItemType: item.uniqueName, PrimePrice: 1 }));
  const relic = inputs.relicExport.find(item => item.uniqueName.endsWith("Bronze"));
  manifest.push({ ItemType: relic.uniqueName, RegularPrice: 1 });
  const inventory = () => lineupFromInventory({ manifest, startsAt: article.startsAt, endsAt: article.endsAt }, { ...inputs, equipmentEn, equipmentZh: equipmentEn });
  assert.deepEqual(inventory().warframes.map(item => item.name), names);
  manifest.shift();
  assert.throws(inventory);
});
