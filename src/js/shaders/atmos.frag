varying vec3 vNormal;
varying vec3 cameraVector;

uniform float alpha;
uniform vec3 color;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 viewDirection = normalize(cameraVector);
  vec3 lightDirection = normalize(vec3(-1.0, 1.0, 1.0));

  float viewCosine = clamp(dot(normal, viewDirection), 0.0, 1.0);
  float lightCosine = dot(normal, lightDirection);
  float daylight = max(lightCosine, 0.0);

  // Rayleigh-like limb scattering plus a restrained forward Mie glow.
  float limb = pow(1.0 - viewCosine, 3.0);
  float horizonScatter = pow(1.0 - abs(lightCosine), 3.0);
  float forwardScatter = pow(max(dot(viewDirection, lightDirection), 0.0), 8.0);
  float rayleigh = 0.12 + 0.42 * daylight + 0.16 * horizonScatter;
  float mie = 0.18 * forwardScatter * daylight;
  float opacity = clamp(alpha * limb * (rayleigh + mie), 0.0, 0.45);

  vec3 scatterColor = color * (0.58 + 0.42 * daylight);
  scatterColor += vec3(0.22, 0.09, 0.025) * horizonScatter * daylight * 0.18;
  gl_FragColor = vec4(scatterColor, opacity);
}
