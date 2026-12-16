import { type IUniform, MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three';

export type DissolveMaterial = MeshStandardMaterial & { userData: { solid: IUniform<number> } };

/**
 * A standard material that can crumble into grains. solid = 1 is whole, 0 is gone.
 * The pigment takes over the shape while this one breaks up, so the two read as one object.
 */
export function dissolvable(parameters: MeshStandardMaterialParameters): DissolveMaterial {
  const material = new MeshStandardMaterial(parameters) as DissolveMaterial;
  const solid: IUniform<number> = { value: 1 };
  material.userData.solid = solid;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSolid = solid;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrain;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform float uSolid;
        varying vec3 vGrain;
        float grainHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        /* glsl */ `#include <clipping_planes_fragment>
        float grain = grainHash(floor(vGrain * 34.0)) * 0.75 + grainHash(floor(vGrain * 7.0)) * 0.25;
        if (grain > uSolid * 1.02) discard;`,
      );
  };
  return material;
}
