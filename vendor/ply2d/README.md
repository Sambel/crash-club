# Drawing Sky Bandits sprites

[Ply2D on GitHub](https://github.com/danielwh2/ply2d) · [Exact v0.1.1 source](https://github.com/danielwh2/ply2d/tree/d375859b6950fd9b33c91dbf69a991bbf1e4a784) · [Full engine ZIP](https://github.com/danielwh2/ply2d/archive/refs/tags/v0.1.1.zip) · [Demos](https://sprite-stacking.dev/) · [MIT license](LICENSE)

Pixel Club bundles four rendering modules from the `dist/` directory of Daniel White's `ply2d@0.1.1` npm package. Both the clone and the ZIP contain all four files. There are no submodules to initialize.

| File | Role |
| --- | --- |
| [math.js](math.js) | Colors, vectors, and rotations |
| [stage.js](stage.js) | Pixel and depth buffers |
| [volume.js](volume.js) | Voxel volumes and surface normals |
| [raster.js](raster.js) | Projection, cel shading, and outlines |

The `ply_renderer()` function in [build.py](../../build.py) combines the files in the order above. It strips this version's imports and exports and exposes six functions through `Ply`. The renderer draws to a 2D canvas.

## Repaint the biplane

In [aircraft.js](../../aircraft.js), `plane(enemy)` creates an 89 × 65 × 41 voxel volume. The nose points toward −Y and up is +Z. The `b(...)` helper places boxes around the pivot at [44, 32, 14].

To turn the player's red paint blue while keeping enemy colors intact, replace `body=enemy?rgb(0x393259):red` with `body=enemy?rgb(0x393259):rgb(0x116fe8)`. The wings and stripes also use `body`.

Run `python3 build.py` from the repository root. Reload and check the menu cover, title screen, Free Flight, and Mission. Do a barrel roll to check the underside of the wings and the outline.

## Change the rendering

- `flagship()` draws the airship. Its engine targets and collision logic live in [sky.js](../../sky.js).
- `sprite()` quantizes the three angles, applies `rotZXY`, renders the volume, and adds outlines. It caches up to 240 images. Finer angle increments require more sprites.
- Types 0 and 3 share the player model with different projections. Type 1 is an enemy and type 2 is the airship.
- [cars.js](../../cars.js) uses its own slice renderer with depth testing and damage. For HEAT passengers, see [crew.js](../../crew.js).

## Verify or update the bundled files

In a temporary directory, fetch and unpack the distribution. Compare the four files under `package/dist/` and `package/LICENSE` with their copies here.

```sh
npm pack ply2d@0.1.1 --ignore-scripts
tar -xzf ply2d-0.1.1.tgz
```

The npm integrity value for this tarball is `sha512-l1GuNyV0U4Ga7COSbsxUA/xeJv9QS7Y44ilOc4PD8KPyMWjvJ0y+/Q22qAQVWriPlKqwewu41gbvJQ9XIF3ESA==`.

When updating the renderer, review module dependencies, compare the code and license, and adapt the Python build if exports change. Update this guide and check the menu and both flight modes after rebuilding.
