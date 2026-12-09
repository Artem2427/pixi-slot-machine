/**
 * Spine asset bundle, kept separate from `BigWinSpine` so importing the manifest does not pull the
 * Spine runtime into the main chunk.
 *
 * Assets: Esoteric Software's official "spineboy" sample, fetched at runtime from their CDN and not
 * redistributed in this repo. The Spine Runtimes need a Spine license for production use; swap
 * these URLs for your own exported skeleton.
 */
export const SPINE_BUNDLE = 'bigwin-spine';
const BASE = 'https://esotericsoftware.com/files/examples/4.3/spineboy/export';

export const SPINE_MANIFEST_BUNDLE = {
  name: SPINE_BUNDLE,
  assets: [
    { alias: 'spineboy-data', src: `${BASE}/spineboy-pro.skel` },
    { alias: 'spineboy-atlas', src: `${BASE}/spineboy-pma.atlas` },
  ],
};
