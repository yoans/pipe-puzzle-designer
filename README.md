# Pipe Puzzle Designer

A browser sketchpad for planning **Construction House** plumbing puzzle walls — play layouts like a kid, edit pipe runs, and check whether a design is solvable before cutting PVC.

**Optional tool.** Useful for exploring possibilities; not required to use it.

→ Client-facing overview: [FOR-LAURA.md](FOR-LAURA.md)

## Try it

### Online (GitHub Pages)

After Pages is enabled on this repo, open:

**https://yoans.github.io/pipe-puzzle-designer/**

*(URL assumes the public repo is named `pipe-puzzle-designer` under the `yoans` account.)*

### Locally

```bash
python -m http.server 8081
```

Open http://localhost:8081

## What it helps you visualize

- Path from **water in** to **goal** (and whether kids can solve it)
- Shortest solution length vs a minimum piece count
- **Spills** on wrong turns / open ends (drip when water arrives)
- Empty gaps vs **caps** on pipe ends
- **Valves** that stop or allow flow
- Rough **LED address** count (places that need flow feedback lighting)
- Sensor / I/O ballpark (gaps, valves, outputs)

## How to use

1. **Play** — click dotted gaps to place or remove pipe; try valves and spills
2. Switch example designs at the top, or **+ New** for a blank wall
3. **Edit** — draw fixed pipe (diagonals OK; hold Shift for free angles), **Make gap**, stamp Water / Goal / Spill / Valve
4. **Delete** — remove a run or corner
5. Watch **Design check** on the right in Edit mode

Work autosaves in **this browser** on this computer (localStorage). Clearing site data removes drafts.

The **electrical** mode is labeled work-in-progress brainstorming — not required for the pipe wall.

## Files

| File | Role |
|------|------|
| `index.html` | Shell UI |
| `styles.css` | Layout and pipe/spill visuals |
| `js/app.js` | Modes, tools, panel, events |
| `js/courses.js` | Example designs + local save |
| `js/graph.js` | Draw, gaps, valves, design metrics |
| `js/render.js` | Wall SVG |
| `js/lib/engine.js` | Flow simulation |
| `js/lib/wall.js` | Pipe / gap / cap rendering |

## License

Prototype for Des Moines Children’s Museum exhibit planning. All rights reserved unless otherwise noted.
