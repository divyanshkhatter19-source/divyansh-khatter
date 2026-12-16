// Morning haze between the palace and the words. It keeps the text column calm enough to read.
uniform vec3 uColor;
uniform float uStrength;
uniform float uPortrait;
uniform float uHeader;
// Right edge of the text column, as a share of the screen.
uniform float uColumn;
varying vec2 vScreen;

void main() {
  float side = 1.0 - smoothstep(uColumn - 0.1, uColumn + 0.26, vScreen.x);
  float low = 1.0 - smoothstep(0.34, 0.66, vScreen.y);
  float text = mix(side, low, uPortrait) * uStrength;
  float header = smoothstep(1.0 - uHeader, 1.0, vScreen.y) * 0.6;
  gl_FragColor = vec4(uColor, max(text, header));
}
