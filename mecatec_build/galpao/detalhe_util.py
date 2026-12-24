"""Ajustes de render e gravação dos closes (usado por pecas.py)."""
import os, time, bpy; from pathlib import Path
def leve(sc, spp):
    c = sc.cycles; c.samples = spp; c.adaptive_threshold = .05; c.adaptive_min_samples = 8; c.max_bounces = 7; c.diffuse_bounces = 1; c.glossy_bounces = 4; c.transmission_bounces = 6; c.transparent_max_bounces = 6; c.sample_clamp_indirect = 4; c.seed = 3; c.use_animated_seed = False; sc.render.use_persistent_data = True; c.denoising_prefilter = 'FAST'; c.denoising_quality = 'BALANCED'
def grava(sc, arq, w, h):
    r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; i = r.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'IMAGE'
    i.file_format = 'OPEN_EXR'; i.color_depth = '16'; i.exr_codec = 'DWAA' if 'DWAA' in i.bl_rna.properties['exr_codec'].enum_items else 'ZIP'; r.filepath = str(arq) + '.tmp.exr'; t = time.time(); bpy.ops.render.render(write_still=True); os.replace(str(arq) + '.tmp.exr', arq); print('>>', Path(arq).parent.name, Path(arq).stem, round(time.time() - t, 1), flush=True)
