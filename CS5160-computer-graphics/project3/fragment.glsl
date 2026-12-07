#version 300 es
precision highp float;

// varyings interpolated from vertex shader
in vec3 vWorldPos;
in vec3 vNormal;
in vec2 vTexCoord;
in vec3 vBary;

// texture/color info
uniform sampler2D uTexture;
uniform bool uUseTexture;     // false to skip texture sampling and use fallback/base color
uniform vec3 uFallbackColor;  // used when uUseTexture is false

uniform vec3 cameraPos;

// light info
uniform vec3 uAmbient;
uniform vec3 uLightOneColor;
uniform vec3 uLightOneVector;
uniform int uLightOneType;
uniform vec3 uLightTwoColor;
uniform vec3 uLightTwoVector;
uniform int uLightTwoType;
uniform vec3 uLightThreeColor;
uniform vec3 uLightThreeVector;
uniform int uLightThreeType;

// material info
uniform float uAlpha;
uniform vec3 uSpecularColor;

// Pulse based on position in triangle modes
// 0: no pulse
// 1: pulse from vertices
// 2: pulse from edges
// 3: pulse from center
uniform int uMode;
uniform float uThreshold; // the current threshold for what to color for pulsing

out vec4 fragColor;

vec3 addDirLight(vec3 color, vec3 baseColor, vec3 intensity, vec3 lightDir) {
    vec3 L = normalize(lightDir);
    vec3 N = normalize(vNormal);
    vec3 R = reflect(-L, N);
    vec3 view = normalize(cameraPos - vWorldPos);

    float cosTheta = dot(N, L);
    float cosPhi = dot(R, view);

    vec3 diffuse = baseColor * max(0.0, cosTheta);
    vec3 specular = (cosTheta > 0.0) ? uSpecularColor * pow(max(0.0, cosPhi), uAlpha) : vec3(0.0);

    return min(color + intensity * (diffuse + specular), 1.0);
}

vec3 addPointLight(vec3 color, vec3 baseColor, vec3 intensity, vec3 lightPos) {
    vec3 L = lightPos - vWorldPos;
    float dist = length(L);
    L = normalize(L);
    float attenuation = 1.0 / (1.0 + 0.1 * dist + 0.1 * dist * dist);

    return addDirLight(color, baseColor, intensity * attenuation, L);
}

// both light types use phong diffuse+specular, but point light calculates vector
// to the light from fragment instead of raw light vector and multiplies intensity
// by an attenuation value
vec3 addLight(vec3 color, vec3 baseColor, vec3 intensity, vec3 lightPos, int type) {
    if (type == 0) { return addDirLight(color, baseColor, intensity, lightPos); }
    else { return addPointLight(color, baseColor, intensity, lightPos); }
}

void main() {
    vec3 baseColor = uUseTexture ? texture(uTexture, vTexCoord).rgb : uFallbackColor;

    // lighting is simple additive
    vec3 ambient = baseColor * uAmbient;
    vec3 color = ambient;
    color = addLight(color, baseColor, uLightOneColor, uLightOneVector, uLightOneType);
    color = addLight(color, baseColor, uLightTwoColor, uLightTwoVector, uLightTwoType);
    color = addLight(color, baseColor, uLightThreeColor, uLightThreeVector, uLightThreeType);

    // pulse effects, move before light code and change color->baseColor for
    // pulse color to be colored based off lighting
    if (uThreshold > 0.0) {
        if (uMode == 1) {
            float threshold = 1.0 - 0.2 * uThreshold;
            if (vBary.x > threshold || vBary.y > threshold || vBary.z > threshold) {
                color = vec3(0.97, 0.66, 0.2);
            }
        }
        if (uMode == 2) {
            float threshold = 0.2 * uThreshold;
            float minBary = min(min(vBary.x, vBary.y), vBary.z);
            // use slight offset to prevent floating point error showing pulse color when threshold = 0
            if (minBary+0.1 < threshold) {
                color = vec3(0.97, 0.66, 0.2);
            }
        }
        if (uMode == 3) {
            float threshold = 0.334 - 0.2 * uThreshold;
            if (vBary.x > threshold && vBary.y > threshold && vBary.z > threshold) {
                color = vec3(0.97, 0.66, 0.2);
            }
        }
    }

    fragColor = vec4(color, 1.0);
}
