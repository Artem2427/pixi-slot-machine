import { describe, expect, it } from 'vitest';
import { MOTION_BLUR_FRAGMENT, SHINE_FRAGMENT } from '../src';
import { FILTER_VERTEX } from '../src/render/filters/filterVertex';

/**
 * GLSL ES requires a uniform declared in both stages to have the same precision. The vertex stage
 * defaults to highp; the fragment default is lower, so shared uniforms must be explicitly highp.
 * (A mismatch compiles fine and only fails at link time — the screen just goes blank.)
 */
describe('filter shaders', () => {
  it('declare uniforms shared with the vertex stage as highp', () => {
    const shared = [...FILTER_VERTEX.matchAll(/uniform vec4 (\w+);/g)].map((m) => m[1]);
    for (const source of [SHINE_FRAGMENT, MOTION_BLUR_FRAGMENT]) {
      for (const name of shared) {
        if (source.includes(` ${name};`) || source.includes(` ${name} `))
          expect(source).toMatch(new RegExp(`uniform highp vec4 ${name};`));
      }
    }
  });
});
