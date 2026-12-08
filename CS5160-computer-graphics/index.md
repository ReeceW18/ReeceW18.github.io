# CS5160 Computer Graphics Portfolio

This is a portfolio for my Fall 2026 CS5160 Computer Graphics course. Code files can be found on [GitHub](https://github.com/ReeceW18/ReeceW18.github.io/tree/main/CS5160-computer-graphics/).

## Project 1 - Interactive Experience

<video controls preload="metadata" playsinline poster="/CS5160-computer-graphics/project1/assets/demo_thumbnail.png" width="100%" style="max-width: 800px; height: auto; background-color: #000;">
  <source src="/CS5160-computer-graphics/project1/assets/demo.mp4" type="video/mp4">
</video>

This project involved implementation of our in class topics to perform basic from scratch rendering. Including: 
- 3D object representation
- pinhole projection
- z-buffer
- line rasterization
- triangle rasterization (barycentric coordinates, signed area)

See:

- [Interactive experience](project1/)
- [Documentation](project1/Documentation.md)
- [Source code](https://github.com/ReeceW18/ReeceW18.github.io/tree/main/CS5160-computer-graphics/project1/index.html)

## Project 2 - Cube World

<video controls preload="metadata" playsinline poster="/CS5160-computer-graphics/project2/assets/procedural-size-500.png" width="100%" style="max-width: 800px; height: auto; background-color: #000;">
  <source src="/CS5160-computer-graphics/project2/assets/cs5160-project2-demo.webm" type="video/webm">
</video> 

This project involved implementation of our in class topics to render using the GPU with WebGL, exploring graphics basics including: 
- GPU shader programming pipeline 
  - write vertex and fragment shaders
  - allow gpu to handle rasterization
  - pass data to shaders
- Chained 3D transformations using matrices through spaces: object > world > view > projection
- bezier curves
- image sampling

See:

- [Interactive experience](project2/)
- [Documentation](project2/Documentation.md)
- [Source code](https://github.com/ReeceW18/ReeceW18.github.io/tree/main/CS5160-computer-graphics/project2/index.html)

## Project 3 - Festival of Color and Lights

<video controls preload="metadata" playsinline poster="/CS5160-computer-graphics/project3/assets/video-demo-thumbnail.png" width="100%" style="max-width: 800px; height: auto; background-color: #000;">
  <source src="/CS5160-computer-graphics/project3/assets/video-demo.webm" type="video/webm">
</video>

This project involved implementation of our in class topics to explore lighting and materials with WebGL 2 shaders, including:
- Phong lighting model (ambient, diffuse, and specular) with point and directional lights
- UV texture mapping
- barycentric coordinates (used for pulsing triangle effects)
- 3D model loading and normal transformations
- audio-synced lightshow mode

See:
- [Interactive experience](project3/)
- [Documentation](project3/Documentation.md)
- [Source code](https://github.com/ReeceW18/ReeceW18.github.io/tree/main/CS5160-computer-graphics/project3/index.html)
