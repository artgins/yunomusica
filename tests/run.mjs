/***********************************************************************
 *          run.mjs
 *
 *      Runs the suite against the built bundle and prints one line per
 *      test.
 *
 *      Against `dist/`, not the dev server, on purpose: half of what is
 *      under test here is what the build produces — the version stamp,
 *      the manifest, the bundled locales.
 *
 *      Serial, not parallel. Each test drives a real Chrome through
 *      real timeouts, and the failures that matter in this app are
 *      timing-shaped; five browsers competing for the same cores turn a
 *      regression into a flake.
 *
 *      Usage:
 *          npm test                # everything
 *          npm test -- select      # just the ones whose name matches
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {spawn, execFileSync} from "child_process";
import {existsSync} from "fs";
import {dirname, join} from "path";
import {fileURLToPath} from "url";
import {createConnection} from "net";

import {ensure_fixtures} from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT = join(HERE, "..");
const PORT = Number(new URL(process.env.YUNOMUSICA_URL || "http://localhost:4321/").port || 80);

/*  Order matters only in that the cheap ones go first: a broken build
    should not cost three minutes to discover. */
const TESTS = [
    {name: "fallback",  what: "idioma de entrada y dirección"},
    {name: "locales",   what: "los diez cat\u00e1logos completos, sin huecos ni marcadores perdidos"},
    {name: "rescan",    what: "reescanear deja la cola como estaba, menos lo que se fue"},
    {name: "snaprescan", what: "releer una foto fija pide la carpeta y la rellena"},
    {name: "plural",    what: "una pista y tres pistas, en los diez idiomas"},
    {name: "navink",    what: "tinta del nav y de los botones primarios"},
    {name: "ghostink",  what: "la tinta de un bot\u00f3n fantasma (Borrar) se lee en las siete paletas"},
    {name: "minink",    what: "tinta del botón del mini-reproductor"},
    {name: "select",    what: "navegar no cambia lo que suena"},
    {name: "confirm",   what: "aviso antes de sustituir la cola, y s\u00f3lo ah\u00ed"},
    {name: "templist",  what: "el play de la biblioteca suena ya, y la cola oficial espera"},
    {name: "grouping",  what: "agrupar por la m\u00fasica y no por c\u00f3mo se etiquet\u00f3"},
    {name: "tree",      what: "la biblioteca tal como est\u00e1 en el disco, y desde la fuente"},
    {name: "noisytags", what: "una etiqueta que no dice nada cede ante el nombre del fichero"},
    {name: "install",   what: "la app pregunta ella misma si instalarse"},
    {name: "offline",   what: "sin red arranca y sigue tocando lo del dispositivo"},
    {name: "covers",    what: "car\u00e1tulas de internet: solo del disco que suena, y con reintento"},
    {name: "emptyq",    what: "vaciar la cola pregunta antes"},
    {name: "qline",     what: "la l\u00ednea de la cola: vaciar a un lado, ver la cola entera al otro"},
    {name: "deckq",     what: "la cola no repite, lo dice, y puede ocupar la pantalla"},
    {name: "bigart",    what: "un toque en la car\u00e1tula la amplía con el reproductor debajo, y vuelve"},
    {name: "addsrc",    what: "a\u00f1adir fuente no duplica nada, y lee una carpeta cada vez"},
    {name: "storage",   what: "otra pestaña no deja sin almacenamiento"},
    {name: "firefox",   what: "Firefox lee la música sin contestar al permiso"},
    {name: "fitmobile", what: "nada se sale del ancho del móvil"},
    {name: "queuereach", what: "en una pantalla baja la cola sigue al alcance"},
    {name: "preview",   what: "la tira de escucha se lee y su reloj avanza"},
    {name: "resume",    what: "al volver, la canción trae su duración y suena"},
    {name: "permhang",  what: "un permiso que no contesta, o miente, acaba en la barra de autorizar"},
    {name: "follow",    what: "el banner no scrollea y la cola sigue a la música"},
    {name: "viz",       what: "el banner dibuja la nota que suena, y sigue sonando"},
    {name: "multipal",  what: "paletas multicolor: tres tonos en el deck y en el visualizador, legibles"},
    {name: "counts",    what: "escuchas y corazones: se cuentan, se ordenan en Listas y aguantan una recarga"},
    {name: "longlisten", what: "un fichero largo o\u00eddo en varias sesiones es una sola escucha"},
    {name: "locked",    what: "con la pantalla bloqueada suena sin Web Audio, y al volver se recupera"},
    {name: "keepplace", what: "el sitio dentro de una pista larga sobrevive a que maten la app"},
    {name: "listplace", what: "\u00b110 s, cada lista vuelve a su sitio, y dos recargas no lo pierden"},
    {name: "choices",   what: "la barra dice lo elegido: idioma, paleta y tema"},
    {name: "preflang",  what: "un cambio de idioma se publica una vez, tambi\u00e9n desde Preferencias"},
    {name: "devmenu",   what: "el men\u00fa: desarrollo, mapa del sitio y ayuda, y un registro que sobrevive"},
    {name: "a11y",      what: "Escape cierra los diálogos, cada botón de fila lleva su fila, la ficha guarda el foco"},
    {name: "trace",     what: "lo que pasa fuera de la máquina no es un punto ciego"},
    {name: "e2e",       what: "recorrido completo + recarga"}
];


function port_open(port)
{
    return new Promise((resolve) => {
        /*  "localhost", not 127.0.0.1: vite preview binds ::1 only, so
            probing IPv4 reports the port free and we then fail to bind
            it ourselves. */
        const s = createConnection({host: "localhost", port});
        s.on("connect", () => { s.destroy(); resolve(true); });
        s.on("error", () => resolve(false));
        setTimeout(() => { s.destroy(); resolve(false); }, 1500);
    });
}

async function wait_for_port(port, ms)
{
    const until = Date.now() + ms;
    while(Date.now() < until) {
        if(await port_open(port)) {
            return true;
        }
        await new Promise((r) => setTimeout(r, 250));
    }
    return false;
}

function run(file)
{
    return new Promise((resolve) => {
        const p = spawn(process.execPath, [join(HERE, file)], {cwd: PROJECT});
        let out = "";
        p.stdout.on("data", (d) => { out += d; });
        p.stderr.on("data", (d) => { out += d; });
        p.on("close", (code) => resolve({code, out}));
    });
}


/*  ---- build, fixtures, server ---------------------------------- */

if(!existsSync(join(PROJECT, "dist", "index.html"))) {
    console.log("no hay dist/: construyendo…");
    execFileSync("npm", ["run", "build"], {cwd: PROJECT, stdio: "inherit"});
}

const fix = ensure_fixtures();
if(fix.built.length) {
    console.log(`fixtures generadas: ${fix.built.join(", ")}`);
}

let server = null;
if(!(await port_open(PORT))) {
    console.log(`levantando vite preview en :${PORT}…`);
    server = spawn("npx", ["vite", "preview", "--port", String(PORT)],
        {cwd: PROJECT, stdio: "ignore", detached: true});
    if(!(await wait_for_port(PORT, 20000))) {
        console.error(`>>> no arrancó el servidor en :${PORT}`);
        process.exit(2);
    }
} else {
    console.log(`usando el servidor que ya escucha en :${PORT}`);
}


/*  ---- run ------------------------------------------------------ */

const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const chosen = only.length ? TESTS.filter((t) => only.some((o) => t.name.includes(o))) : TESTS;

const results = [];
for(const t of chosen) {
    process.stdout.write(`  ${t.name.padEnd(10)} ${t.what.padEnd(40)} `);
    const started = process.hrtime.bigint();
    const r = await run(`${t.name}.mjs`);
    const secs = Number(process.hrtime.bigint() - started) / 1e9;
    const errs = (r.out.match(/=== ERRORS \((\d+)\)/) || [])[1];
    results.push({...t, ...r, secs, errs});
    console.log(`${r.code === 0 ? "ok " : ">>>"} ${secs.toFixed(0)}s` +
                (errs && errs !== "0" ? `  (${errs} errores de consola)` : ""));
}

if(server) {
    try { process.kill(-server.pid); } catch(e) { /* already gone */ }
}

const failed = results.filter((r) => r.code !== 0);
if(failed.length) {
    for(const f of failed) {
        console.log(`\n########## ${f.name} ##########\n${f.out}`);
    }
}
console.log(failed.length
    ? `\n>>> ${failed.length} de ${results.length} fallan: ${failed.map((f) => f.name).join(", ")}`
    : `\n${results.length} de ${results.length} pasan`);

process.exit(failed.length ? 1 : 0);
