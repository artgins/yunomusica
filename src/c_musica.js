/***********************************************************************
 *          c_musica.js
 *
 *      C_MUSICA — the app's root service (the yuno's default service).
 *      It hosts the declarative shell and owns everything that lives
 *      OUTSIDE the routed views:
 *
 *        - the layout frame: a flex column with the shell on top and a
 *          mini-player docked below it;
 *        - the mini-player itself, which is the transport you keep while
 *          you are away from the deck. On the deck route it hides: the
 *          deck already has full-size controls, and two sets of transport
 *          buttons on one screen is the kind of clutter this redesign was
 *          meant to remove;
 *        - the light/dark theme and the language;
 *        - the welcome / help / credits dialog, shown once and then only
 *          on request, and the two other doors the "more" menu opens:
 *          the site map and the developer sheet;
 *        - loading what was remembered — the authorised sources and the
 *          saved lists — before anything else paints.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {named} from "./a11y.js";
import {view_trace, store_trace, STORE_TRACE_LEVELS, set_store_tracer} from "./trace.js";
import {
    SDATA, SDATA_END, data_type_t,
    gclass_create, log_error,
    gobj_read_attr, gobj_write_attr,
    gobj_create_pure_child,
    gobj_subscribe_event,
    gobj_send_event,
    gobj_stop_children,
    gobj_start_tree,
    createElement2, refresh_language,
    html_markup,
} from "@yuneta/gobj-js";

import {
    yui_shell_set_translator,
    yui_shell_language_changed,
    yui_shell_navigate,
    yui_shell_set_toolbar_item_icon,
} from "@yuneta/gobj-ui/src/c_yui_shell.js";

/*  The site map draws the WHOLE navigation surface — toolbar, menu,
    every view's sub-routes — from the same app_config.json the shell is
    built from. It is documentation that cannot go out of date, so it is
    worth a menu entry even in an app with four destinations. */
import {yui_shell_show_route_map} from "@yuneta/gobj-ui/src/shell_route_map.js";

import {
    subscribe, store_state,
    current_track, is_playing, toggle, step, prev,
    seek_fraction, progress, cover_url, setup_media_session,
    setup_background_audio,
    cancel_ingest, fmt_time,
    restore_queue, store_deck, set_deck_ready,
    temp_track, temp_playing, temp_toggle, temp_position,
    back_to_deck, temp_next, queue_add, last_said, clear_said,
    temp_progress, seek_temp_fraction,
    retained_covers,
} from "./music_store.js";

import {
    load_sources,
    subscribe_sources, scanning_source, is_preparing,
    stop_scan, is_stopping,
} from "./sources_store.js";
import {load_playlists} from "./playlists_store.js";
import {load_stats} from "./stats_store.js";
import {create_visualizer} from "./visualizer.js";
import {diagnostics as viz_diagnostics} from "./analyser.js";
import {pref_get} from "./idb.js";
import {diag_watch} from "./diag.js";

import {switch_locale, current_locale, locale_list} from "./locales/locales.js";
import {yui_preferences_setup} from "@yuneta/gobj-ui/src/yui_preferences.js";
import {open_about, welcome_dismissed, about_bind_shell} from "./about_dialog.js";
import {open_developer} from "./dev_dialog.js";
import {start_update_watch} from "./update_check.js";
import {start_install_watch} from "./install_prompt.js";
import {offer_install_when_due} from "./install_dialog.js";

import {t} from "i18next";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_MUSICA";

const DECK_ROUTE = "/player";

const svg = (path, size) =>
    html_markup(
        `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`);

const P = {
    prev:    "M6 6h2v12H6zm12 0v12l-9-6z",
    next:    "M16 6h2v12h-2zM6 6l9 6-9 6z",
    play:    "M8 5v14l11-7z",
    pause:   "M6 5h4v14H6zm8 0h4v14h-4z",
    enqueue: "M14 10H3v2h11v-2zm0-4H3v2h11V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM3 16h7v-2H3v2z",
};


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_JSON,     "config",    0,  null,  "Shell config (app_config.json)"),
SDATA(data_type_t.DTP_BOOLEAN,  "use_hash",  0,  true,  "Pass-through to C_YUI_SHELL"),
SDATA_END()
];

let PRIVATE_DATA = {
    shell:    null,
    $root:    null,     // flex column: shell + player
    $player:  null,
    $scan:    null,     // the "reading your music" bar
    $said:    null,     // "it went to the deck", for two seconds
    said_timer: 0,
    scan_timer: 0,      // ticks the elapsed clock on that bar
    scan_t0:  0,        // when the wait started, from the user's side
    save_timer: 0,      // coalesces storing the deck
    saved_at: 0,        // when the deck was last written, for the position
    strips:   null,     // ResizeObserver keeping the bottom strips honest
    unsub:    null,
    unsub_src: null,
    tint_key: null,     // last cover a tint was computed from
    on_deck:  true,     // the deck route is showing
    viz:      null,     // the picture behind the mini-player's strip
};

let __gclass__ = null;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    let priv = gobj.priv;

    /*  The Preferences page (C_YUI_PREFERENCES at /preferences, gobj-ui's,
        the same in every app): how this app reads and changes its theme
        and its language. The theme is applied here and the toolbar says
        it (show_choices); the language goes through EV_SET_LOCALE, which
        also marks the toolbar. The page tells the shell of a new language
        AFTER set_language (gobj-ui's contract), so the action is told not
        to: `tell_shell` false. Up to 2.37.48 both told it, and every view
        drew itself twice. */
    yui_preferences_setup({
        current_theme:    current_theme,
        set_theme:        function(theme) {
            apply_theme(theme);
            show_choices(gobj);
        },
        languages:        locale_list().map((l) => ({value: l.code, text: l.name})),
        current_language: current_locale,
        set_language:     function(locale) {
            gobj_send_event(gobj, "EV_SET_LOCALE", {locale: locale, tell_shell: false}, gobj);
        },
    });

    /*  The stores, and the views' reactions to them, trace under this
        gclass's levels (see trace.js). */
    set_store_tracer(gobj);
    /*  The user's gestures, too: in this app a click calls a store or
        repaints a view straight from its DOM callback, with no event in
        between. One listener, in the capture phase of the document, puts
        every click, change and typing into the trace under the same
        level — named by the logical class of what was touched. */
    trace_gestures();

    /*  The frame the shell mounts into (mount_element), so we can dock a
        player below it in the same flex column. */
    let $root = createElement2(["div", {class: "MUS_ROOT"}, []]);
    document.body.appendChild($root);
    priv.$root = $root;

    let shell = gobj_create_pure_child(
        "shell",
        "C_YUI_SHELL",
        {
            config:        gobj_read_attr(gobj, "config"),
            use_hash:      gobj_read_attr(gobj, "use_hash"),
            mount_element: $root
        },
        gobj
    );
    priv.shell = shell;

    /*  Toolbar-published events we act on. */
    gobj_subscribe_event(shell, "EV_TOGGLE_THEME", {}, gobj);
    gobj_subscribe_event(shell, "EV_SET_PALETTE",  {}, gobj);
    gobj_subscribe_event(shell, "EV_SET_LOCALE",   {}, gobj);
    gobj_subscribe_event(shell, "EV_OPEN_ABOUT",   {}, gobj);
    gobj_subscribe_event(shell, "EV_OPEN_SITEMAP", {}, gobj);
    gobj_subscribe_event(shell, "EV_OPEN_DEVELOPER", {}, gobj);
    gobj_subscribe_event(shell, "EV_ROUTE_CHANGED",{}, gobj);

    yui_shell_set_translator(shell, t);
    about_bind_shell(shell);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    let priv = gobj.priv;

    apply_theme(current_theme());
    apply_palette(current_palette());
    gobj_start_tree(priv.shell);
    show_choices(gobj);

    /*  The shell and the nav emit their labels as i18n KEYS and are only
        translated by a refresh pass. At start up nobody has run one yet,
        so the toolbar and the nav would sit there reading "player",
        "library"… — indistinguishable from missing keys. */
    yui_shell_language_changed(priv.shell);

    /*  Build the player AFTER the shell mounted its $container into
        $root, so the player docks below it. */
    build_player(gobj);
    setup_media_session();
    setup_background_audio();

    /*  Tell the black box how to describe what the app is doing. It is
        asked, not told, so diag.js stays a leaf: everything records INTO
        it and it imports none of them back. The point of the answer is
        the report the user reads afterwards — "it stopped while Lady
        Fantasy was playing" is a fact about their trip; "playing: true"
        is a fact about a variable. */
    diag_watch(function() {
        let tr = current_track();
        let name = "";
        if(tr) {
            name = (tr.artist ? tr.artist + " — " : "") + (tr.title || "");
        }
        let art = retained_covers();
        let a = viz_diagnostics();
        /*  How LONG the track is, and how far into it we are.
         *
         *  Not a curiosity in this library. A four-hour DJ set is one
         *  media resource that never changes, so nothing the browser
         *  buffered for it is ever dropped — where an album of
         *  four-minute tracks frees everything at each change of src.
         *  If the deaths cluster deep inside long files and never
         *  happen in the first minutes of an album, these two numbers
         *  are what shows it, from the phone rather than from a desk. */
        let pr = progress();
        return {
            playing: is_playing(),
            track: name,
            dur: Math.round(pr.duration || 0),
            pos: Math.round(pr.current || 0),
            covers: art.count,
            cover_mb: art.mb,
            /*  "tapped@running" or "untapped@-": whether playback is
                going through the Web Audio graph, and what state that
                graph is in. */
            graph: (a.tapped ? "tapped" : "untapped") + "@" + (a.state || "-")
        };
    });

    /*  Straight from the store's callbacks, which is cheap and is fine
        because it is traced (view_trace, trace.js). */
    priv.unsub = subscribe(function(channel) {
        view_trace(GCLASS_NAME, "music", channel, channel === "time");
        if(channel === "playing" || channel === "queue") {
            paint_player(gobj);
        } else if(channel === "time") {
            paint_time(gobj);
            keep_place(gobj);
        } else if(channel === "loading") {
            paint_scan(gobj);
        } else if(channel === "temp") {
            paint_player(gobj);
        } else if(channel === "said") {
            paint_said(gobj);
        }
        if(channel === "queue" || channel === "playing") {
            save_queue_soon(gobj);
        }
    });
    /*  A scan starts before the first file is read (walking a big tree
        takes a while on its own), so the bar has to follow the SOURCE
        state, not only the read counter. */
    priv.unsub_src = subscribe_sources(function() {
        view_trace(GCLASS_NAME, "sources", "changed");
        paint_scan(gobj);
    });

    paint_player(gobj);
    paint_scan(gobj);

    boot(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;
    if(priv.unsub) {
        priv.unsub();
        priv.unsub = null;
    }
    if(priv.unsub_src) {
        priv.unsub_src();
        priv.unsub_src = null;
    }
    if(priv.scan_timer) {
        clearInterval(priv.scan_timer);
        priv.scan_timer = 0;
    }
    if(priv.strips) {
        priv.strips.disconnect();
        priv.strips = null;
    }
    gobj_stop_children(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    let priv = gobj.priv;
    if(priv.$root && priv.$root.parentNode) {
        priv.$root.parentNode.removeChild(priv.$root);
    }
    priv.$root = null;
}




                    /***************************
                     *      Boot
                     ***************************/




/***************************************************************
 *  Bring back what was remembered, then decide whether the
 *  welcome dialog is due. Both are async and neither blocks the
 *  first paint: the views repaint on the store channels as the
 *  sources come in.
 ***************************************************************/
async function boot(gobj)
{
    let priv = gobj.priv;

    start_update_watch();
    start_install_watch();

    try {
        await load_playlists();
        await load_stats();
        await load_sources();

        /*  The deck as it was left: which list, which track, how far in. */
        let snap = await pref_get("queue", null);
        if(snap) {
            restore_queue(snap);
        }
    } finally {
        set_deck_ready();
    }

    /*  The welcome first, the install question after it — never both at
        once, and never the install question in front of an app the user
        has not seen yet. */
    let dismissed = await welcome_dismissed();
    if(!dismissed) {
        open_about(priv.shell, true, () => offer_install_when_due(priv.shell));
    } else {
        offer_install_when_due(priv.shell);
    }
}




/***************************************************************
 *  Store the deck, coalesced. Playback emits on every play and
 *  pause, and the position matters too, so this is written on a
 *  timer rather than on every event — and once more on the way
 *  out, which is the moment that actually has to be right.
 ***************************************************************/
/*  How often the position is written while the music is moving. */
const KEEP_PLACE_EVERY = 15000;


/*  "click MUS_QMETA «Aqualung»": the nearest logical (MUS_*) class of
    the element, and a little of its text. */
function trace_gestures()
{
    const what = function(el) {
        let n = el;
        while(n && n.nodeType === 1) {
            let cls = String(n.className && n.className.baseVal !== undefined
                ? n.className.baseVal : n.className || "");
            let mus = cls.split(/\s+/).find((c) => c.indexOf("MUS_") === 0);
            if(mus) {
                let txt = (n.getAttribute("aria-label") || n.textContent || "").trim().slice(0, 40);
                return txt ? `${mus} «${txt}»` : mus;
            }
            n = n.parentNode;
        }
        return el && el.tagName ? el.tagName.toLowerCase() : "?";
    };
    for(const type of ["click", "change", "input"]) {
        document.addEventListener(type, function(ev) {
            store_trace("dom", `${type} ${what(ev.target)}`);
        }, true);
    }
}

function save_queue_soon(gobj)
{
    let priv = gobj.priv;
    if(priv.save_timer) {
        return;
    }
    priv.save_timer = setTimeout(function() {
        store_trace(GCLASS_NAME, "save timer");
        priv.save_timer = 0;
        priv.saved_at = Date.now();
        store_deck();
    }, 1500);
}

/***************************************************************
 *  Keep the place inside a track that is still playing.
 *
 *  The deck used to be stored on CHANGES only — a track starts,
 *  the queue is edited, playback pauses. Across an album that is
 *  a fresh snapshot every few minutes and the loss is small
 *  enough never to be noticed.
 *
 *  Inside ONE long track nothing changes for as long as it
 *  lasts, and this library has four-hour DJ sessions in a single
 *  file. Press play, `time: 0` is written, and two hours later
 *  the phone's system reclaims the app — which it does, and
 *  which the app cannot prevent. It came back at 0:00, having
 *  thrown away two hours of listening: worse than the silence
 *  that started it, because the silence you can fix with a tap.
 *
 *  So the position goes down every fifteen seconds, and a kill
 *  now costs a quarter of a minute at most.
 *
 *  Driven off the "time" channel rather than a timer of its own,
 *  which is the whole reason there is nothing to start or stop:
 *  that channel fires while — and only while — something is
 *  actually playing. A paused deck stops asking by itself.
 ***************************************************************/
function keep_place(gobj)
{
    let priv = gobj.priv;
    if(Date.now() - (priv.saved_at || 0) < KEEP_PLACE_EVERY) {
        return;
    }
    /*  Claimed BEFORE the write, not after: `time` arrives four times a
        second, and the write is a debounced 1.5 s away. Without this
        every one of those six ticks would queue its own. */
    priv.saved_at = Date.now();
    save_queue_soon(gobj);
}


                    /***************************
                     *      Theme
                     ***************************/




const PALETTES = {auto: 1, gold: 1, ice: 1, rose: 1, leaf: 1, aurora: 1, dusk: 1};

/*  "auto" means the accent follows the cover art, which is what the app
    did before there were palettes — so it stays the default. */
function current_palette()
{
    let p = "";
    try {
        p = localStorage.getItem("yunomusica:palette") || "";
    } catch(e) {
        p = "";
    }
    return PALETTES[p] ? p : "auto";
}

function apply_palette(name)
{
    let v = PALETTES[name] ? name : "auto";
    document.documentElement.setAttribute("data-palette", v);
    try {
        localStorage.setItem("yunomusica:palette", v);
    } catch(e) {
        /*  Private mode: the choice still holds for this page load. */
    }
    /*  A fixed palette is a CSS variable; the inline one the tint may
        have written would win over it, so clear it. */
    if(v !== "auto") {
        document.documentElement.style.removeProperty("--mus-accent");
        document.documentElement.style.removeProperty("--mus-accent-soft");
    }
    return v;
}

function current_theme()
{
    return document.documentElement.getAttribute("data-theme") === "dark"
        ? "dark" : "light";
}

function apply_theme(theme)
{
    let v = (theme === "dark") ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", v);
    try {
        localStorage.setItem("myst:theme", v);
    } catch(e) {
        /*  Private mode: the theme still applies for this page load. */
    }
    return v;
}

/*  The toolbar says what is chosen: a check on the current language and
    palette, and the theme button shows the theme it switches TO (the sun
    while dark, the moon while light), and says so in its tooltip and its
    name. The dropdowns are rebuilt from the shell's config on
    every open, so marking `selected` there is enough. */
function mark_choice(shell, toolbar_id, key, value)
{
    let config = gobj_read_attr(shell, "config");
    let items = (config && config.toolbar && config.toolbar.items) || [];
    for(let it of items) {
        if(it.id !== toolbar_id || !it.action || !Array.isArray(it.action.items)) {
            continue;
        }
        for(let sub of it.action.items) {
            let kw = (sub.action && sub.action.kw) || {};
            sub.selected = kw[key] === value;
        }
    }
}

function show_choices(gobj)
{
    let shell = gobj.priv.shell;
    mark_choice(shell, "language", "locale", current_locale());
    mark_choice(shell, "palette", "palette", current_palette());
    let dark = current_theme() === "dark";
    yui_shell_set_toolbar_item_icon(shell, "theme", dark ? "yi-moon" : "yi-sun");

    /*  The keys go in the data-i18n-* attributes too, so a language
        switch re-translates them rather than putting back "theme". */
    let $c = gobj_read_attr(shell, "$container");
    let $btn = $c && $c.querySelector('[data-toolbar-item-id="theme"]');
    if($btn) {
        let key = dark ? "to light theme" : "to dark theme";
        $btn.setAttribute("title", t(key));
        $btn.setAttribute("data-i18n-title", key);
        $btn.setAttribute("aria-label", t(key));
        $btn.setAttribute("data-i18n-aria-label", key);
    }
}




                    /***************************
                     *      The mini-player
                     ***************************/




function build_player(gobj)
{
    let priv = gobj.priv;

    let $player = createElement2(
        ["div", {class: "MUS_PLAYER"}, [
            ["div", {class: "MUS_SEEK"}, [["i", {class: "MUS_SEEK_FILL"}]],
                {click: (ev) => seek_at(ev, ev.currentTarget)}],
            ["div", {class: "MUS_PBAR"}, [
                ["button", {
                        class: "MUS_PART",
                        type: "button",
                        ...named("player")
                    }, "♪",
                    {click: () => go_to_deck(gobj)}],
                ["button", {
                        class: "MUS_PMETA",
                        type: "button",
                        ...named("player")
                    }, [
                    ["span", {class: "MUS_PTITLE"}, "—"],
                    ["span", {class: "MUS_PARTIST"}, ""]
                ], {click: () => go_to_deck(gobj)}],
                ["div", {class: "MUS_PCTL"}, [
                    ["button", {class: "MUS_PPREV", type: "button", ...named("previous")},
                        svg(P.prev, 20), {click: () => prev()}],
                    ["button", {class: "MUS_PPLAY is-primary", type: "button", ...named("play")},
                        svg(P.play, 19), {click: () => toggle()}],
                    ["button", {class: "MUS_PNEXT", type: "button", ...named("next")},
                        svg(P.next, 20), {click: () => step(1)}]
                ]]
            ]]
        ]]
    );
    /*  The same picture as the deck's, behind the whole strip.
     *
     *  Behind it rather than beside it because there is nowhere to put
     *  a box: the strip is 68 pixels tall and on a phone its width is
     *  already spoken for by the cover, the name and three buttons. A
     *  layer costs none of that, works at any width, and keeps the one
     *  thing the strip is for — the tap that takes you to the deck.
     *
     *  It goes in FIRST, so everything built above sits over it, and
     *  outside .MUS_PBAR, which paint_temp rebuilds. */
    priv.viz = create_visualizer({tap: false, cls: "MUS_VIZ_MINI"});
    $player.insertBefore(priv.viz.$el, $player.firstChild);

    priv.$player = $player;
    priv.$root.appendChild($player);

    /*  Reading a big folder takes real time. It used to say so in one
        small grey line, on the Sources screen only — so anyone who
        started a scan and walked to another screen was left with no
        sign that anything was happening at all. This bar is docked
        above the player and shows on EVERY screen while a scan runs. */
    let $scan = createElement2(
        ["div", {class: "MUS_SCANBAR", role: "status", "aria-live": "polite"}, [
            ["div", {class: "MUS_SCAN_BODY"}, [
                ["div", {class: "MUS_SCAN_LINE"}, [
                    ["span", {class: "MUS_SPINNER", "aria-hidden": "true"}],
                    ["span", {class: "MUS_SCAN_LABEL", i18n: "reading tags"},
                        t("reading tags")],
                    ["span", {class: "MUS_SCAN_WHAT"}, ""],
                    ["span", {class: "MUS_SCAN_CLOCK"}, "0:00"],
                    ["span", {class: "MUS_SCAN_COUNT"}, ""],
                    /*  A read the user cannot end is a trap. Stopping
                        keeps whatever was read; it does not undo it. */
                    ["button", {
                            class: "MUS_SCAN_STOP",
                            type: "button",
                            i18n: "stop",
                            ...named("stop")
                        }, t("stop"), {click: () => stop_scan()}]
                ]],
                ["div", {class: "MUS_BAR"}, [["i", {class: "MUS_BAR_FILL"}]]],
                ["div", {class: "MUS_SCAN_FILE"}, ""]
            ]]
        ]]
    );
    priv.$scan = $scan;
    priv.$root.appendChild($scan);

    /*  What the deck was just told, said once and then gone.
     *
     *  It floats over the strips rather than docking beside them: it
     *  lasts two seconds and must not push the player up and drop it
     *  back down again every time somebody presses +. */
    priv.$said = createElement2(
        ["div", {class: "MUS_SAID", role: "status", "aria-live": "polite"}, []]);
    priv.$root.appendChild(priv.$said);

    /*  MEASURE the bottom strips instead of hard-coding how tall they
        are. The shell gives up exactly this much room, so a guess that
        is too small clips the strip — which is what happened to the
        "this can take a while" line, and once before to the player,
        which ate 5px of the bottom nav. The height also depends on the
        language: the same sentence wraps to two lines in German and one
        in Chinese. */
    if(typeof ResizeObserver !== "undefined") {
        priv.strips = new ResizeObserver(function() {
            priv.$root.style.setProperty("--mus-player-h",
                priv.$player.offsetHeight + "px");
            priv.$root.style.setProperty("--mus-scan-h",
                $scan.offsetHeight + "px");
            /*  The bottom nav belongs to the shell and only exists on a
                narrow screen, so it cannot be assumed and cannot be
                hard-coded. Anything floating over the strips has to
                clear it too — the "to the deck" note landed squarely on
                it the first time. */
            let $nav = priv.$root.querySelector(".yui-zone-bottom");
            priv.$root.style.setProperty("--mus-nav-h",
                (($nav && $nav.offsetHeight) || 0) + "px");
        });
        priv.strips.observe($scan);
        priv.strips.observe(priv.$player);
        let $nav = priv.$root.querySelector(".yui-zone-bottom");
        if($nav) {
            priv.strips.observe($nav);
        }
    }

    /*  The position moves without any event worth storing on, and the
        tab can go away at any moment. */
    window.addEventListener("pagehide", function() {
        store_trace(GCLASS_NAME, "pagehide");
        store_deck();
    });
    document.addEventListener("visibilitychange", function() {
        store_trace(GCLASS_NAME, `visibility ${document.visibilityState}`);
        if(document.visibilityState === "hidden") {
            store_deck();
        }
    });

    /*  Keyboard transport, ignored while typing. */
    document.addEventListener("keydown", (e) => {
        let tag = e.target && e.target.tagName;
        if(tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
            return;
        }
        if(e.code === "Space") {
            store_trace(GCLASS_NAME, "key Space");
            e.preventDefault();
            toggle();
        } else if(e.code === "ArrowRight") {
            store_trace(GCLASS_NAME, "key ArrowRight");
            step(1);
        } else if(e.code === "ArrowLeft") {
            store_trace(GCLASS_NAME, "key ArrowLeft");
            prev();
        }
    });
}

function go_to_deck(gobj)
{
    let priv = gobj.priv;
    if(priv.shell) {
        yui_shell_navigate(priv.shell, DECK_ROUTE);
    }
}

function seek_at(ev, node)
{
    let r = node.getBoundingClientRect();
    let x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
    let f = getComputedStyle(node).direction === "rtl"
        ? 1 - (x / r.width)
        : (x / r.width);
    f = r.width ? f : 0;
    /*  Seek what is sounding. During a preview that is the preview, not
        the queue track paused behind it. */
    if(temp_track()) {
        seek_temp_fraction(f);
    } else {
        seek_fraction(f);
    }
}


function paint_player(gobj)
{
    let priv = gobj.priv;
    /*  EV_ROUTE_CHANGED lands during gobj_start_tree, which is BEFORE
        build_player: the first route is resolved while the shell is
        still starting. Nothing to paint yet. */
    if(!priv.$player) {
        return;
    }
    /*  The temporary list takes this strip over.
     *
     *  The strip is the one piece of screen the two lists share, and
     *  while the temporary one is sounding it is the ONLY sign that
     *  what you hear is not the deck — so it shows on every route, the
     *  deck included, and it carries the way back. */
    let temp = temp_track();
    if(temp) {
        paint_temp(gobj, temp);
        run_viz(gobj, true);
        return;
    }
    priv.$player.classList.remove("is-preview");

    let track = current_track();

    /*  Show the strip only when there is something to play AND we are
        not already looking at the deck. */
    let show = !!track && !priv.on_deck;
    priv.$root.classList.toggle("has-player", show);
    priv.$player.classList.toggle("is-on", show);
    run_viz(gobj, show);

    if(!track) {
        priv.tint_key = null;
        clear_accent();
        return;
    }

    let url = cover_url(track.key);
    set_text(priv.$player, ".MUS_PTITLE", track.title);
    set_text(priv.$player, ".MUS_PARTIST", track.artist);
    paint_art(priv.$player.querySelector(".MUS_PART"), url);

    /*  Coming back from a preview: the controls were replaced, so put
        the transport back before painting it. */
    if(!priv.$player.querySelector(".MUS_PPLAY")) {
        rebuild_transport(gobj);
    }

    let playing = is_playing();
    let $play = priv.$player.querySelector(".MUS_PPLAY");
    if($play) {
        $play.innerHTML = svg(playing ? P.pause : P.play, 19);
        let key = playing ? "pause" : "play";
        $play.setAttribute("aria-label", t(key));
        $play.setAttribute("data-i18n-aria-label", key);
        $play.setAttribute("title", t(key));
        $play.setAttribute("data-i18n-title", key);
    }

    tint_from(gobj, track.key, url);
    paint_time(gobj);
}

/***************************************************************
 *  "It went to the deck." Said from wherever + was pressed.
 *
 *  Adding to the queue was the only action in the app with no
 *  visible result at all: the deck is another screen, and it
 *  refuses repeats, so + on a record already on it changed
 *  nothing and said nothing. From the outside that is a dead
 *  button, and the second press — and the third — were people
 *  checking whether it worked.
 *
 *  No number is welded into a sentence. A label and a figure,
 *  the same shape the rest of the app uses for counts, because
 *  a count inside a sentence is a plural rule per language and
 *  this app speaks ten.
 ***************************************************************/
function paint_said(gobj)
{
    let priv = gobj.priv;
    if(!priv.$said) {
        return;
    }
    if(priv.said_timer) {
        clearTimeout(priv.said_timer);
        priv.said_timer = 0;
    }
    let said = last_said();
    priv.$said.innerHTML = "";
    if(!said) {
        priv.$said.classList.remove("is-on");
        return;
    }

    let parts = [];
    if(said.added) {
        parts.push(["span", {class: "MUS_SAID_BIT"}, [
            ["span", {i18n: "to the deck"}, t("to the deck")],
            ["b", {class: "MUS_SAID_N"}, String(said.added)]
        ]]);
    }
    /*  The ones that were already there are the whole point when
        nothing was added: without this the answer to "why did my press
        do nothing" is nowhere on the screen. */
    if(said.already) {
        parts.push(["span", {class: "MUS_SAID_BIT MUS_DIM"}, [
            ["span", {i18n: "already on the deck"}, t("already on the deck")],
            ["b", {class: "MUS_SAID_N"}, String(said.already)]
        ]]);
    }
    if(!parts.length) {
        priv.$said.classList.remove("is-on");
        return;
    }

    priv.$said.appendChild(createElement2(["div", {class: "MUS_SAID_CARD"}, parts]));
    refresh_language(priv.$said, t);
    priv.$said.classList.add("is-on");
    priv.said_timer = setTimeout(function() {
        store_trace(GCLASS_NAME, "said timer");
        priv.said_timer = 0;
        clear_said();
    }, 2400);
}


/***************************************************************
 *  The scan bar. Shown while a source is being read, from
 *  whichever screen the user happens to be on.
 ***************************************************************/
function paint_scan(gobj)
{
    let priv = gobj.priv;
    if(!priv.$scan) {
        return;
    }
    let src = scanning_source();
    let preparing = is_preparing();
    let on = preparing || !!src || store_state.loading;

    priv.$root.classList.toggle("is-scanning", on);
    priv.$scan.classList.toggle("is-on", on);
    priv.$scan.classList.toggle("is-preparing", preparing);

    /*  The clock has to tick on its own. Repaints are driven by files
        being read, so a slow file — or a folder still being handed over,
        which reads nothing at all — would freeze the one number that
        tells the user the app is still alive.

        And it is started HERE, when the bar appears, not when the tag
        reading starts: the user is waiting from the moment the folder is
        picked, through the browser handing it over and the tree being
        walked. Timing only the last phase left it sitting at 0:00 for
        the whole of the first one. */
    if(on && !priv.scan_timer) {
        priv.scan_t0 = Date.now();
        priv.scan_timer = setInterval(function() {
            store_trace(GCLASS_NAME, "scan clock", undefined, true);
            paint_scan_clock(gobj);
        }, 500);
    } else if(!on && priv.scan_timer) {
        clearInterval(priv.scan_timer);
        priv.scan_timer = 0;
        priv.scan_t0 = 0;
    }
    if(!on) {
        return;
    }
    paint_scan_clock(gobj);

    /*  Two phases, and they fail differently, so they say different
        things: the browser handing the folder over (opaque, no numbers,
        nothing to stop), then our own read (counted, stoppable). */
    let label_key = preparing ? "preparing folder" : "reading tags";
    let $label = priv.$scan.querySelector(".MUS_SCAN_LABEL");
    if($label) {
        $label.textContent = t(label_key);
        $label.setAttribute("data-i18n", label_key);
    }

    set_text(priv.$scan, ".MUS_SCAN_WHAT", (!preparing && src) ? src.name : "");

    /*  The loop can only break between files, so acknowledge the press
        at once instead of leaving the button looking untouched. */
    let stopping = is_stopping();
    let $stop = priv.$scan.querySelector(".MUS_SCAN_STOP");
    if($stop) {
        let key = stopping ? "stopping" : "stop";
        $stop.textContent = t(key);
        $stop.setAttribute("data-i18n", key);
        $stop.setAttribute("data-i18n-aria-label", key);
        $stop.setAttribute("aria-label", t(key));
        $stop.disabled = stopping;
    }

    let total = preparing ? 0 : (store_state.total || 0);
    let done = store_state.loaded || 0;
    set_text(priv.$scan, ".MUS_SCAN_COUNT", total ? `${done} / ${total}` : "");

    let $fill = priv.$scan.querySelector(".MUS_BAR_FILL");
    if($fill) {
        /*  No total yet: the folder is still being handed over, or the
            tree is still being walked. Sweep rather than claim 0%. */
        $fill.style.width = total ? ((done / total) * 100) + "%" : "";
        $fill.classList.toggle("is-indeterminate", !total);
    }

    /*  While there are no numbers to show, warn that the wait is normal
        and can be long — that gap is where the app looked hung. */
    priv.$scan.classList.toggle("is-waiting", !total);
    let $sub = priv.$scan.querySelector(".MUS_SCAN_FILE");
    if($sub) {
        if(total) {
            $sub.textContent = store_state.load_name || "";
            $sub.removeAttribute("data-i18n");
        } else {
            $sub.textContent = t("this can take a while");
            $sub.setAttribute("data-i18n", "this can take a while");
        }
    }
}

function paint_scan_clock(gobj)
{
    let priv = gobj.priv;
    if(!priv.$scan || !priv.scan_t0) {
        return;
    }
    set_text(priv.$scan, ".MUS_SCAN_CLOCK",
        fmt_time((Date.now() - priv.scan_t0) / 1000));
}

/***************************************************************
 *  The strip in preview mode: what is being auditioned, and the
 *  two things you can do about it.
 ***************************************************************/
/*  The strip's layer runs only when the strip is up AND something is
    sounding. Off-screen it is an animation frame a second spent on a
    canvas nobody can see, which on a phone is a battery bill. */
function run_viz(gobj, visible)
{
    let priv = gobj.priv;
    if(!priv.viz) {
        return;
    }
    if(visible && (is_playing() || temp_track())) {
        priv.viz.start();
    } else {
        priv.viz.stop();
    }
}

/*  The strip while the TEMPORARY list is sounding.
 *
 *  It has to answer three questions at a glance, because this strip is
 *  the only place they can be answered: what is sounding, that it is
 *  not the deck, and how to get the deck back.
 *
 *  The transport is icons, the way back is words. A list you cannot
 *  pause or step through is not a list, so pause and next are here; but
 *  the ONE thing a user needs to be told in a language they read is
 *  that the deck is still there and this button returns to it. */
function paint_temp(gobj, track)
{
    let priv = gobj.priv;

    priv.$root.classList.add("has-player");
    priv.$player.classList.add("is-on", "is-preview");

    let at = temp_position();
    let where = (at.length > 1) ? `${at.index + 1} / ${at.length}` : "";

    set_text(priv.$player, ".MUS_PTITLE", track.title);
    set_text(priv.$player, ".MUS_PARTIST",
        [t("temporary list"), where, track.artist].filter(Boolean).join(" · "));
    paint_art(priv.$player.querySelector(".MUS_PART"), cover_url(track.key));

    let $ctl = priv.$player.querySelector(".MUS_PCTL");
    if(!$ctl) {
        return;
    }
    const sounding = temp_playing();
    $ctl.innerHTML = "";

    const ibtn = (key, path, on_click, extra) => createElement2(
        ["button", {
            class: "MUS_IBTN MUS_TEMPBTN" + (extra || ""),
            type: "button",
            "aria-label": t(key),
            "data-i18n-aria-label": key,
            title: t(key),
            "data-i18n-title": key
        }, svg(path, 18), {click: on_click}]);

    $ctl.appendChild(ibtn(sounding ? "pause" : "play",
        sounding ? P.pause : P.play, () => temp_toggle()));
    if(at.length > 1) {
        $ctl.appendChild(ibtn("next", P.next, () => temp_next()));
    }
    /*  Keeping what you are hearing is the whole reason the temporary
        list exists: hear it first, decide after. */
    $ctl.appendChild(ibtn("add to queue", P.enqueue, () => queue_add([track], "append")));

    /*  The way back, in words. The deck did not go anywhere. */
    $ctl.appendChild(createElement2(
        ["button", {class: "MUS_QBTN MUS_BACKDECK button is-ghost", type: "button",
                    i18n: "back to the deck"},
            t("back to the deck"), {click: () => back_to_deck()}]));

    refresh_language(priv.$player, t);
    paint_time(gobj);
}

function paint_art($node, url)
{
    if(!$node) {
        return;
    }
    $node.innerHTML = "";
    if(url) {
        let img = document.createElement("img");
        img.src = url;
        img.alt = "";
        $node.appendChild(img);
        $node.classList.add("has-art");
    } else {
        $node.textContent = "♪";
        $node.classList.remove("has-art");
    }
}

function rebuild_transport(gobj)
{
    let priv = gobj.priv;
    let $ctl = priv.$player.querySelector(".MUS_PCTL");
    if(!$ctl) {
        return;
    }
    $ctl.innerHTML = "";
    const btn = (cls, path, key, on_click) => createElement2(
        ["button", {class: cls, type: "button",
                    "aria-label": t(key), "data-i18n-aria-label": key},
            svg(path, 20), {click: on_click}]);
    $ctl.appendChild(btn("MUS_PPREV", P.prev, "previous", () => prev()));
    $ctl.appendChild(btn("MUS_PPLAY is-primary", P.play, "play", () => toggle()));
    $ctl.appendChild(btn("MUS_PNEXT", P.next, "next", () => step(1)));
}

function paint_time(gobj)
{
    let priv = gobj.priv;
    if(!priv.$player) {
        return;
    }
    let $fill = priv.$player.querySelector(".MUS_SEEK_FILL");
    if($fill) {
        let p = temp_track() ? temp_progress() : progress();
        $fill.style.width = (p.fraction * 100) + "%";
    }
}

function set_text($root, sel, text)
{
    let $n = $root.querySelector(sel);
    if($n) {
        $n.textContent = text;
    }
}


/***************************************************************
 *  Accent tint from the dominant colour of the cover.
 *  Sets --mus-accent / --mus-accent-soft on <html>; the player,
 *  the rows and the primary buttons read them.
 ***************************************************************/
function tint_from(gobj, key, url)
{
    let priv = gobj.priv;
    /*  A chosen palette is a choice; the cover does not get to overrule
        it. Only "from the cover" lets the artwork drive the accent. */
    if(current_palette() !== "auto") {
        return;
    }
    if(priv.tint_key === key) {
        return;                 // same album: nothing to recompute
    }
    priv.tint_key = key;

    if(!url) {
        clear_accent();
        return;
    }
    let img = new Image();
    img.onload = function() {
        store_trace(GCLASS_NAME, "accent picture loaded");
        try {
            let cv = document.createElement("canvas");
            cv.width = cv.height = 12;
            let ctx = cv.getContext("2d", {willReadFrequently:true});
            ctx.drawImage(img, 0, 0, 12, 12);
            let d = ctx.getImageData(0,0,12,12).data;
            let best = null, bestScore = -1;
            for(let i = 0; i < d.length; i += 4) {
                let r = d[i], g = d[i+1], b = d[i+2];
                let mx = Math.max(r,g,b), mn = Math.min(r,g,b);
                let sat = mx === 0 ? 0 : (mx - mn) / mx;
                let lum = (mx + mn) / 510;
                let score = sat * (1 - Math.abs(lum - 0.55));
                if(score > bestScore) { bestScore = score; best = [r,g,b]; }
            }
            if(best) {
                set_accent(lift(best));
            }
        } catch(e) {
            clear_accent();
        }
    };
    img.onerror = function() { clear_accent(); };
    img.src = url;
}

function lift([r,g,b])
{
    let mx = Math.max(r,g,b) || 1;
    let k = 235 / mx;
    let f = (v) => Math.round(Math.min(235, 60 + (v * k) * 0.78));
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
}

function set_accent(c)
{
    /*  Only the accent: --mus-accent-soft is derived from it in CSS, so
        there is one thing to set and no way for the two to disagree. */
    document.documentElement.style.setProperty("--mus-accent", c);
}

/*  Back to whatever the stylesheet says for the current palette. */
function clear_accent()
{
    document.documentElement.style.removeProperty("--mus-accent");
    document.documentElement.style.removeProperty("--mus-accent-soft");
}




                    /***************************
                     *      Actions
                     ***************************/




function ac_toggle_theme(gobj, event, kw, src)
{
    apply_theme(current_theme() === "dark" ? "light" : "dark");
    show_choices(gobj);
    return 0;
}

/*  The palette menu items carry their code in the action kw. */
function ac_set_palette(gobj, event, kw, src)
{
    apply_palette((kw && kw.palette) || "auto");
    show_choices(gobj);
    /*  Leaving "from the cover" means the tint has to stop overriding
        the choice; entering it means the current cover should take
        over again straight away. */
    gobj.priv.tint_key = null;
    paint_player(gobj);
    return 0;
}

/*  From the toolbar or the Preferences page. kw: {locale, tell_shell}  */
function ac_set_locale(gobj, event, kw, src)
{
    let code = (kw && kw.locale) || "";
    if(!code || code === current_locale()) {
        return 0;
    }
    switch_locale(code);
    show_choices(gobj);

    /*  The shell re-translates every node that carries its key and then
        publishes EV_LANGUAGE_CHANGED, which the views listen to so they
        can rebuild what they composed with t(). Not when `tell_shell` is
        false: the Preferences page tells the shell itself after its
        set_language (gobj-ui's contract), and the shell's translator
        walks document.body, the player included. */
    if(kw && kw.tell_shell === false) {
        return 0;
    }
    yui_shell_language_changed(gobj.priv.shell);
    refresh_language(gobj.priv.$player, t);
    return 0;
}

function ac_open_about(gobj, event, kw, src)
{
    open_about(gobj.priv.shell, false);
    return 0;
}

/*  Both of these TOGGLE: the menu entry that opened the sheet closes it
    again, which is the behaviour gobj-ui's own site map already has and
    the only one that makes sense from a menu you reach the same way. */
function ac_open_sitemap(gobj, event, kw, src)
{
    yui_shell_show_route_map(gobj.priv.shell, {t: t});
    return 0;
}

function ac_open_developer(gobj, event, kw, src)
{
    open_developer(gobj.priv.shell);
    return 0;
}

function ac_route_changed(gobj, event, kw, src)
{
    let route = (kw && (kw.base || kw.route)) || "";
    gobj.priv.on_deck = (route === DECK_ROUTE);
    paint_player(gobj);
    return 0;
}




/***************************************************************
 *              FSM
 ***************************************************************/
const gmt = {
    mt_create:  mt_create,
    mt_start:   mt_start,
    mt_stop:    mt_stop,
    mt_destroy: mt_destroy
};

function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    const states = [
        ["ST_IDLE", [
            ["EV_TOGGLE_THEME",  ac_toggle_theme,  null],
            ["EV_SET_PALETTE",   ac_set_palette,   null],
            ["EV_SET_LOCALE",    ac_set_locale,    null],
            ["EV_OPEN_ABOUT",    ac_open_about,    null],
            ["EV_OPEN_SITEMAP",  ac_open_sitemap,  null],
            ["EV_OPEN_DEVELOPER", ac_open_developer, null],
            ["EV_ROUTE_CHANGED", ac_route_changed, null]
        ]]
    ];

    const event_types = [
        ["EV_TOGGLE_THEME",  0],
        ["EV_SET_PALETTE",   0],
        ["EV_SET_LOCALE",    0],
        ["EV_OPEN_ABOUT",    0],
        ["EV_OPEN_SITEMAP",  0],
        ["EV_OPEN_DEVELOPER", 0],
        ["EV_ROUTE_CHANGED", 0]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,
        attrs_table,
        PRIVATE_DATA,
        0,
        0,
        STORE_TRACE_LEVELS,
        0
    );
    if(!__gclass__) {
        return -1;
    }
    return 0;
}

function register_c_musica()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_musica};
