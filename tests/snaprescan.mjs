/***********************************************************************
 *          snaprescan.mjs
 *
 *      Rescan on a folder snapshot: the folder added where the browser
 *      hands over files, not a folder handle (Firefox, a phone). It
 *      had no Rescan, and its row told the user to add the folder
 *      again, which refreshed nothing: what was already in was dropped
 *      as a duplicate, and what was new became a second source.
 *
 *      Now Rescan asks for the folder again and the SAME source takes
 *      the new pick: the new track comes in, the one deleted from the
 *      disk goes, the source keeps its id (its lists, plays, hearts
 *      and places hang on it), the queue keeps what is still there,
 *      and all of it survives a reload. Choosing another folder
 *      changes nothing and says so.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {cpSync, rmSync, mkdirSync} from "fs";
import {join} from "path";
import {ensure_fixtures} from "./fixtures.mjs";
import {OUT, launch, new_page, boot, route, add_source, cue_source, report} from "./lib.mjs";

const FIX = ensure_fixtures();
let failures = 0;
function check(ok, what)
{
    console.log((ok ? "ok    " : "FAIL  ") + what);
    failures += ok ? 0 : 1;
}

/*  A copy of the fixtures the test can change under the app's feet. */
const WORK = join(OUT, "snaprescan");
const DIR = join(WORK, "music");
const ELSE = join(WORK, "elsewhere");
rmSync(WORK, {recursive: true, force: true});
mkdirSync(WORK, {recursive: true});
cpSync(FIX.music, DIR, {recursive: true});
mkdirSync(ELSE, {recursive: true});
cpSync(join(FIX.tones, "Test Tones/02 - C5 523.mp3"), join(ELSE, "stray.mp3"));

const count_of = async (page) => {
    const txt = await page.locator(".MUS_SRCROW .MUS_T2").first().textContent();
    return Number((txt.match(/\d+/) || ["-1"])[0]);
};
const source_ids = (page) => page.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open("yunomusica");
    req.onsuccess = () => {
        const all = req.result.transaction("sources", "readonly").objectStore("sources").getAll();
        all.onsuccess = () => {
            req.result.close();
            resolve(all.result.map((r) => r.id));
        };
    };
    req.onerror = () => resolve([]);
}));
const queue_names = async (page) => {
    await route(page, "#/player", 600);
    return page.locator(".MUS_QROW .MUS_T1").allTextContents();
};
async function rescan_with(page, dir)
{
    await route(page, "#/sources", 600);
    const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.click(".MUS_SRCROW .MUS_RESCAN")
    ]);
    await chooser.setFiles([dir]);
    await page.waitForTimeout(3000);
}

const browser = await launch();
const page = await new_page(browser, {locale: "en-US"});
await boot(page);
await add_source(page, [DIR], 1, 2500);
await cue_source(page);

await route(page, "#/sources", 600);
const before = await count_of(page);
const ids = await source_ids(page);
const said = await page.locator(".MUS_SRCROW .MUS_SRCSTATE").first().getAttribute("data-i18n");
check(said === "snapshot rescan", `the row says Rescan refreshes it (${said})`);
check(await page.locator(".MUS_SRCROW .MUS_RESCAN").count() === 1, "a folder snapshot has Rescan");
const q0 = await queue_names(page);

/*  The disk changes: one track arrives, one is deleted. */
mkdirSync(join(DIR, "Tones"), {recursive: true});
cpSync(join(FIX.tones, "Test Tones/01 - A4 440.mp3"), join(DIR, "Tones/01 - A4 440.mp3"));
rmSync(join(DIR, "Ramones/Rocket to Russia/02 - Rockaway Beach.mp3"));

/*  Another folder first: nothing may change. */
await rescan_with(page, ELSE);
const note = await page.locator(".MUS_SRCNOTE_TEXT").textContent().catch(() => "");
check(/elsewhere/.test(note) && /music/.test(note), `another folder is refused, and said: ${note}`);
check(await count_of(page) === before, `and the source still holds ${before}`);
await page.click(".MUS_SRCNOTE .MUS_QBTN").catch(() => {});

/*  The same folder. */
await rescan_with(page, DIR);
const rows = await page.locator(".MUS_SRCROW").count();
const after = await count_of(page);
check(rows === 1, `still one source, not a second one (${rows})`);
check(after === before, `the new one in, the deleted one out: ${before} → ${after}`);
const ids2 = await source_ids(page);
check(ids2.length === 1 && ids2[0] === ids[0], "the source keeps its id, and with it its plays, hearts and places");

const q1 = await queue_names(page);
const expect = q0.filter((n) => !/Rockaway/i.test(n));
check(JSON.stringify(q1) === JSON.stringify(expect),
      `the queue keeps what is still there: ${q0.length} → ${q1.length}`);

/*  What the source holds now: queued again, the new track is there
    and the deleted one is not. */
await cue_source(page);
const q2 = await queue_names(page);
check(q2.some((n) => /A4 440/.test(n)), "the new track is in the source");
check(!q2.some((n) => /Rockaway/i.test(n)), "the deleted one is not");

/*  And it is on disk. */
await page.reload({waitUntil: "networkidle"});
await page.waitForTimeout(2500);
await route(page, "#/sources", 800);
check(await count_of(page) === after, "after a reload the source still holds " + after);
await page.screenshot({path: `${OUT}/snaprescan.png`});

const errs = report(page);
await browser.close();
process.exit(failures || errs ? 1 : 0);
