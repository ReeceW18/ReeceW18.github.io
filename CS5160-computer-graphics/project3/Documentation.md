# Project 3 Documentation

<video controls preload="metadata" playsinline poster="/CS5160-computer-graphics/project3/assets/video-demo-thumbnail.png" width="100%" style="max-width: 800px; height: auto; background-color: #000;">
  <source src="/CS5160-computer-graphics/project3/assets/video-demo.webm" type="video/webm">
</video>

- **Live Hosted Application**: [Link to Public Application](https://reecew18.github.io/CS5160-computer-graphics/project3/)
- **Source Code Repository**: [Link to GitHub Repository](https://github.com/ReeceW18/ReeceW18.github.io/tree/main/CS5160-computer-graphics/project3)

---

## 1. Overview & Design Planning

### 1.1 Project Overview
This project is an application that uses WebGL shaders to live render a selection of models and textures with various configurable lighting and material settings. 

The project additionally has a lightshow mode where all the parameters are dynamically changed to music.

### 1.2 Design Plans & Goals
<img src="/CS5160-computer-graphics/project3/assets/design.jpg" style="vertical-align: top; max-height: 100%; height: auto; max-width: min(700px, 100%);">

Above is my handwritten brainstorming for the project. I didn't have an exact image in mind and came to the final result with experimentation. My main interest was to create a simple rave/techno like track with scene changes synced to each instrument type. The details of the light show are covered later, but the results ended up being fairly close to what I had initially brainstormed.

---

## 2. Features & Controls

### 2.1 Interface & Controls
The controls are detailed in the information dropdown while detailed scene settings are available in the sidebar. 

There are controls to orbit and zoom the camera, quick switch model and texture, and switch between the two modes.

The detailed settings panel includes: model, texture (with a customizable base color option), ambient light intensity and color, specular color and alpha, and three configurable lights (type, color, intensity, and position/direction).

The settings panel also includes a toggle for pulse effects. The specifics of these are discussed later when discussing the fragment shader.

The settings panel also includes material presets to show off the settings I found interesting: glossy, matte, and different metals. It turns out pure metal is basically just no diffuse color with the specular color of whatever metal you want. In this project a highly reflective/polished metal doesn't look right because there are only point/directional lights, however low alpha gives a nice brushed metal appearance.

### 2.2 Lightshow
In lightshow mode, control is taken away from the user and synced with the music. The camera automatically orbits while the following parameters follow the music.
- Bass (4x a cycle): Rotate light colors
- Snare (2x a cycle): Pulse scale and the color from center effect
- Hi-hat (8x a cycle): Change the texture, and rotate the lights by 1/8 of a circle
- Measure (1x a cycle): Change the model

---

## 3. Technical Architecture & Implementation

### 3.1 UI (`index.html`)
For the UI / HTML I asked Gemini to copy over the code from previous projects in this class, then worked with it to create the sidebar UI and maintain the UI consistency and usability I wanted, such as requesting all sliders be designed the same with a textbox option.

### 3.2 Rendering Pipeline (`main.js`)
For the JavaScript I initially asked Gemini to combine my style of code in previous projects with the example code given (the professor provided example code with the majority of the graphics pipeline and such in place) to create the boilerplate. I then worked with it to handle routing the UI components that I requested. Some of the boilerplate routing isn't really reviewed at all but the algorithmic details of cycles and specifics of loading things into WebGL were carefully reviewed and tweaked by hand.

Model data is loaded from .obj files using a separate obj-loader.js file, taken from the example code we were given while the library used for some mathematical operations in the example code I had Gemini handroll for clarity.

I didn't experience any performance issues during development, but once I started hosting on GitHub Pages I started having heavy hitching when switching to teapot since it has orders of magnitude more triangles than the other models. Additionally, the bricks texture is large when downloading compared to spot's compressed texture, so models and textures are cached on load to preserve performance. Additionally, the wireframe overlay is cached on an offscreen canvas to not constantly redraw when texture changes.

#### Light show
The one place in the JavaScript where I was more hands-on was in handling the light show actions. Gemini helped me with initially setting up the looping audio file and I coded the specific interactions. It is synced by tracking the time elapsed in the audio file, this can be divided by frequency of note per measure to get discrete events or decaying threshold value can be calculated for smooth effects.

```js
function loop(currentTime) {

  ...
  
  if (level === '2' && playing) {
    // Beat envelopes (kick/hat kept as placeholders if wired to continuous effects later)
    const kickPhase = (cycleProgress * 4) % 1;
    const kick = Math.exp(-6 * kickPhase); // eslint-disable-line no-unused-vars

    const clapPhase = ((cycleProgress + 0.75) * 2) % 1;
    const clap = elapsed >= audioCycleDuration * 0.25 ? Math.exp(-8 * clapPhase) : 0;

    const hatPhase = (cycleProgress * 8) % 1;
    const hat = Math.exp(-14 * hatPhase); // eslint-disable-line no-unused-vars

    // Drive barycentric pulse and scale from the clap envelope (beats 2 & 4).
    threshold = clap;
    MODEL_TRANSFORM.scale = Array(3).fill(1 + 0.5 * threshold);

    const kickIndex = Math.floor(elapsed / (audioCycleDuration / 4));
    const hatIndex = Math.floor(elapsed / (audioCycleDuration / 8));
    const clapIndex = Math.floor((elapsed - audioCycleDuration * 0.25) / (audioCycleDuration / 2));

    const textureKeys = Object.keys(TEXTURES);
    const modelKeys = Object.keys(MODELS);

    if (cycleIndex !== lastCycle) {
      lastCycle = cycleIndex;
      // Keep Spot on Measure 1 (cycleIndex === 0), then switch models every measure.
      if (cycleIndex > 0) {
        modelIndex = cycleIndex % modelKeys.length;
        loadModel(modelKeys[modelIndex]);
      }
    }

    if (kickIndex !== lastKick) {
      lastKick = kickIndex;
      // Fires once per kick (beats 1, 2, 3, 4)
      const firstColor = LIGHTS[0].color;
      LIGHTS[0].color = LIGHTS[1].color;
      LIGHTS[1].color = LIGHTS[2].color;
      LIGHTS[2].color = firstColor;
      lightControlSyncers.forEach((sync) => sync());
    }

    if (clapIndex >= 0 && clapIndex !== lastClap) {
      lastClap = clapIndex;
      // Fires once per clap (beats 2 & 4) — intentionally left blank for future additions.
    }

    if (hatIndex !== lastHat) {
      lastHat = hatIndex;
      // Fires once per 8th-note hi-hat
      const baseAngle = (360 / 8) * (hatIndex % 8);
      LIGHTS[0].vector = circlePosition(baseAngle);
      LIGHTS[1].vector = circlePosition(baseAngle + 120);
      LIGHTS[2].vector = circlePosition(baseAngle + 240);
      lightControlSyncers.forEach((sync) => sync());

      loadTexture(textureKeys[hatIndex % textureKeys.length]);
    }
  }

  ...
  
}
```

The audio file was created using [strudel.cc](https://strudel.cc), a website where you can "code music". The code for that is below, paste it into [strudel.cc](https://strudel.cc) and you will hear the exact same music! I exported 2 cycles into a wav file which is looped with a 1 cycle fade overlap for seamless looping.

```js
$: s("[bd bd bd bd]").bank("tr909").dec(.8).gain(3).room(0.5).roomsize(7)
$: s("[- cp]*2").bank("tr909").dec(.5).gain(.8).room(0.5).roomsize(7)
$: s("hh*8").bank("9000").dec(.01).gain(.5).room(0.5).roomsize(7)
```

### 3.3 Shaders (`vertex.glsl` & `fragment.glsl`)

#### `vertex.glsl`
Vertex shader is pretty simple, calculate world position and final position with matrix transformations, pass on world position, normal, texture coordinate, barycentric coordinate, and final position to rasterizer so they can be used in the fragment shader.

The barycentric coordinates are generated from vertex ID so that it doesn't have to be manually loaded in the JS. I ran into a bit of an issue where the original example code used drawElements with triangles defined in terms of indices in the vertex array, so I had to unroll the vertex array to be drawn sequentially.

```glsl
#version 300 es

// use layout(location = x) to manually set attribute locations so can use them
// directly when loading instead of having to fetch
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aTexCoord;

// transformation matrices
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProjection;
uniform mat3 uNormalMatrix;

out vec3 vWorldPos;
out vec3 vNormal;
out vec2 vTexCoord;
out vec3 vBary;

void main() {
    vec4 worldPos = uModel * vec4(aPosition, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = uNormalMatrix * aNormal;
    vTexCoord = aTexCoord;

    // use vertexID for barycentric instead of having to load as vertex data
    int corner = gl_VertexID % 3;
    vBary = (corner == 0) ? vec3(1.0, 0.0, 0.0)
          : (corner == 1) ? vec3(0.0, 1.0, 0.0)
          :                 vec3(0.0, 0.0, 1.0);

    gl_Position = uProjection * uView * worldPos;
}
```

#### `fragment.glsl`
Fragment shader loads tons of uniforms to get all the information from user and cycle determined parameters.

The shader gets either the texture coordinate color or the solid color. Lighting is then applied to the base color additively. First a fixed ambient lighting, then lights are added with the addLight function. This function calls either addDirLight or addPointLight.

addPointLight gets the vector from the fragment to the light and calculates attenuation. Attenuation is how much the intensity of the light has dimmed by the time it reaches the fragment. According to the inverse square law this is modeled as I proportional to $1/r^2$, however this will cause artifacts with r = 0, so in graphics we typically use the formula $1/(1 + x*r + y*r^2)$. Where the term 1 is the base to prevent the denominator from being 0, $x*r$ makes the extreme close falloff more linear, which while not being photoreal is more pleasant, and $y*r^2$ is from the original formula. Finally for this fragment the point light is just a directional light but with the attenuated intensity and the directional light vector being the found vector to the light's position.

In addDirLight we normalize all our vectors to plug into the Phong diffuse+specular model we learned in class (see application of class concepts). GLSL has a built in reflect function for us, however it expects the vector pointing to the surface instead of away so we invert L. We get our angles by the dot product of the normalized vectors that make the angles. Details in application of class concepts, but cosTheta models the brightness of our diffuse coloration while cosPhi represents how close we are to looking directly down the vector of reflection from the light (where specular should be highest). Alpha determines how fast the specular falls off. We make sure that our values we multiply by stay above zero and clamp our brightness to 1.

For the pulse effects, we skip calculations completely if uThreshold is already at 0 (uThreshold should really be named pulseAmount or something but its an artifact of naming). Otherwise based on the mode we get the actual threshold from uThreshold for that effect type. Then we use a boolean expression to determine whether to color the pixel specially based on barycentric values relative to the threshold.

```glsl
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
```

---

## 4. Application of Course Concepts
<img src="/CS5160-computer-graphics/project3/assets/slides/phong-slide.png" style="vertical-align: top; max-height: 100%; height: auto; max-width: min(700px, 100%);">

In this project we use a Phong lighting model, where a diffuse color is calculated based on how much light is hitting the surface (how close the normal is to the light vector). This is added to a specular color whose intensity is proportional to how close the view vector is to the vector that the light vector would reflect around the normal. In practical graphics we additionally clamp cos to 0 to prevent unexpected results when light is behind the normal.

<img src="/CS5160-computer-graphics/project3/assets/slides/barycentric-slide.png" style="vertical-align: top; max-height: 100%; height: auto; max-width: min(700px, 100%);">
    
We've discussed barycentric coordinates in class, a coordinate that defines our space in the triangle where each number represents the proximity to one of the vertices. For the most part WebGL has handled the interpolation that uses barycentric coordinates for us, but here we manually pass barycentric coordinates to create the unusual pulsing effect.

<img src="/CS5160-computer-graphics/project3/assets/slides/uv-mapping-slide.png" style="vertical-align: top; max-height: 100%; height: auto; max-width: min(700px, 100%);">

In this project we use textures, which are applied to a model using a UV map, where every corner of a face is mapped to a particular place on the texture. In class we discussed methods of sampling and mipmaps but fortunately WebGL handles this for us!

<img src="/CS5160-computer-graphics/project2/assets/gpu-pipeline-slides.png" style="vertical-align: top; max-height: 100%; height: auto; max-width: min(700px, 100%);">
<img src="/CS5160-computer-graphics/project2/assets/transformations-slides.png" style="vertical-align: top; max-height: 100%; height: auto; max-width: min(700px, 100%);">

This project also follows the same graphics pipeline as our previous project, moving from CPU to GPU, and within the GPU going between vertex shader, rasterization, and fragment shader, with the vertex shader completing the transformations between spaces.

---

## 5. Future Work
- Interactive music editor
  - strudel backend, simple tracker with bass, snare, hh, sine (8 notes, choose a scale)
  - customize what is animated to each component of the track
  - change the samples/instruments being used
- smooth vs not smooth shading
- explore other shading models
- transparency
- upload own textures and models
- add as many lights as want
- other light types (spot light, area light, emissive material, etc)
- raytracing
- mirrors
- optimizations for quick model/texture switching

---

## 6. Credits & Resources
- Suzanne (monkey), cube, and icosphere exported from Blender
- **AI Assistance**: Gemini 4 Hydrogen in browser and Zed harness over antigravity.
- **Spot** (`spot.obj`, `spot_texture.png`): by Keenan Crane, released into the public domain.
  From [Keenan's 3D Model Repository](https://www.cs.cmu.edu/~kmcrane/Projects/ModelRepository/).
- **Utah teapot** (`teapot.obj`) and **brick texture** (`bricks.png`): from the University of Utah
  [CS 4600](https://graphics.cs.utah.edu/courses/cs4600/fall2026/?prj=4) Project 4 materials
  (Cem Yuksel). The teapot is Martin Newell's 1975 Utah teapot.
- uv-grid texture pulled from [pinterest](https://www.pinterest.com/pin/636063147361089881/)
- [strudel.cc](https://strudel.cc)

---

## 7. AI Disclosure
My main focus of this project was in handwriting the shader code to explore the lighting concepts we learned in class and in achieving my artistic goals. So the .glsl shaders are handwritten based on previous projects, example code, and application of class concepts with light AI assistance for debugging and understanding formulas. The HTML and JavaScript are largely AI generated, with various levels of review detailed above.
