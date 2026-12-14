# Noctra GT — a scroll-driven 3D car story

A concept landing page for a fictional electric grand tourer. As you scroll, a real-time 3D car
circles once, **comes apart into its parts** (each one labelled), **goes back together**, and then the
camera **steps inside the cabin** to walk through the interior.

Built with plain **HTML, CSS and JavaScript** plus [three.js](https://threejs.org). No framework, no build step.

Designed first in Figma, then built to match. Concept, design and code by **Divine Felix**.

## Run it locally

ES modules need a web server (opening the file directly won't work):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## How the scroll story works

```
scroll position ──► progress 0–1 ──► timeline.js ──► camera + part positions ──► render
                                          │
                                          └──► which labels and headlines are visible
```

1. **A tall section with a sticky canvas.** `.reel` is ~11 screens tall; the canvas inside it is
   `position: sticky`, so it stays on screen while you scroll through.
2. **Scroll → progress.** `main.js` measures how far you are through `.reel` and turns it into a
   number from 0 to 1. It eases towards that number every frame so fast flicks still look smooth.
3. **Progress → state.** `timeline.js` holds the whole story as data: keyframes for the camera angle,
   distance and target, how "exploded" the car is, and how see-through the body is. `stateAt(p)`
   blends between the two nearest keyframes.
4. **Exploded view.** Every part in `car.js` is its own group with a `home` position and an `explode`
   offset. Position = `home + explode × amount`. That one line takes the car apart and puts it back.
5. **Labels.** Each callout is pinned to a point on a part. Every frame the point is projected from
   3D to screen pixels (`vector.project(camera)`) and the HTML label is moved there.

To change the story, edit the numbers in `js/timeline.js`. Nothing else needs to change.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page structure, headlines, and the same story in plain text (Anatomy list) |
| `css/style.css` | Layout, type, labels, mobile and reduced-motion rules |
| `js/car.js` | Builds the car from code: body, glass canopy, battery, motors, wheels, interior |
| `js/timeline.js` | The scroll script: camera keyframes, focus windows, labels, headlines |
| `js/main.js` | Renderer, lights, floor, scroll handling, label positioning |
| `js/reveal.js` | Fades sections in as they enter the screen |
| `vendor/` | three.js (minified) and two of its add-ons (`vendor/addons/`), MIT licence |
| `images/` | Poster and photo stills (AI-generated in Figma) |

## Performance and accessibility

- Renders only when the scroll position changes, not 60 times a second for nothing.
- Lower pixel ratio and smaller shadows on phones; the camera stands further back on tall screens.
- `prefers-reduced-motion`: one still frame, no scrubbing; the Anatomy section tells the story in text.
- No WebGL: a poster image is shown instead.
- A "Skip the 3D story" link for keyboard users.

## Making it photoreal

The car is modelled in code, so it's stylised. For a client project you'd swap in a professional
GLB model with separate meshes (body, wheels, interior…), load it with three.js's `GLTFLoader`,
and map each mesh to a part in `car.js`. The timeline and labels keep working unchanged.

## Credits

- 3D engine: [three.js](https://github.com/mrdoob/three.js) (MIT).
- Photo stills: generated with Figma AI for this concept.
- Noctra is a fictional brand.
