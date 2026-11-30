# Mineral-sample cargo crate

Prepared November 14, 2026 for Junior Crew. Decorative staging cargo in the docking bay: top-down gantry render and original GLB during arrival/departure. Placement validation is recorded in `artifacts/tripo-bay-integration-20261114/REPORT.md`.

- `mineral-sample-crate.glb`: glTF2.0, 3,904,068bytes, one mesh/material,17,846triangles; three embedded1024px PBR textures. No external file dependencies or optional decoder required.
- Dimensions: width0.60m, height0.35m, depth0.40m. GLB uses Y-up, X width, Z depth; origin is centered on the bottom. Use uniform scale1 for metres, or adapt uniformly to the destination scene's unit convention. The game bay's artistic scene scale must be checked when placing it.
- `preview.png`: transparent960x800 presentation render.
- `topdown.png`: transparent512px Blender render of this same mesh, used on the docking gantry staging pad.
- Authoring source (2K textures, packed): [Blender file](../../../../artifacts/tripo-cargo-crate-20261114/prepared-retry1/mineral-sample-crate.blend).
- Provenance and review: [cleanup report](../../../../artifacts/tripo-cargo-crate-20261114/CLEANUP.md).

Load with Junior Crew's existing Three.js `GLTFLoader`. All textures/materials are included. Keep the provider metadata in `userData` when duplicating. Clone the model for decoration; instancing/LOD may be useful for a large number of crates, but are not supplied here. No collision body, animation, inventory behavior or gameplay rule changes are included. Do not substitute this for installed ship cargo pods or change ship configuration geometry.

SHA256: `a8485d1ca23aa032cf4302d0fdc083468da5a7fa4bd09cacd5584e141d3f13a6`.

Source: Tripo Studio H3.1, private job `bad4c949-facc-40ce-8fe7-4b5e1c9ac7c6`, first free retry. Blender only modified the imported Tripo mesh and its materials. No replacement crate mesh was generated in Blender.
