# Third-party notices

Open-source code that AetherStrand ports or bundles, one entry per source. Ported Apache-2.0 files keep the upstream
copyright line and carry a "Modified by AetherStrand" line (Apache-2.0 §4). The full text is in
[LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt).

`dev/live-viewer` has its own copy of this file with more entries: when the branches meet, keep both sets.

## AnyHair — DSH Studio — Apache-2.0

- Source: https://github.com/baitouwuya/any-hair @ `cd15edd88e174b45b95415b825800dbc7daa8569` (2026-12-10).
- Copyright 2026 DSH Studio. Licence: Apache-2.0. The repository has no NOTICE file.
- Taken and where it went:
  - `flow_and_features.cpp` (`make_tensor`, `sample_tensor`, `projected_line`, `curvature_line`, `blend_lines`,
    `hinge_transport`, the three smoothing passes of `initialize_flow`) and `highpoly_h35_solver.py`
    (`_coherent_directed_face_field`, `taubin_fair_curve`, the cavity test of `_exterior`, `_proximal_roots`,
    `_edge_graph` / `_geodesic`), to [tools/mesh-to-guides/anyhair_flow.py](tools/mesh-to-guides/anyhair_flow.py).
  - The face-opening search of `highpoly_h35_solver.py` `_front`, to
    [tools/mesh-to-guides/shell_register.py](tools/mesh-to-guides/shell_register.py).
- Changes: rewritten as vectorised numpy over our own mesh arrays; y-up preset units instead of z-up metres; glTF V;
  curvature from smoothed normals, so the evidence is at lock scale; pass counts are parameters; base colour only (no
  normal map); the face opening may be at any yaw instead of four. AnyHair's strand and Alembic stages are not taken.
