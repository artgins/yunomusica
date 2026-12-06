/***********************************************************************
 *          en.js
 *
 *          English translations — the CANONICAL key set.
 *
 *          Convention (all locale files share these rules):
 *            1. Keys are lower-case ASCII English.
 *            2. Values are sentence-case in their target language — a
 *               missing translation falls through to the lower-case key,
 *               making the gap visible to the user at a glance.
 *            3. Every locale file must carry the same key set as this one.
 *            4. No key interpolates a count. Numbers are rendered as their
 *               own node next to a plain noun ("12" + "tracks"), which
 *               keeps every language out of the plural-rule business —
 *               Arabic alone has six forms.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
const en = {
    name: "English",
    dir: "ltr",

    translation: {
        /* ---- navigation and toolbar ---- */
        "player":               "Player",
        "preferences": "Preferences",
        "appearance": "Appearance",
        "light theme": "Light theme",
        "dark theme": "Dark theme",
        "stacked strips": "Stacked strips",
        "back to parent": "Back to parent",
        "breadcrumb": "Breadcrumb",
        "library":              "Library",
        "sources":              "Sources",
        "lists":                "Lists",
        "add folder":           "Add folder",
        "add files":            "Add files",
        "theme":                "Theme",
        "to dark theme":        "Switch to dark theme",
        "to light theme":       "Switch to light theme",
        "colours":              "Colour",
        "palette auto":         "From the cover",
        "palette gold":         "Gold",
        "palette ice":          "Ice",
        "palette rose":         "Rose",
        "palette leaf":         "Leaf",
        "palette aurora":       "Aurora",
        "palette dusk":         "Dusk",
        "language":             "Language",
        "help":                 "Help and credits",
        "more":                 "More",
        "developer":            "Developer",
        "site map":             "Site map",

        /* ---- shared verbs and nouns ---- */
        "play":                 "Play",
        "pause":                "Pause",
        "previous":             "Previous",
        "next":                 "Next",
        "shuffle":              "Shuffle",
        "repeat":               "Repeat",
        "back 10 seconds":      "Back 10 seconds",
        "forward 10 seconds":   "Forward 10 seconds",
        "back":                 "Back",
        "close":                "Close",
        "cancel":               "Cancel",
        "save":                 "Save",
        "delete":               "Delete",
        "remove":               "Remove",
        "add to queue":         "Add to queue",
        /*  ---- counts: every CLDR form the language has ---- */
        "n tracks_one": "track",
        "n tracks_other": "tracks",
        "unit mb": "MB",
        "open the card": "Open its card",
        "show what is in it": "Show what is in it",
        "open folder": "Open folder",
        "all sources": "All sources",
        "the stores": "The stores",
        "trace the stores": "Trace the stores: calls, channels, browser callbacks and the screens' repaints",
        "the stores' clock": "The stores' clock",
        "trace the stores' clock": "Trace the stores' clock, four a second while playing",
        "n albums_one": "album",
        "n albums_other": "albums",
        "n entries_one": "entry",
        "n entries_other": "entries",
        "n missing_one": "missing",
        "n missing_other": "missing",
        "n folders inside_one": "folder inside",
        "n folders inside_other": "folders inside",
        "albums":               "Albums",
        "reading tags":         "Reading tags…",

        /* ---- the deck ---- */
        "nothing cued":         "Nothing cued",
        "load something to start":
            "Add a folder or a few tracks, and they land here on the deck.",
        "queue":                "Queue",
        "the queue is empty":   "The queue is empty.",
        "empty the queue?":   "Empty the queue?",
        "clear queue":          "Clear the queue",
        "maximise the queue": "Maximise the queue",
        "show the player":    "Show the player",
        "enlarge the cover":  "Enlarge the cover",
        "back to the queue":  "Back to the queue",
        "follow playing":       "Follow what is playing",
        "save as list":         "Save as list",
        "already saved":        "Already saved, and unchanged",
        "move up":              "Move up",
        "move down":            "Move down",
        "remove from queue":    "Take out of the queue",
        "name for this list":   "Name for this list",

        /* ---- the library ---- */
        "artists":              "Artists",
        "genres":               "Genres",
        "folders":              "Folders",
        "all":                  "All",
        "search placeholder":   "Search title, artist, album…",
        "search":               "Search",
        "nothing here":         "Nothing here.",
        "unknown artist":       "Unknown artist",
        "unknown album":        "Unknown album",
        "unknown genre":        "Unknown genre",
        "play all":             "Play all",
        "replace the queue":
            "Replace what is on the deck?",
        "replace warning":
            "Playing this discards the queue you have now, and starts from the beginning of what you chose.",
        "replace and play":
            "Replace and play",
        "on the deck":
            "already on the deck",
        "preview":              "Preview",
        "previewing":           "Previewing",
        "temporary list":      "Temporary list",
        "back to the deck":    "Back to the deck",
        "to the deck":        "To the deck",
        "look inside":       "Look inside",
        "already on the deck": "Already on the deck",
        "temporary queue":      "Queue put together by hand",
        "playing list":         "List",
        "edited":               "edited",
        "add music in sources": "Add music in Sources",
        "play this":            "Play this one",
        "album":                  "Album",
        "genre":                "Genre",
        "year":                 "Year",
        "track number":         "Track",
        "path":                 "File",
        "source":               "Source",

        /* ---- the visualizer ---- */
        "viz flight":           "Flight",
        "viz notes":            "Notes",
        "viz spectrum":         "Spectrum",
        "viz wave":             "Wave",
        "viz chroma":           "Chroma",
        "viz off":              "Visualizer off",

        "loved":                "Loved",
        "most played":          "Most played",
        "clear the counts":     "Clear the counts",
        "yes, clear them":      "Yes, clear them",
        "hearts are not touched": "The hearts are left alone",
        "no hearts yet":        "Nothing has a heart yet.",
        "how to give a heart":  "Tap the heart beside a name to give it one. Tap again for another.",
        "nothing played yet":   "Nothing has been played yet.",
        "how playing counts":   "A track counts once it has really sounded for a while, so skipping past one does not count it.",
        "artist":               "Artist",
        "times played":         "Times played",
        "played through":       "played through",
        "hearts":               "Hearts",
        "give a heart":         "Give a heart",
        "take one back":        "Take one back",
        "reset hearts":         "Reset the hearts",
        "forget these counts":  "Forget these counts",

        /* ---- the sources ---- */
        "authorised sources":   "Authorised sources",
        "add a folder":         "Add a folder",
        "add loose files":      "Add loose files",
        "folders are recursive":
            "A folder is taken whole: that folder and every folder below it.",
        "no cover for this":
            "This record has no cover",
        "covers offer detail":
            "I can look for it online: artist and album go out, nothing else.",
        "look for it":
            "Look for it",
        "retry the ones that failed":
            "Try the ones that failed again",
        "cover not found":
            "No cover found",
        "cover retry detail":
            "The service may have been down. You can try again.",
        "try again":
            "Try again",
        "look for covers online":
            "Look for covers online",
        "covers online explained":
            "On, when a record with no cover inside the file starts playing, its artist and album go out as text — nothing else: no files, no lists, no identifiers. Only what you are listening to is ever asked about, never your whole library, and what comes back is kept here: that record is never asked about again. Switch it off and absolutely nothing leaves this app.",
        "covers online working":
            "Looking for the cover of “{{asking}}”…",
        "covers found_one":
            "Found {{count}}.",
        "covers found_other":
            "Found {{count}}.",
        "covers missed_one":
            "No luck with {{count}} (not asked about again for a month).",
        "covers missed_other":
            "No luck with {{count}} (not asked about again for a month).",
        "nothing is copied":
            "Your files are neither copied nor uploaded: only a reference to what is already on your disk is stored. The one thing that leaves here is the artist and album of the record you are listening to, as text, to look for its cover — and that is switched off just below.",
        "allow on every visit":
            "A folder is remembered, but the permission on it is the browser's to keep. Chrome on Android asks again at every launch, and no setting in this app can change that — so authorising is one tap on the player screen, where you land. If your browser offers “Allow on every visit”, choosing it means it will not ask again.",
        "folders need authorising":
            "Folders waiting to be authorised",
        "sources persist":
            "This browser remembers your folders between sessions. After a reload one click re-authorises them.",
        "storage may be cleared":
            "Your browser has not granted durable storage, so it may discard your folders when it needs room — or when it is set to clear site data on exit. If your folders keep disappearing, that is why.",
        "could not be saved":
            "Your folders could not be saved: this browser is not letting the app store anything. They will be lost when you close it.",
        "another tab is holding it":
            "Another tab of this app is open with an older version, and it is holding the database. Close it and reload this page.",
        "sources do not persist":
            "This browser cannot keep folder permissions, so the files you pick are remembered as a fixed list. Tracks added to the folder later appear when you use Rescan on its row.",
        "upload warning explained":
            "Your browser will ask whether to “upload” the folder. That is its generic wording for handing files to a page: nothing is sent anywhere, and there is no server to send it to.",
        "snapshot warning":
            "A snapshot: files added to this folder later will not appear. Add it again to refresh it.",
        "authorise":            "Authorise",
        "snapshot rescan":
            "A snapshot of the folder. To add the files that you put in it later, use Rescan and choose the folder again.",
        "rescan":               "Rescan",
        "no sources yet":       "No sources yet.",
        "reading":              "Reading…",
        "waiting its turn":   "Waiting for the folder before it",
        "preparing folder":
            "Preparing the folder…",
        "this can take a while":
            "This can take a while: the browser is handing the files over, and a big music folder takes time. Nothing is being sent anywhere.",
        "stop":                 "Stop",
        "stopping":                 "Stopping…",
        "stopped":              "Stopped before the end of the folder",
        "waiting for permission": "Waiting for permission",
        "choose again":         "Choose again",
        "browser did not answer":
            "The browser did not answer. Choose this folder again.",
        "not the same folder":
            "You chose “{{name}}”, not “{{other}}”. Nothing changed: choose “{{other}}” again.",
        "permission denied":    "Permission denied",
        "no audio here":        "No audio files in there.",
        "that file could not be read":
            "That file could not be read. It may have been moved or deleted.",
        "could not be read":    "Could not be read",
        "folder":               "Folder",
        "files":                "Files",
        "remove this source":   "Remove this source",
        "remove this source?":  "Remove this source?",

        /*  ---- a pick that would have doubled something ---- */
        "folder already added":
            "“{{name}}” is already in the list. Nothing was added twice. To pick up files added to it since, use Rescan on its row.",
        "folder inside another":
            "“{{name}}” is inside “{{other}}”, which is already in — and a folder is taken whole, so its tracks are already in your library.",
        "files already added":
            "Those files are already in. They are held by: {{other}}. Nothing was added twice.",
        "some were already in_one":
            "{{count}} of them was already in, held by: {{other}}. That one was left out; the rest were added.",
        "some were already in_other":
            "{{count}} of them were already in, held by: {{other}}. Those were left out; the rest were added.",
        "folder contains others":
            "“{{name}}” holds something that is already in: {{other}}. To take the whole folder without those tracks appearing twice, that has to go first — and its play counts and hearts go with it.",
        "remove it and add this":
            "Remove it and add this one",
        "understood":           "Understood",
        "diagnostics":         "Diagnostics",
        "copy":                "Copy",
        "new version":         "A new version is available",
        "reload":             "Reload",

        /* ---- installing ---- */
        "install this app":     "Install the app",
        "install why":
            "Installed, yunomúsica opens like any other app on your device — and, more to the point, your browser can then keep the permission on your music folders instead of asking again at every launch.",
        "install so folders stay": "So your folders stay authorised",
        "install":             "Install",
        "not now":             "Not now",

        /* ---- the saved lists ---- */
        "saved lists":          "Saved lists",
        "no saved lists yet":   "No saved lists yet.",
        "how to save a list":   "Build a queue on the player, then save it with a name.",
        "delete this list":     "Delete this list?",

        /* ---- help and credits ---- */
        "your music your way":  "Your music, the way you want to see it.",
        "about lead":
            "Yunomúsica reads the music already on your device and sorts it by artist, album, genre and folder. It runs entirely in the browser: no account, no tracking, and your files are never uploaded anywhere.",
        "how it works":         "How it works",
        "help pick":
            "Authorise a folder in Sources. It is read whole, subfolders included, and the ID3 tags of every file give the artist, album and genre.",
        "help queue":
            "The player is the deck: the queue is what you loaded, in the order you want it. Add, reorder and take tracks out while it plays.",
        "help lists":
            "Save a queue with a name and it comes back next time — as references to your files, never as copies.",
        "help privacy":
            "Your files do not leave the device: there is no server to send them to. To look for covers, the artist and album of what you play do go out, and that is switched off in Sources.",
        "do not show this again": "Do not show this again",
        "made by artgins":      "Made by ArtGins",
        "made with yuneta":     "Made with Yuneta",
        "about tagline":        "An event-driven framework for distributed systems.",

        /* ---- the menu, and the developer sheet behind it ---- */
        "source code":          "Source code",
        "session log":          "Session log",
        "traces":               "Traces",
        "refresh":              "Refresh",
        "loading":              "Loading…",
        "clear log":            "Clear log",
        "copied":               "Copied",
        "log empty":
            "Nothing recorded yet. The log writes itself while the app runs.",
        "no unexpected stop":   "No unexpected stop recorded.",
        "last unexpected stop": "The app was stopped and started again",
        "browser discarded the app":
            "The browser threw the app away to make room.",
        "stopped while playing": "It stopped while this was playing:",
        "silent for":           "Silent for:",
        "memory in use":        "Memory in use:",
        "restarts today":       "Restarts in the last 24 hours:",
        "unexpected stops today":
            "Unexpected stops in the last 24 hours:",

        /* ---- the site map draws itself with gobj-ui's OWN keys — untranslated, they show as the key ---- */
        "site map hint":
            "Every place the app can be is a URL. Tap one to go there.",
        "print":                "Print",
        "filter":               "Filter…",
        "matches":              "matches",
        "show references":      "Show references",
        "shown above":          "shown above",
        "you are here":         "You are here",
        "other routes":         "Other places",
        "app":                  "App",
        /*  The Developer window and the shell's chrome (gobj-ui), read by
         *  validate-locales since this app runs it (REV-CLOUD V18.4)  */
        "machine trace shape":  "Machine trace shape. On (default): one line per transition, event first, like the C kernel. Off: the legacy three-line shape",
        "simple mach":          "Simple mach",
        "show the payload of the traces": "Show the payload the traces dump (ev_kw, publications)",
        "payload":              "Payload",
        "show this section in the expanded view": "Show this section in the expanded view",
        "expand":               "Expand",
        "filter events / payload": "Filter events / payload",
        "clear the filter":     "Clear the filter",
        "copy visible traffic to clipboard": "Copy the visible traffic to the clipboard",
        "clear captured traffic": "Clear the captured traffic",
        "clear":                "Clear",
        "yuno monitor":         "Yuno monitor - traffic & traces",
        "breadcrumbs":          "Breadcrumbs",
        "toolbar":              "Toolbar",
        "navigation":           "Navigation",
        "menu":                 "Menu",
        "user menu":            "User menu",
        "backend connection":   "Backend connection",
        "ok":                   "OK",
        "yes":                  "Yes",
        "no":                   "No",
        "gclass":               "GClass",
        /*  The Developer window: the keys yui_dev.js publishes as data
         *  (YUI_DEV_I18N_KEYS), asked for by validate-locales (REV-CLOUD V19.4)  */
        "automata":             "Automata",
        "both":                 "Both",
        "browser console only": "Browser console only (nothing is shown in this window)",
        "collapsed":            "Collapsed",
        "console":              "Console",
        "creation":             "Creation",
        "data":                 "Data",
        "dev window and browser console": "Dev window and browser console",
        "dev window only":      "Dev window only (the browser console stays clean)",
        "errors":               "Errors",
        "expanded":             "Expanded",
        "find":                 "Find",
        "i18n":                 "I18n",
        "i18next debug output": "i18next debug output",
        "incoming":             "Incoming",
        "log":                  "Log",
        "metadata":             "Metadata",
        "outgoing":             "Outgoing",
        "output":               "Output",
        "periodic":             "Periodic",
        "schema":               "Schema",
        "show":                 "Show",
        "start / stop":         "Start/Stop",
        "subscriptions":        "Subscriptions",
        "trace every event of every automaton": "Trace every event of every automaton",
        "trace subscriptions and publications": "Trace subscriptions and publications",
        "trace the creation and destruction of gobjs": "Trace the creation and destruction of gobjs",
        "trace the messages to and from the backend": "Trace the messages to and from the backend",
        "trace the periodic timer event": "Trace the periodic timer event",
        "trace the start and stop of gobjs": "Trace the start and stop of gobjs",
        "traffic":              "Traffic",
        "one line": "Line",
        "traffic one line per message": "Traffic: one line per message",
        "traffic payload folded": "Traffic: payload folded",
        "traffic payload laid out": "Traffic: payload laid out",
        "view":                 "View",
        "window":               "Window",

        /*  gobj-ui 7.26.35: a badge said with its item  */
        "{{name}}, {{n}}": "{{name}}, {{n}}",
    },
};

export {en};
