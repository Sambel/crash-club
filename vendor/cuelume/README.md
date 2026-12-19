# Cuelume 0.2.10

[Upstream](https://github.com/danielwh2/cuelume) · [npm package](https://www.npmjs.com/package/cuelume/v/0.2.10) · [MIT license](LICENSE)

The checked-in classic script exposes only `play` and `setEnabled`. It includes the synthesizer and themes. Pixel Club owns the interaction handlers in [menu-sound.js](../../menu-sound.js). No CDN, runtime npm install or separate audio assets are required. The Python build embeds this file and the original license.

To reproduce the bundle, run the following in an empty temporary directory.

```sh
npm pack cuelume@0.2.10 --ignore-scripts
tar -xzf cuelume-0.2.10.tgz
npm install --ignore-scripts --save-exact esbuild@0.25.12
echo "export { play, setEnabled } from './package/dist/index.js'" > pixel.js
node_modules/.bin/esbuild pixel.js --bundle --format=iife --global-name=Cuelume --outfile=cuelume.js
```

Copy `cuelume.js` and `package/LICENSE` into this directory. When upgrading, inspect the changes, update the version and credits, rebuild, and run the [menu checks](../../docs/DEVELOPPEMENT.md#tests). Keep the npm project and tarball outside the repository.
