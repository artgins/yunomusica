/***********************************************************************
 *          bigart.mjs
 *
 *      A tap on the cover gives it the screen, with the player under it.
 *
 *      1. In portrait the queue folds away and the cover grows to the
 *         width of the card, square, with the title, the seek bar and
 *         the transport still on screen under it. Nothing has to be
 *         scrolled to reach them.
 *      2. It goes back the four ways a user would try: a tap on the
 *         cover, Escape, the Back button (which must not leave the
 *         deck), and going to another screen.
 *      3. In landscape the cover takes the start half and the player
 *         sits beside it, not under it, and still nothing scrolls.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {readdirSync, statSync} from "fs";
import {join} from "path";
import {OUT, launch, new_page, boot, route, add_source, cue_source, report} from "./lib.mjs";
import {ensure_fixtures} from "./fixtures.mjs";

const FIX = ensure_fixtures();

function walk(dir, out = [])
{
    for(const n of readdirSync(dir)) {
        const p = join(dir, n);
        if(statSync(p).isDirectory()) { walk(p, out); } else { out.push(p); }
    }
    return out;
}

let bad = false;
function check(ok, what)
{
    console.log((ok ? "   ok  " : ">>> FALLA ") + what);
    if(!ok) {
        bad = true;
    }
}

const browser = await launch();
const page = await new_page(browser, {viewport: {width: 412, height: 915}, mobile: true});

await boot(page);
await add_source(page, walk(FIX.music), 2, 2500);
await cue_source(page);
await route(page, "#/player", 900);

/*  Everything the test measures, in one read. */
const look = () => page.evaluate(() => {
    const box = (sel) => {
        const $e = document.querySelector(sel);
        if(!$e || !$e.offsetParent && getComputedStyle($e).position !== "fixed") {
            return null;
        }
        const r = $e.getBoundingClientRect();
        return {x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom};
    };
    const $deck = document.querySelector(".MUS_DECK");
    const $art = document.querySelector(".MUS_DECKART");
    return {
        big:       $deck.classList.contains("is-bigart"),
        deck:      box(".MUS_DECK"),
        scrolls:   $deck.scrollHeight > $deck.clientHeight + 1,
        wide:      document.documentElement.scrollWidth > window.innerWidth,
        card:      box(".MUS_DECKCARD"),
        art:       box(".MUS_DECKART"),
        queue:     box(".MUS_DECKSCROLL"),
        title:     box(".MUS_DECKTITLE"),
        seek:      box(".MUS_SEEK_DJ"),
        transport: box(".MUS_TRANSPORT"),
        viz:       box(".MUS_DECK .MUS_VIZ"),
        pressed:   $art.getAttribute("aria-pressed"),
        label:     $art.getAttribute("aria-label"),
        hash:      location.hash
    };
});

const open = async () => {
    await page.click(".MUS_DECKART");
    await page.waitForTimeout(500);
};

/*  0. the normal deck */
const before = await look();
console.log("0. normal: carátula", before.art && Math.round(before.art.w),
            "| cola visible:", !!before.queue, "| etiqueta:", before.label);
check(!before.big && before.queue && before.art && before.art.w < 130,
      "el deck empieza normal: carátula pequeña y cola a la vista");
check(before.pressed === "false" && before.label === "Ampliar la carátula",
      "la carátula se anuncia como botón que la amplía");

/*  1. portrait, enlarged */
await open();
const big = await look();
await page.screenshot({path: `${OUT}/bigart-portrait.png`});
console.log("1. ampliada: carátula", Math.round(big.art.w), "x", Math.round(big.art.h),
            "| tarjeta", Math.round(big.card.w), "| transporte abajo en", Math.round(big.transport.b),
            "| deck acaba en", Math.round(big.deck.b));
check(big.big && !big.queue, "la cola se pliega");
check(Math.abs(big.art.w - big.art.h) <= 1, "la carátula sigue cuadrada");
check(big.art.w >= big.card.w - 40, "la carátula ocupa el ancho de la tarjeta");
check(big.title && big.seek && big.transport, "título, barra y transporte siguen en pantalla");
check(big.art.b <= big.title.y && big.title.b <= big.seek.y && big.seek.b <= big.transport.y,
      "en orden: carátula, título, barra, transporte");
check(big.transport.b <= big.deck.b && !big.scrolls, "no hay que hacer scroll para llegar al transporte");
check(!big.viz, "el visualizador se aparta");
check(!big.wide, "nada se sale del ancho");
check(big.pressed === "true" && big.label === "Volver a la cola",
      "el botón dice ahora que vuelve a la cola");

/*  2. the four ways back */
await page.click(".MUS_DECKART");
await page.waitForTimeout(500);
let back = await look();
check(!back.big && back.queue && back.art.w < 130 && back.label === "Ampliar la carátula",
      "un toque en la carátula devuelve la cola");

await open();
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
back = await look();
check(!back.big && back.queue, "Escape devuelve la cola");

await open();
await page.goBack();
await page.waitForTimeout(800);
back = await look();
console.log("   tras Atrás el hash es", back.hash);
check(!back.big && back.queue && back.hash === "#/player",
      "Atrás devuelve la cola y no saca del reproductor");

/*  A Back after that one is a normal Back again: nothing of ours is
    left in the history to swallow it. */
await open();
await page.click(".MUS_DECKART");
await page.waitForTimeout(800);
check((await look()).hash === "#/player", "cerrada con un toque, la historia queda donde estaba");

await open();
await route(page, "#/library", 900);
await route(page, "#/player", 900);
back = await look();
check(!back.big && back.queue, "ir a otra pantalla y volver la deja cerrada");

/*  3. landscape */
await page.setViewportSize({width: 915, height: 412});
await page.waitForTimeout(500);
await open();
const land = await look();
await page.screenshot({path: `${OUT}/bigart-landscape.png`});
console.log("3. apaisado: carátula", Math.round(land.art.w), "x", Math.round(land.art.h),
            "| tarjeta alto", Math.round(land.card.h),
            "| transporte de", Math.round(land.transport.x), "a", Math.round(land.transport.r));
check(land.big && !land.queue, "apaisado: la cola se pliega");
check(Math.abs(land.art.w - land.art.h) <= 1, "apaisado: la carátula sigue cuadrada");
check(land.art.h >= land.card.h * 0.6, "apaisado: la carátula ocupa el alto de la tarjeta");
check(land.art.r <= land.transport.x && land.art.r <= land.seek.x,
      "apaisado: el reproductor va al lado de la carátula, no debajo");
check(land.transport.b <= land.deck.b && !land.scrolls, "apaisado: no hay que hacer scroll");
check(!land.wide, "apaisado: nada se sale del ancho");
await page.click(".MUS_DECKART");
await page.waitForTimeout(500);

if(report(page)) {
    bad = true;
}
await browser.close();
process.exit(bad ? 1 : 0);
