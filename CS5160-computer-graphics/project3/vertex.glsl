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
