# The charms

Every charm, bead and bracelet in the app is modeled and rendered here with Blender's Python module.

```bash
pip install bpy
```

- `charms.py SIZE SAMPLES name…` renders charms. Add `-pearl` (not done yet) or `-lilac` (quiet tab icons) to a name for that version.
- `beads.py letters|spacers|bracelet SIZE SAMPLES` renders the letter beads, the beads between them, and the full bracelet.
- `podium.py SIZE SAMPLES` renders the charms on their flower podiums.

`spin.py` renders the turntables behind the charms you can spin; tile each set of 36 frames 6 by 6 into `src/charms/spin/`. Pictures land in `out/`. Save them as WebP in `src/charms/`. `letters.ttf` is Archivo (SIL Open Font License).
