"""Prepara os modelos 3D gerados por IA para o app.

Roda dentro do Blender, sem janela:
    blender -b -P tools/arte/preparar.py -- --raiz <pasta do projeto> [--entrada arte/bruto]

Para cada corpo-base em <entrada>/corpo-<base>.glb:
  1. junta as malhas, remove esqueleto/animação, deixa em pé, com os pés no chão,
     centralizado e com a altura padrão do app;
  2. para cada peça <entrada>/<id-da-peça>.glb do catálogo, encaixa a peça no corpo
     (tronco, pernas, pés ou cabeça, conforme o slot), espelha o tênis para formar o par;
  3. reduz polígonos e texturas e exporta para assets/modelos/<base>/;
  4. gera uma prévia em PNG (arte/previa/<base>.png) e o registro usado pelo app
     (src/modules/avatar/modelos/registro.ts).

Ajustes finos por base/peça ficam em arte/encaixe.json.
"""

import json
import math
import os
import re
import shutil
import sys

import bpy
from mathutils import Matrix, Vector

# ---------------------------------------------------------------- argumentos

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    if name in argv:
        return argv[argv.index(name) + 1]
    return default


RAIZ = os.path.abspath(arg("--raiz", os.getcwd()))
ENTRADA = os.path.join(RAIZ, arg("--entrada", "arte/bruto"))
SAIDA = os.path.join(RAIZ, "assets", "modelos")
PREVIA = os.path.join(RAIZ, "arte", "previa")
REGISTRO = os.path.join(RAIZ, "src", "modules", "avatar", "modelos", "registro.ts")
CATALOGO = os.path.join(RAIZ, "src", "modules", "catalog", "data.ts")
ENCAIXE = os.path.join(RAIZ, "arte", "encaixe.json")

PADRAO = {
    # altura do personagem no app (unidades do three.js); o pedestal tem raio ~1.4
    "altura": 3.7,
    # faixas de altura (fração da altura total) usadas para medir o corpo
    "faixas": {
        # proporção de figura fashion (cabeça ~1/7 da altura), como nas referências
        "cabeca": [0.84, 1.0],
        "tronco": [0.53, 0.8],
        # a cintura da calça sobe um pouco por baixo da jaqueta (evita fresta)
        "pernas": [0.05, 0.58],
        # as pernas são medidas abaixo da altura das mãos (pose em A), depois a calça é esticada até o quadril
        "pernas_medida": [0.1, 0.33],
        # mãos = pontos além desta fração da largura máxima do corpo (ficam sempre visíveis)
        "maos": 0.82,
        "pes": [0.0, 0.06],
        "olhos": 0.91,
    },
    # folgas: quanto a peça fica maior que a parte do corpo que ela cobre
    "folga": {"superior": 1.08, "inferior": 1.06, "calcado": 1.7, "bone": 1.1, "oculos": 1.04},
    # orçamento para rodar bem no celular
    "triangulos": {"corpo": 25000, "peca": 8000},
    "textura": {"corpo": 1024, "peca": 512},
    "bases": {},
    "itens": {},
}


def log(*a):
    print("[arte]", *a, flush=True)


def carregar_config():
    cfg = json.loads(json.dumps(PADRAO))
    if os.path.exists(ENCAIXE):
        with open(ENCAIXE, encoding="utf-8") as f:
            user = json.load(f)
        for k, v in user.items():
            if isinstance(v, dict) and isinstance(cfg.get(k), dict):
                cfg[k].update(v)
            else:
                cfg[k] = v
    return cfg


def ler_catalogo():
    """Lê id, slot e tipo de acessório das peças direto do catálogo TypeScript."""
    with open(CATALOGO, encoding="utf-8") as f:
        src = f.read()
    itens = {}
    for linha in src.splitlines():
        m = re.search(r"id: '([^']+)'.*?slot: '([^']+)'", linha)
        if not m:
            continue
        acc = re.search(r"accessory: '([^']+)'", linha)
        itens[m.group(1)] = {"slot": m.group(2), "acessorio": acc.group(1) if acc else None}
    return itens


# ---------------------------------------------------------------- utilidades do Blender


def limpar_cena():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def importar(caminho, nome):
    """Importa um GLB e devolve um único objeto de malha, com as transformações aplicadas."""
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=caminho)
    novos = [o for o in bpy.data.objects if o not in antes]
    malhas = [o for o in novos if o.type == "MESH"]
    if not malhas:
        raise RuntimeError(f"{os.path.basename(caminho)} não tem malha 3D")
    for o in malhas:
        for mod in list(o.modifiers):
            o.modifiers.remove(mod)
        if o.data.shape_keys:
            o.shape_key_clear()
        o.data = o.data.copy()
        o.data.transform(o.matrix_world)
        o.parent = None
        o.matrix_world = Matrix.Identity(4)
    for o in novos:
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in malhas:
        o.select_set(True)
    bpy.context.view_layer.objects.active = malhas[0]
    if len(malhas) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = nome
    obj.data.name = nome
    return obj


def vertices(obj):
    n = len(obj.data.vertices)
    co = [0.0] * (n * 3)
    obj.data.vertices.foreach_get("co", co)
    return [Vector(co[i : i + 3]) for i in range(0, n * 3, 3)]


def caixa(pontos):
    if not pontos:
        return None
    mn = Vector((min(p.x for p in pontos), min(p.y for p in pontos), min(p.z for p in pontos)))
    mx = Vector((max(p.x for p in pontos), max(p.y for p in pontos), max(p.z for p in pontos)))
    return mn, mx


def transformar(obj, m):
    obj.data.transform(m)
    obj.data.update()


def girar_z(obj, graus):
    if graus:
        transformar(obj, Matrix.Rotation(math.radians(graus), 4, "Z"))


def faixa(pontos, altura, a, b, filtro=None):
    sel = [p for p in pontos if a * altura <= p.z <= b * altura and (filtro is None or filtro(p))]
    return caixa(sel)


def reduzir(obj, alvo):
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    if tris <= alvo:
        return tris
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new("reduzir", "DECIMATE")
    mod.ratio = max(0.02, alvo / tris)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


def reduzir_texturas(obj, lado):
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        for node in mat.node_tree.nodes:
            img = getattr(node, "image", None)
            if img and img.size[0] > lado:
                h = max(1, round(img.size[1] * lado / img.size[0]))
                img.scale(lado, h)


def exportar(obj, caminho):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=caminho,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_image_format="JPEG",
        export_jpeg_quality=88,
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
    )


# ---------------------------------------------------------------- corpo


def normalizar_corpo(obj, cfg, base_cfg):
    girar_z(obj, base_cfg.get("girar", 0))
    mn, mx = caixa(vertices(obj))
    escala = cfg["altura"] / (mx.z - mn.z)
    centro = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    transformar(obj, Matrix.Scale(escala, 4) @ Matrix.Translation(-centro))


def medir_corpo(obj, cfg, faixas):
    h = cfg["altura"]
    pts = vertices(obj)
    med = {}
    for parte in ("cabeca", "tronco"):
        a, b = faixas[parte]
        med[parte] = faixa(pts, h, a, b)
    a, b = faixas["pernas_medida"]
    pmn, pmx = faixa(pts, h, a, b)
    a, b = faixas["pernas"]
    med["pernas"] = (Vector((pmn.x, pmn.y, a * h)), Vector((pmx.x, pmx.y, b * h)))
    # pulso: ponto mais alto das mãos; a peça de cima vai do pescoço até ele (mangas longas)
    largura = max(abs(p.x) for p in pts)
    maos = [p for p in pts if abs(p.x) > faixas["maos"] * largura]
    pulso = max((p.z for p in maos), default=faixas["tronco"][0] * h)
    pulso = min(pulso, faixas["tronco"][0] * h)
    topo = faixas["tronco"][1] * h
    smn, smx = faixa(pts, h, pulso / h, faixas["tronco"][1])
    # o punho desce um pouco além do pulso para cobri-lo
    med["superior"] = (Vector((smn.x, med["tronco"][0].y, pulso - 0.03 * h)), Vector((smx.x, med["tronco"][1].y, topo)))
    a, b = faixas["pes"]
    med["pe_dir"] = faixa(pts, h, a, b, lambda p: p.x < 0)  # direita do personagem = -x (ele olha para -y)
    med["pe_esq"] = faixa(pts, h, a, b, lambda p: p.x >= 0)
    med["olhos_z"] = faixas["olhos"] * h
    return med


def dividir_corpo(obj, cfg, faixas):
    """Separa o corpo em objetos por região; o app esconde a região coberta por uma peça equipada.

    corpo_calcado (pés), corpo_inferior (pernas/quadril), corpo_superior (tronco/braços) e
    corpo_cabeca (cabeça, pescoço e mãos, sempre visíveis).
    """
    h = cfg["altura"]
    pes_topo = faixas["pes"][1] * h
    quadril = faixas["tronco"][0] * h
    pescoco = faixas["tronco"][1] * h
    largura = max(abs(v.co.x) for v in obj.data.vertices)
    limite_maos = faixas["maos"] * largura
    # meia-largura das pernas: abaixo do quadril, o que estiver mais para fora é braço, não perna
    a, b = faixas["pernas_medida"]
    perna_x = max((abs(v.co.x) for v in obj.data.vertices if a * h <= v.co.z <= b * h), default=largura) * 1.1

    def regiao(c):
        if c.z < pes_topo:
            return "calcado"
        if abs(c.x) > limite_maos:
            return "cabeca"
        if c.z < quadril:
            return "superior" if abs(c.x) > perna_x else "inferior"
        if c.z < pescoco:
            return "superior"
        return "cabeca"

    import bmesh

    partes = {}
    for nome in ("calcado", "inferior", "superior", "cabeca"):
        me = obj.data.copy()
        bm = bmesh.new()
        bm.from_mesh(me)
        fora = [f for f in bm.faces if regiao(f.calc_center_median()) != nome]
        if len(fora) == len(bm.faces):
            bm.free()
            bpy.data.meshes.remove(me)
            continue
        bmesh.ops.delete(bm, geom=fora, context="FACES")
        bm.to_mesh(me)
        bm.free()
        novo = bpy.data.objects.new("corpo_" + nome, me)
        bpy.context.collection.objects.link(novo)
        partes[nome] = novo
    bpy.data.objects.remove(obj, do_unlink=True)
    return partes


def exportar_varios(objs, caminho):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=caminho,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_image_format="JPEG",
        export_jpeg_quality=88,
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
    )


# ---------------------------------------------------------------- peças


def encaixar_caixa(obj, alvo_mn, alvo_mx, alinhar="topo"):
    """Escala por eixo e posiciona a peça para ocupar a caixa-alvo."""
    mn, mx = caixa(vertices(obj))
    tam = mx - mn
    alvo = alvo_mx - alvo_mn
    s = Vector((alvo.x / tam.x, alvo.y / tam.y, alvo.z / tam.z))
    transformar(obj, Matrix.Diagonal((s.x, s.y, s.z, 1)) @ Matrix.Translation(-(mn + mx) / 2))
    mn, mx = caixa(vertices(obj))
    destino = (alvo_mn + alvo_mx) / 2
    atual = (mn + mx) / 2
    transformar(obj, Matrix.Translation(destino - atual))


def encaixar_uniforme(obj, largura_alvo, centro_xy, z_base=None, z_topo=None, frente_y=None):
    mn, mx = caixa(vertices(obj))
    s = largura_alvo / (mx.x - mn.x)
    transformar(obj, Matrix.Scale(s, 4))
    mn, mx = caixa(vertices(obj))
    dx = centro_xy[0] - (mn.x + mx.x) / 2
    dy = centro_xy[1] - (mn.y + mx.y) / 2
    if frente_y is not None:
        dy = frente_y - mn.y
    dz = 0.0
    if z_base is not None:
        dz = z_base - mn.z
    elif z_topo is not None:
        dz = z_topo - mx.z
    transformar(obj, Matrix.Translation(Vector((dx, dy, dz))))


def com_folga(mn, mx, fx, fy, fz=1.0):
    c = (mn + mx) / 2
    meio = (mx - mn) / 2
    meio = Vector((meio.x * fx, meio.y * fy, meio.z * fz))
    return c - meio, c + meio


def preparar_tenis(obj, med, cfg, item_cfg):
    # o comprimento do tênis precisa ficar no eixo y (frente/trás)
    mn, mx = caixa(vertices(obj))
    if (mx.x - mn.x) > (mx.y - mn.y):
        girar_z(obj, 90)
    if item_cfg.get("inverter"):
        girar_z(obj, 180)
    pe = med["pe_dir"]
    if pe is None:
        raise RuntimeError("não encontrei os pés do corpo-base (ajuste faixas.pes)")
    pmn, pmx = pe
    comp_pe = max(pmx.y - pmn.y, (pmx.x - pmn.x) * 1.6)
    mn, mx = caixa(vertices(obj))
    s = comp_pe * cfg["folga"]["calcado"] / (mx.y - mn.y)
    transformar(obj, Matrix.Scale(s, 4))
    mn, mx = caixa(vertices(obj))
    alvo = Vector(((pmn.x + pmx.x) / 2, (pmn.y + pmx.y) / 2, 0))
    transformar(obj, Matrix.Translation(Vector((alvo.x - (mn.x + mx.x) / 2, alvo.y - (mn.y + mx.y) / 2, -mn.z))))
    # par: espelha no eixo x
    me = obj.data.copy()
    me.transform(Matrix.Diagonal((-1, 1, 1, 1)))
    me.flip_normals()
    outro = bpy.data.objects.new(obj.name + "_esq", me)
    bpy.context.collection.objects.link(outro)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    outro.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def preparar_peca(obj, info, med, cfg, item_cfg):
    girar_z(obj, item_cfg.get("girar", 0))
    slot = info["slot"]
    f = cfg["folga"]
    if slot == "superior":
        mn, mx = med["superior"]
        a, b = com_folga(mn, mx, f["superior"], f["superior"], 1.0)
        encaixar_caixa(obj, a, b)
    elif slot == "inferior":
        mn, mx = med["pernas"]
        a, b = com_folga(mn, mx, f["inferior"], f["inferior"], 1.0)
        encaixar_caixa(obj, a, b)
    elif slot == "calcado":
        obj = preparar_tenis(obj, med, cfg, item_cfg)
    elif slot == "acessorio" and info["acessorio"] == "bone":
        mn, mx = med["cabeca"]
        encaixar_uniforme(obj, (mx.x - mn.x) * f["bone"], ((mn.x + mx.x) / 2, (mn.y + mx.y) / 2), z_topo=mx.z + 0.04 * cfg["altura"])
    elif slot == "acessorio" and info["acessorio"] == "oculos":
        mn, mx = med["cabeca"]
        encaixar_uniforme(obj, (mx.x - mn.x) * f["oculos"], ((mn.x + mx.x) / 2, 0), frente_y=mn.y - 0.02)
        omn, omx = caixa(vertices(obj))
        transformar(obj, Matrix.Translation(Vector((0, 0, med["olhos_z"] - (omn.z + omx.z) / 2))))
    else:
        raise RuntimeError(f"slot {slot} sem regra de encaixe")

    aj = item_cfg.get("ajuste", {})
    if aj:
        e = aj.get("escala", 1)
        mn, mx = caixa(vertices(obj))
        piv = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
        transformar(obj, Matrix.Translation(piv) @ Matrix.Scale(e, 4) @ Matrix.Translation(-piv))
        transformar(obj, Matrix.Translation(Vector((aj.get("x", 0), aj.get("y", 0), aj.get("z", 0)))))
    return obj


# ---------------------------------------------------------------- prévia


def renderizar_previa(base, arquivos, slots, destino):
    limpar_cena()
    for caminho in arquivos:
        bpy.ops.import_scene.gltf(filepath=caminho)
    for o in bpy.context.scene.objects:
        if any(o.name.startswith("corpo_" + s) for s in slots):
            o.hide_render = True
            for filho in o.children_recursive:
                filho.hide_render = True
    cena = bpy.context.scene
    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 70
    cam = bpy.data.objects.new("cam", cam_data)
    cena.collection.objects.link(cam)
    alvo = Vector((0, 0, 1.85))
    pos = Vector((-5.5, -12.0, 3.2))
    cam.location = pos
    cam.rotation_euler = (alvo - pos).to_track_quat("-Z", "Y").to_euler()
    cena.camera = cam
    cena.render.engine = "BLENDER_WORKBENCH"
    cena.display.shading.light = "STUDIO"
    cena.display.shading.color_type = "TEXTURE"
    cena.display.shading.show_cavity = True
    cena.render.resolution_x = 700
    cena.render.resolution_y = 900
    cena.render.film_transparent = True
    cena.render.image_settings.color_mode = "RGBA"
    cena.render.filepath = destino
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- registro do app


def escrever_registro(gerados):
    linhas = [
        "// ARQUIVO GERADO por tools/arte/preparar.py (npm run arte). Não edite à mão.",
        "// Modelos 3D prontos por modelo-base: corpo + peças já encaixadas nele.",
        *(["/* eslint-disable @typescript-eslint/no-require-imports */"] if gerados else []),
        "",
        "export interface ModelosDaBase {",
        "  corpo: number;",
        "  itens: Record<string, number>;",
        "}",
        "",
        "export const MODELOS: Record<string, ModelosDaBase> = {",
    ]
    for base in sorted(gerados):
        linhas.append(f"  '{base}': {{")
        linhas.append(f"    corpo: require('../../../../assets/modelos/{base}/corpo.glb'),")
        linhas.append("    itens: {")
        for item in sorted(gerados[base]):
            linhas.append(f"      '{item}': require('../../../../assets/modelos/{base}/{item}.glb'),")
        linhas.append("    },")
        linhas.append("  },")
    linhas.append("};")
    os.makedirs(os.path.dirname(REGISTRO), exist_ok=True)
    with open(REGISTRO, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(linhas) + "\n")


# ---------------------------------------------------------------- principal


def main():
    cfg = carregar_config()
    catalogo = ler_catalogo()
    if not os.path.isdir(ENTRADA):
        os.makedirs(ENTRADA)
    brutos = {os.path.splitext(n)[0]: os.path.join(ENTRADA, n) for n in os.listdir(ENTRADA) if n.lower().endswith(".glb")}
    bases = sorted(k[len("corpo-") :] for k in brutos if k.startswith("corpo-"))
    desconhecidos = [k for k in brutos if not k.startswith("corpo-") and k not in catalogo]
    for k in desconhecidos:
        log(f"AVISO: {k}.glb não corresponde a nenhuma peça do catálogo (nome do arquivo = id da peça)")

    # a pasta de saída é toda gerada por este script
    if os.path.isdir(SAIDA):
        shutil.rmtree(SAIDA)
    gerados = {}
    problemas = []

    for base in bases:
        base_cfg = cfg["bases"].get(base, {})
        faixas = dict(cfg["faixas"], **base_cfg.get("faixas", {}))
        log(f"== {base}: corpo")
        limpar_cena()
        corpo = importar(brutos["corpo-" + base], "corpo")
        normalizar_corpo(corpo, cfg, base_cfg)
        med = medir_corpo(corpo, cfg, faixas)
        tris = reduzir(corpo, cfg["triangulos"]["corpo"])
        reduzir_texturas(corpo, cfg["textura"]["corpo"])
        partes = dividir_corpo(corpo, cfg, faixas)
        destino = os.path.join(SAIDA, base, "corpo.glb")
        exportar_varios(list(partes.values()), destino)
        log(f"   regiões do corpo: {', '.join(sorted(partes))}")
        log(f"   corpo: {tris} triângulos")
        arquivos = [destino]
        gerados[base] = []

        for item_id, info in catalogo.items():
            if item_id not in brutos:
                continue
            item_cfg = dict(cfg["itens"].get(item_id, {}))
            item_cfg.update(item_cfg.pop(base, {}) if isinstance(item_cfg.get(base), dict) else {})
            try:
                limpar_cena()
                peca = importar(brutos[item_id], item_id)
                peca = preparar_peca(peca, info, med, cfg, item_cfg)
                tris = reduzir(peca, cfg["triangulos"]["peca"])
                reduzir_texturas(peca, cfg["textura"]["peca"])
                destino = os.path.join(SAIDA, base, item_id + ".glb")
                exportar(peca, destino)
                arquivos.append(destino)
                gerados[base].append(item_id)
                log(f"   {item_id} ({info['slot']}): {tris} triângulos")
            except Exception as e:  # noqa: BLE001 - segue com as outras peças
                problemas.append(f"{base}/{item_id}: {e}")
                log(f"   ERRO em {item_id}: {e}")

        try:
            previa = os.path.join(PREVIA, base + ".png")
            slots = sorted({catalogo[i]["slot"] for i in gerados[base]})
            renderizar_previa(base, arquivos, slots, previa)
            log(f"   prévia: {os.path.relpath(previa, RAIZ)}")
        except Exception as e:  # noqa: BLE001
            log(f"   prévia não gerada: {e}")

    sem_corpo = [k for k in brutos if k in catalogo]
    if sem_corpo and not bases:
        log("AVISO: há peças em arte/bruto mas nenhum corpo-base (corpo-base-0X.glb); nada foi encaixado.")

    escrever_registro(gerados)
    log(f"registro: {os.path.relpath(REGISTRO, RAIZ)} ({sum(len(v) for v in gerados.values())} peças em {len(gerados)} base(s))")
    if problemas:
        log("PROBLEMAS:")
        for p in problemas:
            log("  - " + p)
        sys.exit(1)


main()
