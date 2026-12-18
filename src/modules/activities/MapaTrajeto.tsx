// Mapa do trajeto com blocos (tiles) de mapa e a linha por cima, sem SDK de mapas:
// projeção Web Mercator calculada aqui, imagens posicionadas e o trajeto em SVG no mesmo sistema.
// Os blocos vêm do MapTiler (estilo Pastel) com a chave EXPO_PUBLIC_MAPTILER_KEY. Sem a chave, usa o
// servidor do OpenStreetMap, que só aceita uso leve (serve para desenvolvimento).
import { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, fonts } from '@/theme';
import type { GpsPoint } from './gps/track';

const TILE = 256;
const ZOOM_MIN = 3;
const ZOOM_MAX = 18;
const MARGEM = 24;
/** Largura mínima mostrada em metros: trajetos curtos não são ampliados a ponto de exagerar o tremor do GPS. */
const MIN_SPAN_M = 150;
const MAPTILER_KEY = process.env.EXPO_PUBLIC_MAPTILER_KEY?.trim();
// Blocos de 256 px em resolução dupla (@2x) para ficarem nítidos em telas de alta densidade.
const TILE_URL = MAPTILER_KEY
  ? (z: number, x: number, y: number) => `https://api.maptiler.com/maps/pastel/256/${z}/${x}/${y}@2x.png?key=${encodeURIComponent(MAPTILER_KEY)}`
  : (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const CREDITO = MAPTILER_KEY ? '© MapTiler © OpenStreetMap' : '© OpenStreetMap';
// Identifica o app no User-Agent (política do OSM; sem dados do usuário).
const HEADERS = Platform.OS === 'web' ? undefined : { 'User-Agent': 'FitnessFashionGame/1.0' };

/** Coordenadas "de mundo" entre 0 e 1 (Web Mercator). */
function mundo(lat: number, lon: number): [number, number] {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return [(lon + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
}

export function escolherZoom(route: GpsPoint[], w: number, h: number): number {
  const pts = route.map((p) => mundo(p.lat, p.lon));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const bw = Math.max(...xs) - Math.min(...xs);
  const bh = Math.max(...ys) - Math.min(...ys);
  const lat = route[0].lat;
  for (let z = ZOOM_MAX; z > ZOOM_MIN; z--) {
    const escala = TILE * 2 ** z;
    const metrosPorPx = (156543.03 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;
    const cabe = bw * escala <= w - 2 * MARGEM && bh * escala <= h - 2 * MARGEM;
    if (cabe && (w - 2 * MARGEM) * metrosPorPx >= MIN_SPAN_M) return z;
  }
  return ZOOM_MIN;
}

export function MapaTrajeto({ route, height }: { route: GpsPoint[]; height: number }) {
  const [w, setW] = useState(0);
  const h = height;

  let conteudo = null;
  if (w > 0 && route.length > 0) {
    const z = escolherZoom(route, w, h);
    const escala = TILE * 2 ** z;
    const px = route.map((p) => {
      const [x, y] = mundo(p.lat, p.lon);
      return [x * escala, y * escala] as const;
    });
    const xs = px.map((p) => p[0]);
    const ys = px.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const ox = cx - w / 2;
    const oy = cy - h / 2;
    const n = 2 ** z;
    const tiles: { key: string; uri: string; left: number; top: number }[] = [];
    for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + w) / TILE); tx++) {
      for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + h) / TILE); ty++) {
        if (ty < 0 || ty >= n) continue;
        const wx = ((tx % n) + n) % n;
        tiles.push({ key: `${z}/${tx}/${ty}`, uri: TILE_URL(z, wx, ty), left: tx * TILE - ox, top: ty * TILE - oy });
      }
    }
    const tela = px.map(([x, y]) => [x - ox, y - oy] as const);
    const d = tela.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
    const ini = tela[0];
    const fim = tela[tela.length - 1];
    conteudo = (
      <>
        {tiles.map((t) => (
          <Image
            key={t.key}
            source={{ uri: t.uri, headers: HEADERS }}
            style={{ position: 'absolute', left: t.left, top: t.top, width: TILE, height: TILE }}
            accessibilityIgnoresInvertColors
          />
        ))}
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          {tela.length > 1 && (
            <>
              <Path d={d} fill="none" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
              <Path d={d} fill="none" stroke={colors.primary} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
              <Circle cx={ini[0]} cy={ini[1]} r={7} fill="#FFFFFF" stroke={colors.primary} strokeWidth={3} />
            </>
          )}
          <Circle cx={fim[0]} cy={fim[1]} r={8} fill={colors.primary} stroke="#FFFFFF" strokeWidth={3} />
        </Svg>
        <Text style={st.credito}>{CREDITO}</Text>
      </>
    );
  }

  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {conteudo}
    </View>
  );
}

const st = StyleSheet.create({
  credito: {
    position: 'absolute', right: 6, bottom: 4, paddingHorizontal: 4, borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.8)', fontFamily: fonts.regular, fontSize: 9, color: colors.muted,
  },
});
