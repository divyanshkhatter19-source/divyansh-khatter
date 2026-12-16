uniform float uTime;
uniform float uOpen;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 p = position;
  float loose = 1.0 - uv.y * 0.75;
  p.z += (sin(uv.x * 9.0 + uTime * 1.3) * 0.12 + sin(uv.x * 21.0 - uTime * 0.9) * 0.04) * loose;
  p.z -= uOpen * loose * 1.6;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
