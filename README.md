# The Museum of Almost

*"Preserving what never mattered."*

## Concept

A luxury digital museum dedicated to things that almost happened but didn't. It is built for a
"Design the Useless" UI/UX challenge: the visuals are cinematic and expensive, while the interactions
are deliberately useless, absurd or slightly reluctant. The site never helps the visitor accomplish anything.

The collection includes a loading bar stuck at 99%, an unsent typing bubble, an elevator button that was
already pressed, an almost-square, a sock that nearly matched, a forgotten password, a notification from
nowhere, and a door that leads to another door.

**Built so far:** entrance with a 0.9 s hesitating button, the main hall with the interactive glass cube (permanently
at 99%, click it), the exhibit gallery rendered from `data/exhibits.json` with a cinematic detail modal per exhibit,
all seven core exhibit interactions (typing bubble, elevator button, almost-square, mismatched socks, forgotten
password, notification from nowhere, nested doors), the Admire system with persistent per-exhibit counts, a
5-star rating that intentionally does nothing, museum search, a Museum Map with four pointless wings, a
signature "Exit Museum" flow that never quite finishes, a "Clean Museum" utility, a museum ticket generator, a
simulated audio guide, navigation (menu, mobile tab bar), a visitor register, floating dust, a glitter cursor
trail, a rare "But why?", and an occasional "Room 0.999" footer flicker.

**Not built yet:** submitting your own "almosts" and the Empty Room subscription. Competition polish (sound
assets, further micro-interactions) is planned for a later pass.

## Tech stack

- HTML5, CSS3, vanilla JavaScript (no framework, no build step)
- `localStorage` for visitor data
- Google Fonts (Cormorant Garamond, Inter), loaded from a CDN. Georgia and system fonts are the fallback if offline.

## Folder structure

```
museum-of-almost/
├── index.html            Page structure (entry point)
├── README.md
├── .gitignore
├── css/
│   ├── style.css         Design tokens, layout, components
│   ├── animations.css    Keyframes, reduced-motion rules
│   └── responsive.css    Breakpoints (phone, tablet, laptop, desktop)
├── js/
│   ├── app.js            Starts everything
│   ├── exhibits.js       Loads exhibits.json and renders the collection
│   ├── interactions.js   Hesitating buttons, dust, glitter, "But why?", bar slips
│   ├── museum-map.js     Rooms, entrance transition, menu
│   └── storage.js        localStorage wrapper
├── assets/
│   ├── images/           (empty for now)
│   ├── icons/            favicon.svg
│   └── audio/            (empty for now; sound will be muted by default)
└── data/
    └── exhibits.json     Exhibit data
```

## How to run locally

Open `index.html` in a browser. That is enough.

One caveat: browsers block `fetch()` on `file://` pages, so when opened directly the collection is rendered from a
copy of the data embedded in `js/exhibits.js`. If you edit `data/exhibits.json`, update that copy as well (or serve
the folder, for example `python3 -m http.server`, and the JSON file is used directly).

## Deployment preparation

The site is static: no npm, server, environment variables, database or API keys are needed.

- **Netlify:** drag the `museum-of-almost` folder into the deploy area, or connect the repo with no build command and publish directory `.`
- **Vercel:** import the repo as a static project, framework "Other", no build command
- **GitHub Pages:** push to a repo, then enable Pages from the main branch, root folder

All paths are relative, so the site also works from a sub-path such as `username.github.io/museum-of-almost/`.
