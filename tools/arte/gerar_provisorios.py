"""Gera modelos provisórios "como se viessem da IA" para testar a esteira.

    blender -b -P tools/arte/gerar_provisorios.py -- --saida arte/exemplo

De propósito, cada arquivo vem numa escala diferente, fora do chão e o tênis
deitado no eixo errado, como costuma acontecer com modelos gerados por IA.
Não são a arte final: servem só para provar que preparar.py e o app funcionam.
"""

import math
import os
import sys

import bpy
from mathutils import Matrix

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
SAIDA = os.path.abspath(argv[argv.index("--saida") + 1] if "--saida" in argv else "arte/exemplo")


def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(nome, cor, rugosidade=0.6):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    r, g, b = (int(cor[i : i + 2], 16) / 255 for i in (1, 3, 5))
    bsdf.inputs["Base Color"].default_value = (r**2.2, g**2.2, b**2.2, 1)
    bsdf.inputs["Roughness"].default_value = rugosidade
    return m


def suavizar(obj, niveis=2):
    mod = obj.modifiers.new("sub", "SUBSURF")
    mod.levels = niveis
    mod.render_levels = niveis
    for p in obj.data.polygons:
        p.use_smooth = True


def cubo(nome, tam, pos, mat, niveis=2, chanfro=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = bpy.context.active_object
    o.name = nome
    o.scale = tam
    bpy.ops.object.transform_apply(scale=True)
    if chanfro:
        b = o.modifiers.new("chanfro", "BEVEL")
        b.width = chanfro
        b.segments = 3
    suavizar(o, niveis)
    o.data.materials.append(mat)
    return o


def esfera(nome, raio, pos, mat, escala=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=raio, location=pos, segments=32, ring_count=16)
    o = bpy.context.active_object
    o.name = nome
    o.scale = escala
    bpy.ops.object.transform_apply(scale=True)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(mat)
    return o


def cilindro(nome, raio, comp, pos, rot, mat):
    bpy.ops.mesh.primitive_cylinder_add(radius=raio, depth=comp, location=pos, rotation=rot, vertices=24)
    o = bpy.context.active_object
    o.name = nome
    suavizar(o, 1)
    o.data.materials.append(mat)
    return o


def exportar(nome, escala=1.0, deslocar=(0, 0, 0), girar_z=0.0):
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    raiz = bpy.data.objects.new("raiz", None)
    bpy.context.scene.collection.objects.link(raiz)
    for o in objs:
        o.parent = raiz
    raiz.matrix_world = Matrix.Translation(deslocar) @ Matrix.Rotation(math.radians(girar_z), 4, "Z") @ Matrix.Scale(escala, 4)
    os.makedirs(SAIDA, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, nome + ".glb"), export_format="GLB", export_apply=True)
    print("[provisorio]", nome, flush=True)


# A frente do personagem é -y no Blender (+z no glTF/three.js).

# ---- corpo-base-02: proporção de figura fashion (cabeça ~1/7), roupa base cinza, pose em A leve
limpar()
pele = material("pele", "#C98E6B", 0.55)
base = material("base", "#C9C4D1", 0.7)
cabelo = material("cabelo", "#3B2E5A", 0.6)
olho = material("olho", "#2A2140", 0.2)
A = math.radians(15)
esfera("cabeca", 0.27, (0, 0, 3.4), pele, (1.0, 0.95, 1.12))
esfera("cabelo", 0.29, (0, 0.03, 3.47), cabelo, (1.04, 1.0, 1.0))
for s in (-1, 1):
    esfera(f"olho{s}", 0.035, (s * 0.09, -0.25, 3.38), olho, (1, 0.5, 1.2))
cilindro("pescoco", 0.07, 0.3, (0, 0, 3.05), (0, 0, 0), pele)
cubo("tronco", (0.72, 0.4, 0.95), (0, 0, 2.45), base, chanfro=0.1)
cubo("quadril", (0.62, 0.36, 0.3), (0, 0, 1.9), base, chanfro=0.08)
for s in (-1, 1):
    ombro = (s * 0.42, 0, 2.85)
    cilindro(f"braco{s}", 0.1, 1.2, (ombro[0] + s * math.sin(A) * 0.6, 0, ombro[2] - math.cos(A) * 0.6), (0, -s * A, 0), base)
    esfera(f"mao{s}", 0.1, (ombro[0] + s * math.sin(A) * 1.27, 0, ombro[2] - math.cos(A) * 1.27), pele, (1, 0.8, 1.25))
    cilindro(f"perna{s}", 0.13, 1.7, (s * 0.18, 0, 0.98), (0, 0, 0), base)
    cubo(f"pe{s}", (0.26, 0.48, 0.14), (s * 0.18, -0.08, 0.07), base, chanfro=0.05)
exportar("corpo-base-02", escala=0.37, deslocar=(0.4, 0.2, 0.3))

# ---- jaqueta oversized (peça de cima, mesma pose, mangas bufantes até o meio da coxa)
limpar()
menta = material("menta", "#8FE3CF", 0.7)
lilas = material("lilas", "#7A5AE0", 0.6)
escuro = material("punho", "#2A2140", 0.6)
A = math.radians(15)
cubo("corpo", (0.9, 0.55, 1.0), (0, 0, 0), menta, chanfro=0.15)
cubo("barra", (0.93, 0.58, 0.1), (0, 0, -0.46), lilas, chanfro=0.04)
for s in (-1, 1):
    ombro = (s * 0.45, 0, 0.42)
    cilindro(f"manga{s}", 0.19, 1.08, (ombro[0] + s * math.sin(A) * 0.55, 0, ombro[2] - math.cos(A) * 0.55), (0, -s * A, 0), menta)
    cilindro(f"punho{s}", 0.12, 0.16, (ombro[0] + s * math.sin(A) * 1.13, 0, ombro[2] - math.cos(A) * 1.13), (0, -s * A, 0), escuro)
cilindro("gola", 0.17, 0.16, (0, 0, 0.53), (0, 0, 0), lilas)
esfera("botton", 0.06, (-0.22, -0.28, 0.22), lilas, (1, 0.3, 1))
exportar("urb-moletom-menta", escala=2.0)

# ---- calça larga
limpar()
lavanda = material("lavanda", "#C9B8F5", 0.75)
claro = material("lavanda_claro", "#E4DAFB", 0.75)
cubo("quadril", (0.74, 0.46, 0.34), (0, 0, 1.6), lavanda, chanfro=0.1)
for s in (-1, 1):
    cilindro(f"perna{s}", 0.21, 1.6, (s * 0.2, 0, 0.75), (0, 0, 0), lavanda)
    cilindro(f"barra{s}", 0.235, 0.18, (s * 0.2, 0, 0.02), (0, 0, 0), claro)
    cubo(f"joelheira{s}", (0.22, 0.05, 0.36), (s * 0.2, -0.21, 0.6), claro, chanfro=0.03)
exportar("urb-cargo-lavanda", escala=1.4, deslocar=(0, 0, 2))

# ---- tênis (um pé só, comprimento no eixo x: o script tem que girar)
limpar()
coral = material("coral", "#FF8A7A", 0.45)
creme = material("creme", "#FFF6E6", 0.75)
branco = material("branco", "#FFFFFF", 0.5)
cubo("solado", (1.1, 0.62, 0.22), (0, 0, 0.11), creme, chanfro=0.06)
cubo("cabedal", (1.0, 0.56, 0.42), (-0.04, 0, 0.42), coral, chanfro=0.18)
cubo("bico", (0.32, 0.5, 0.26), (0.38, 0, 0.34), coral, chanfro=0.1)
cubo("listra", (0.6, 0.58, 0.06), (0, 0, 0.36), branco)
for x in (0.05, 0.2):
    cubo(f"cadarco{x}", (0.06, 0.34, 0.04), (x, 0, 0.64), branco)
exportar("urb-runner-coral", escala=0.8)

# ---- boné
limpar()
pessego = material("pessego", "#FFB38A", 0.6)
roxo = material("roxo", "#7A5AE0", 0.5)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.7, location=(0, 0, 0), segments=32, ring_count=16)
copa = bpy.context.active_object
copa.name = "copa"
import bmesh  # noqa: E402

bm = bmesh.new()
bm.from_mesh(copa.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.05], context="VERTS")
bm.to_mesh(copa.data)
bm.free()
for p in copa.data.polygons:
    p.use_smooth = True
copa.data.materials.append(pessego)
sol = copa.modifiers.new("espessura", "SOLIDIFY")
sol.thickness = 0.05
cubo("aba", (0.7, 0.55, 0.05), (0, -0.82, 0.0), pessego, chanfro=0.02)
esfera("botao", 0.08, (0, 0, 0.71), roxo)
exportar("urb-bone-pessego", escala=0.5, deslocar=(1, 1, 1))
