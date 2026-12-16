import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import { BackSide, Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry } from 'three';

type Panel = [color: string, power: number, width: number, height: number, x: number, y: number, z: number];

/** Soft boxes of light for the glossy objects to reflect: a big warm window, a side fill and a top light. */
const panels: Panel[] = [
  ['#fff6e8', 3.2, 6, 4, 5, 5, 4],
  ['#ffd1a0', 1.4, 4, 8, -6, 2, 2],
  ['#ffffff', 2, 3, 3, 0, 6, -4],
];

/** Renders the light boxes once into a small environment map. No HDR file, no loader. */
export function Reflections() {
  const { gl, scene } = useThree();

  useLayoutEffect(() => {
    const studio = new Scene();
    studio.add(new Mesh(new SphereGeometry(20, 12, 8), new MeshBasicMaterial({ color: '#f7c9c4', side: BackSide })));
    for (const [color, power, width, height, x, y, z] of panels) {
      const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide });
      const panel = new Mesh(new PlaneGeometry(width, height), material);
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      studio.add(panel);
    }
    const generator = new PMREMGenerator(gl);
    const map = generator.fromScene(studio, 0.03, 0.1, 50, { size: 64 });
    scene.environment = map.texture;
    scene.environmentIntensity = 0.55;

    generator.dispose();
    studio.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      o.material.dispose();
    });
    return () => {
      scene.environment = null;
      map.dispose();
    };
  }, [gl, scene]);

  return null;
}
