"""Rebuild Street.glb from the adjacent export scene using Blender 5.3."""
from pathlib import Path
import json
import struct
import tempfile
import bpy
import numpy as np

root = Path(bpy.data.filepath).parent
target = root / 'Street.glb'
rig = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
rig.data.pose_position = 'REST'
with tempfile.TemporaryDirectory(dir=root) as tmp:
    path = Path(tmp) / 'Street.glb'
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format='GLB', export_yup=True,
        export_animations=False, export_skins=True, export_vertex_color='ACTIVE')
    raw = path.read_bytes()
    size = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20+size])
    binary = raw[28+size:]
    assert len(doc['skins']) == 1 and len(doc['skins'][0]['joints']) == 48
    assert len(doc['meshes']) == 1 and not doc.get('animations')
    views = doc['bufferViews']
    chunks = [binary[v.get('byteOffset', 0):v.get('byteOffset', 0)+v['byteLength']] for v in views]
    for prim in doc['meshes'][0]['primitives']:
        attrs = prim['attributes']
        assert 'COLOR_0' in attrs and 'WEIGHTS_1' not in attrs
        acc = doc['accessors'][attrs['WEIGHTS_0']]
        i = acc['bufferView']
        assert acc['componentType'] == 5126 and not acc.get('byteOffset')
        assert len(chunks[i]) == acc['count']*16 and 'byteStride' not in views[i]
        # Store four normalized unsigned shorts. Assign rounding residual to the largest weight.
        w = np.frombuffer(chunks[i], dtype='<f4').reshape(-1,4)
        assert np.allclose(w.sum(axis=1), 1) and np.all(w >= 0)
        q = np.rint(w.astype(float)*65535).astype(int)
        q[np.arange(len(q)), w.argmax(axis=1)] += 65535 - q.sum(axis=1)
        assert q.min() >= 0 and q.max() <= 65535 and abs(q/65535-w).max() < .00004
        chunks[i] = q.astype('<u2').tobytes()
        acc.update(componentType=5123, normalized=True)

    data = bytearray()
    for view, chunk in zip(views, chunks):
        view.update(byteOffset=len(data), byteLength=len(chunk))
        data.extend(chunk)
        data.extend(bytes(-len(data) % 4))
    doc['buffers'][0]['byteLength'] = len(data)
    doc['asset']['copyright'] = 'CC0-1.0'
    meta = json.dumps(doc, separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    header = struct.pack('<4sIII4s', b'glTF', 2, 28+len(meta)+len(data), len(meta), b'JSON')
    path.write_bytes(header + meta + struct.pack('<I4s', len(data), b'BIN') + data)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path), disable_bone_shape=True)
    scene = bpy.context.scene
    avatar, = [o for o in scene.objects if o.type == 'MESH']
    assert len(avatar.find_armature().data.bones) == 48
    assert len(avatar.data.color_attributes) and len(avatar.data.materials) == 2
    for v in avatar.data.vertices:
        assert 1 <= len(v.groups) <= 4 and abs(sum(g.weight for g in v.groups)-1) < .00001
    print('Verified', len(avatar.data.polygons), 'triangles,', path.stat().st_size, 'bytes')
    path.replace(target)

