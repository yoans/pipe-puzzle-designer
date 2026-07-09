# Pipe Puzzle Designer — a note for Laura

Hi Laura —

I built a small **web tool** you can use while we figure out the Construction House pipe wall. It’s a sketchpad for layouts, not a commitment to any particular design, and **you don’t have to use it**. If you’d rather talk through sketches on paper, mark up a drawing, or just tell me what you want kids to feel, that’s completely fine — this is only here if exploring on a screen is helpful.

**Open it here:** [https://yoans.github.io/pipe-puzzle-designer/](https://yoans.github.io/pipe-puzzle-designer/)

---

## What it is

A browser page where you can:

1. **Play** an example wall the way a kid would (click gaps to put pipe in or take it out, open/close valves, watch water and spills).
2. **Edit** a wall — draw fixed pipe, turn stretches into “gaps” kids fill, place Water in / Goal / Spill ends / Valves.
3. Glance at a **Design check** panel that answers a few practical questions before we cut PVC or order sensors.

Your work stays on **that computer’s browser** (it autosaves locally). It isn’t a shared museum account, and clearing browser data would wipe those drafts — so treat it as a scratchpad, not the official archive.

---

## What it’s good for visualizing and testing

These are the questions the tool is meant to make easier to *see*, not just talk about:

| Question | What you can try in the tool |
|----------|------------------------------|
| **Is there a path from water to the goal?** | Play a layout; watch whether water reaches GOAL. Design check flags “solvable / not yet.” |
| **Is the shortest solution long enough?** | We want kids to place several pieces (not one trivial hop). The panel shows shortest path vs a target minimum. |
| **Where do wrong turns go?** | Add **spill ends** and decoy branches. With “show spills” on, water that reaches an open end **drips** — same idea as a wrong-way open pipe. |
| **What happens at an empty gap?** | Leave a gap empty (no piece, no cap) with water on that stub — it drips from the open pipe end. Caps plug an end; pipe and cap don’t share a gap. |
| **Do valves change the story?** | Put a valve on a fixed run, open/close it in Play, see flow stop or continue. |
| **How “busy” is the wall for lighting?** | **LED addresses** counts places that light up to show where water reaches — movable gaps, **fixed pipe runs** between them, spills, goals, and supply — so we can talk about controller budget early. |
| **Rough I/O / sensor load** | Gaps ≈ receivers kids snap into; valves ≈ inputs; spills/goals ≈ outputs. Useful for “is this wall getting too dense?” conversations. |
| **Hose wall vs sink vs practice** | Switch example designs at the top, or start **+ New** and invent your own. |

In short: **flow, difficulty, decoys/spills, caps, valves, and a first pass at LED/sensor count** — before we commit to physical pipe.

---

## What it is *not*

- Not a final CAD or fabrication drawing.
- Not a promise that the built wall will look exactly like the screen (materials, receivers, and lighting will refine the look).
- Not required homework. Optional exploration only.
- The **electrical** switch is labeled **work in progress** — Phase 2 brainstorming, not something you need to review for the pipe wall.

---

## If you do try it

1. Start in **Play** on an example (Practice is the gentlest).
2. Click dotted gaps to place/remove pipe; try a wrong branch and watch a spill.
3. When you’re curious about inventing a layout, switch to **Edit**, draw pipe (diagonals OK), **Make gap** on runs kids should fill, stamp Water in + Goal.
4. Peek at **Design check** on the right — green checks are “this layout is in good shape for discussion,” not a grade.

If anything feels confusing or wrong, ignore the tool and tell me what you were trying to figure out — that’s more useful than wrestling the UI.

---

## Bottom line

Use it if it helps you **explore possibilities** — routes, spills, how hard a wall feels, how many lit spots we might need. Skip it if it doesn’t. Either way, we’ll land the real wall together from what you want kids to experience.

— Nathaniel
