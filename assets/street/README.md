# Street

Use Street.glb in a viewer or game engine. It contains one skinned mesh, two material sections, 5,602 triangles and 48 bones in the A-pose. Coordinates are in metres with +Y up. The file has no animation clips or external texture dependencies. Use a shader that reads COLOR_0 for the outfit and skin colors.

Edit Street.blend in Blender. It has a single scene with the rig and the combined character. The original Street-Beanie-Navy.blend one folder up keeps the clothing separate for editing.

## Re-export on Windows

Save Street.blend and double-click Export.bat. The script starts Blender in the background, exports the rest pose, packs the weights, and checks a fresh import before replacing Street.glb. It expects Blender in the default Steam folder or on PATH. It was tested with Blender 5.3.1.

The exporter is for this 48-bone base model. It excludes animations. To export motion, use Blender's glTF export dialog with animation, skinning, and vertex colors enabled.

The GLB uses standard glTF normalized 16-bit skin weights. Each vertex has at most four influences. No compression extension is required.

See CC0.txt for the dedication.
