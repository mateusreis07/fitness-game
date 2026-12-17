// Stories: novidades das últimas 24 h de uma pessoa, em sequência. Toque à direita avança, à esquerda
// volta, segurar pausa; passa sozinho a cada 5 s. No fim, segue para a próxima pessoa sem sair da tela.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, Row } from '@/components/ui';
import { Personagem } from '@/modules/avatar/Personagem';
import { MenuPost } from '@/modules/social/MenuPost';
import { propsDoLook, Rosto } from '@/modules/social/Rosto';
import { useAuth } from '@/stores/auth';
import { useSocial } from '@/stores/social';
import { colors, fonts, radius } from '@/theme';
import { avisar } from '@/utils/avisar';
import { relativeTime } from '@/utils/dates';

const DURACAO_MS = 5000;

export default function Novidades() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const eu = useAuth((s) => s.session?.user.id);
  const { novidades, curtir, marcarVistos, vistos } = useSocial();
  // Sequência: começando pelos meus, só os meus; começando por outra pessoa, ela e as seguintes (sem os meus).
  const [fila] = useState(() => {
    const inicio = novidades.find((n) => n.perfil.username === username);
    if (!inicio) return [];
    if (inicio.perfil.userId === eu) return [inicio.perfil.username];
    const outras = novidades.filter((n) => n.perfil.userId !== eu).map((n) => n.perfil.username);
    return outras.slice(outras.indexOf(inicio.perfil.username));
  });
  const primeiroNaoVisto = (nome: string | undefined) => {
    const ps = novidades.find((n) => n.perfil.username === nome)?.posts ?? [];
    return Math.max(0, ps.findIndex((p) => !vistos.includes(p.id)));
  };
  const [pos, setPos] = useState(() => ({ pessoa: 0, i: primeiroNaoVisto(fila[0]) }));
  const grupo = novidades.find((n) => n.perfil.username === fila[pos.pessoa]);
  const posts = grupo?.posts ?? [];
  const i = Math.min(pos.i, Math.max(0, posts.length - 1));
  const atual = posts[i];
  const [progresso] = useState(() => new Animated.Value(0));
  const anim = useRef<Animated.CompositeAnimation | null>(null);
  const segurou = useRef(false);
  const toqueX = useRef(0);
  const larguraTela = useWindowDimensions().width;
  const [menuAberto, setMenuAberto] = useState(false);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/social'));

  const avancar = () => {
    if (i < posts.length - 1) setPos({ pessoa: pos.pessoa, i: i + 1 });
    else if (pos.pessoa < fila.length - 1) setPos({ pessoa: pos.pessoa + 1, i: primeiroNaoVisto(fila[pos.pessoa + 1]) });
    else fechar();
  };
  const voltar = () => {
    if (i > 0) setPos({ pessoa: pos.pessoa, i: i - 1 });
    else if (pos.pessoa > 0) {
      const ant = novidades.find((n) => n.perfil.username === fila[pos.pessoa - 1])?.posts ?? [];
      setPos({ pessoa: pos.pessoa - 1, i: Math.max(0, ant.length - 1) });
    } else rodar(0);
  };
  // A barra continua de onde parou (pausa não reinicia o tempo).
  const rodar = (de: number) => {
    anim.current?.stop();
    progresso.setValue(de);
    anim.current = Animated.timing(progresso, { toValue: 1, duration: DURACAO_MS * (1 - de), easing: Easing.linear, useNativeDriver: false });
    anim.current.start(({ finished }) => finished && avancarRef.current());
  };
  const avancarRef = useRef(avancar);
  useEffect(() => {
    avancarRef.current = avancar;
  });
  const pausar = () => {
    anim.current?.stop();
    anim.current = null;
  };
  const retomar = () => progresso.stopAnimation((v) => rodar(v));

  useEffect(() => {
    if (!atual) return;
    marcarVistos([atual.id]);
    rodar(0);
    return pausar;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reinicia a cada post
  }, [atual?.id]);

  // Toque rápido: terço esquerdo volta, resto avança. Segurar: pausa enquanto o dedo estiver na tela.
  const aoEncostar = (x: number) => {
    segurou.current = false;
    toqueX.current = x;
    pausar();
  };
  // Soltar sempre retoma (se o toque virar navegação, o post novo recomeça do zero).
  const aoSoltar = () => retomar();
  const aoTocar = () => {
    if (segurou.current) return;
    if (toqueX.current < larguraTela / 3) voltar();
    else avancar();
  };

  // Depois de apagar (ou bloquear): segue no mesmo grupo se ainda tiver posts; senão, a próxima pessoa ou fecha.
  const depoisDeApagar = () => {
    const ns = useSocial.getState().novidades;
    if (ns.some((n) => n.perfil.username === fila[pos.pessoa])) return;
    const prox = fila.findIndex((u, k) => k > pos.pessoa && ns.some((n) => n.perfil.username === u));
    if (prox >= 0) setPos({ pessoa: prox, i: 0 });
    else fechar();
  };

  if (!grupo || !atual) {
    return (
      <SafeAreaView style={[st.tela, { alignItems: 'center', justifyContent: 'center', gap: 16 }]}>
        <Text style={st.legenda}>Nenhuma novidade nas últimas 24 horas.</Text>
        <Pressable onPress={fechar} accessibilityRole="button" style={st.botao}>
          <Text style={st.botaoTxt}>Voltar</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const souEu = grupo.perfil.userId === eu;

  return (
    <SafeAreaView style={st.tela} edges={['top', 'bottom']}>
      <Row gap={4} style={{ paddingHorizontal: 12, paddingTop: 8 }}>
        {posts.map((p, k) => (
          <View key={p.id} style={st.trilho}>
            <Animated.View
              style={[
                st.barra,
                { width: k < i ? '100%' : k > i ? '0%' : progresso.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
              ]}
            />
          </View>
        ))}
      </Row>

      <Row gap={10} style={{ paddingHorizontal: 14, paddingVertical: 10 }}>
        <Pressable onPress={() => router.push({ pathname: '/u/[username]', params: { username: grupo.perfil.username } })} accessibilityRole="button" accessibilityLabel={`Perfil de ${grupo.perfil.username}`}>
          <Rosto avatar={grupo.perfil.avatar} tamanho={36} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={st.autor}>{souEu ? 'Você' : grupo.perfil.username}</Text>
          <Text style={st.quando}>{relativeTime(atual.createdAt)}</Text>
        </View>
        <Pressable
          onPress={() => {
            pausar();
            setMenuAberto(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={souEu ? 'Opções do story, como apagar' : 'Opções do story'}
          hitSlop={10}
          style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 22, lineHeight: 24, fontFamily: fonts.bold }}>···</Text>
        </Pressable>
        <Pressable onPress={fechar} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={10} style={{ padding: 6 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 26, lineHeight: 28 }}>×</Text>
        </Pressable>
      </Row>

      <View style={{ flex: 1 }}>
        <View style={st.palco}>
          {atual.look ? (
            <Personagem size={380} {...propsDoLook(atual.look)} />
          ) : (
            <View style={st.conquista}>
              <Text style={{ fontSize: 56 }}>{atual.kind === 'texto' ? '💬' : '🏅'}</Text>
              {atual.tag && <Text style={st.conquistaTxt}>{atual.tag}</Text>}
            </View>
          )}
          {atual.look && atual.tag && (
            <View style={st.tag}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.ink }}>{atual.tag}</Text>
            </View>
          )}
        </View>
        <Text style={st.legenda}>{atual.text}</Text>

        {/* Área de toque por cima do post: esquerda volta, direita avança; segurar pausa. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPressIn={(e) => aoEncostar(e.nativeEvent.pageX)}
          onPressOut={aoSoltar}
          onPress={aoTocar}
          onLongPress={() => (segurou.current = true)}
          delayLongPress={250}
          accessibilityRole="button"
          accessibilityLabel="Toque à direita para o próximo, à esquerda para o anterior"
        />
      </View>

      <Row gap={10} style={{ padding: 14 }}>
        <Pressable
          style={[st.botao, { flex: 1 }]}
          accessibilityRole="button"
          onPress={() => {
            pausar();
            router.push({ pathname: '/post/[id]', params: { id: atual.id } });
          }}>
          <Text style={st.botaoTxt}>{atual.comments > 0 ? `Ver ${atual.comments} ${atual.comments === 1 ? 'comentário' : 'comentários'}` : 'Comentar'}</Text>
        </Pressable>
        <Pressable
          style={[st.botao, { paddingHorizontal: 18 }, atual.curtido && { backgroundColor: '#FFFFFF' }]}
          accessibilityRole="button"
          accessibilityLabel={atual.curtido ? 'Descurtir' : 'Curtir'}
          onPress={() => void curtir(atual).catch((e: Error) => avisar(e.message))}>
          <Row gap={6}>
            <Icon name="heart" size={18} color={atual.curtido ? colors.heart : '#FFFFFF'} fill={atual.curtido ? colors.heart : 'none'} />
            <Text style={[st.botaoTxt, atual.curtido && { color: colors.ink }]}>{atual.likes}</Text>
          </Row>
        </Pressable>
      </Row>
      <MenuPost
        post={atual}
        souEu={souEu}
        aberto={menuAberto}
        fechar={() => setMenuAberto(false)}
        aoApagar={depoisDeApagar}
        aoDesistir={retomar}
      />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#1F1A24' },
  trilho: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  barra: { height: 3, backgroundColor: '#FFFFFF' },
  autor: { fontFamily: fonts.bold, fontSize: 14, color: '#FFFFFF' },
  quando: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  palco: { flex: 1, marginHorizontal: 14, borderRadius: radius.lg, backgroundColor: '#E6DAFB', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden', paddingBottom: 10 },
  conquista: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  conquistaTxt: { fontFamily: fonts.display, fontSize: 26, color: colors.ink, textAlign: 'center' },
  tag: { position: 'absolute', left: 14, top: 14, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#FFFFFF', borderRadius: radius.pill },
  legenda: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: '#FFFFFF', paddingHorizontal: 18, paddingTop: 14 },
  botao: { minHeight: 48, borderRadius: radius.pill, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  botaoTxt: { fontFamily: fonts.semibold, fontSize: 15, color: '#FFFFFF' },
});
