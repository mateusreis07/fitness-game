// Perfil de outra pessoa: personagem, nível, bio, seguidores, seguir/deixar de seguir, bloquear,
// denunciar e os posts dela (perfil privado: só para quem segue).
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, H1, Row, Screen } from '@/components/ui';
import { Personagem } from '@/modules/avatar/Personagem';
import { PostCard } from '@/modules/social/PostCard';
import { propsDoAvatar } from '@/modules/social/Rosto';
import * as social from '@/services/social';
import type { MotivoDenuncia, PerfilPublico, PostSocial } from '@/services/social';
import { usePostVivo, useSocial } from '@/stores/social';
import { colors, fonts, radius } from '@/theme';
import { avisar, confirmar } from '@/utils/avisar';

interface Dados {
  perfil: PerfilPublico;
  voceSegue: boolean;
  segueVoce: boolean;
  souEu: boolean;
}

const MOTIVOS: { v: MotivoDenuncia; label: string }[] = [
  { v: 'spam', label: 'Spam ou propaganda' },
  { v: 'ofensivo', label: 'Ofensivo ou assédio' },
  { v: 'impostor', label: 'Fingindo ser outra pessoa' },
  { v: 'outro', label: 'Outro motivo' },
];

export default function PerfilDeOutro() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const seguir = useSocial((s) => s.seguir);
  const [dados, setDados] = useState<Dados | null | undefined>(undefined);
  const [posts, setPosts] = useState<PostSocial[]>([]);
  const [menu, setMenu] = useState<'fechado' | 'menu' | 'denunciar'>('fechado');
  const [ocupado, setOcupado] = useState(false);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/social'));

  const buscar = useCallback(async (): Promise<{ d: Dados | null; posts: PostSocial[] }> => {
    try {
      const d = await social.perfil(username);
      return { d, posts: d ? await social.postsDe(d.perfil.userId) : [] };
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível carregar.');
      return { d: null, posts: [] };
    }
  }, [username]);
  const aplicar = (r: { d: Dados | null; posts: PostSocial[] }) => {
    if (r.d?.souEu) {
      router.replace('/perfil');
      return;
    }
    useSocial.getState().guardar(r.posts);
    setDados(r.d);
    setPosts(r.posts);
  };
  const carregar = async () => aplicar(await buscar());

  useEffect(() => {
    void useSocial.getState().garantirSigo();
    let vivo = true;
    void buscar().then((r) => vivo && aplicar(r));
    return () => {
      vivo = false;
    };
  }, [buscar]);

  async function alternarSeguir() {
    if (!dados || ocupado) return;
    setOcupado(true);
    try {
      await seguir(dados.perfil.username, dados.perfil.userId, !dados.voceSegue);
      await carregar();
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível concluir.');
    } finally {
      setOcupado(false);
    }
  }

  function bloquear() {
    setMenu('fechado');
    confirmar(`Bloquear @${username}? Vocês deixam de se seguir e um não verá mais os posts e comentários do outro.`, 'Bloquear', async () => {
      try {
        await social.bloquear(username, true);
        void useSocial.getState().carregar();
        avisar(`@${username} foi bloqueado.`);
        fechar();
      } catch (e) {
        avisar(e instanceof Error ? e.message : 'Não foi possível bloquear.');
      }
    });
  }

  async function denunciar(m: MotivoDenuncia) {
    setMenu('fechado');
    try {
      await social.denunciarPerfil(username, m);
      avisar('Obrigado. A denúncia foi enviada e será analisada.');
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível denunciar.');
    }
  }

  if (dados === undefined) {
    return (
      <Screen>
        <Body muted>Carregando…</Body>
      </Screen>
    );
  }
  if (dados === null) {
    return (
      <Screen>
        <Row style={{ justifyContent: 'space-between' }}>
          <H1>Perfil</H1>
          <Button small variant="light" label="Voltar" onPress={fechar} />
        </Row>
        <Card>
          <Body>Esse perfil não está disponível.</Body>
        </Card>
      </Screen>
    );
  }

  const p = dados.perfil;
  const privadoFechado = p.visibility === 'privado' && !dados.voceSegue;

  return (
    <Screen refreshing={false} onRefresh={() => void carregar()}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button small variant="light" label="Voltar" onPress={fechar} />
        <Pressable accessibilityRole="button" accessibilityLabel="Mais opções do perfil" style={st.more} onPress={() => setMenu('menu')} hitSlop={4}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>···</Text>
        </Pressable>
      </Row>

      <Card style={{ alignItems: 'center', gap: 8, paddingTop: 0, overflow: 'hidden' }}>
        <View style={st.palco}>
          <Personagem size={210} {...propsDoAvatar(p.avatar)} />
        </View>
        <Text style={st.nome}>{p.displayName}</Text>
        <Body muted>@{p.username} · Nível {p.nivel}</Body>
        <Row gap={6} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {dados.segueVoce && <Badge label="Segue você" fg={colors.primaryInk} bg={colors.lilacSoft} />}
          {p.visibility === 'privado' && <Badge label="Perfil privado" fg={colors.ink} bg={colors.track} />}
          {p.exemplo && <Badge label="Conta de exemplo" fg={colors.ink} bg={colors.butter ?? colors.track} />}
        </Row>
        {p.bio ? <Body style={{ textAlign: 'center' }}>{p.bio}</Body> : null}
        <Row gap={24} style={{ marginVertical: 4 }}>
          <Contador n={posts.length} label="posts" />
          <Contador n={p.seguidores} label={p.seguidores === 1 ? 'seguidor' : 'seguidores'} />
          <Contador n={p.seguindo} label="seguindo" />
        </Row>
        <Button
          label={dados.voceSegue ? 'Seguindo ✓' : dados.segueVoce ? 'Seguir de volta' : 'Seguir'}
          variant={dados.voceSegue ? 'light' : 'dark'}
          disabled={ocupado}
          onPress={() => void alternarSeguir()}
          style={{ alignSelf: 'stretch' }}
        />
      </Card>

      {privadoFechado ? (
        <Card>
          <Body muted style={{ textAlign: 'center' }}>Este perfil é privado. Siga para ver os looks e conquistas.</Body>
        </Card>
      ) : posts.length === 0 ? (
        <Body muted style={{ textAlign: 'center' }}>Nenhum post ainda.</Body>
      ) : (
        posts.map((x) => <PostVivo key={x.id} post={x} aoApagar={() => void carregar()} />)
      )}

      <Modal visible={menu !== 'fechado'} transparent animationType="fade" onRequestClose={() => setMenu('fechado')}>
        <Pressable style={st.fundo} onPress={() => setMenu('fechado')}>
          <Pressable style={st.folha} onPress={() => undefined}>
            {menu === 'menu' ? (
              <>
                <Opcao label="Denunciar perfil" perigo onPress={() => setMenu('denunciar')} />
                <Opcao label={`Bloquear @${p.username}`} perigo onPress={bloquear} />
              </>
            ) : (
              <>
                <Text style={st.tituloMenu}>Por que você está denunciando?</Text>
                {MOTIVOS.map((m) => (
                  <Opcao key={m.v} label={m.label} onPress={() => void denunciar(m.v)} />
                ))}
              </>
            )}
            <Opcao label="Cancelar" muted onPress={() => setMenu('fechado')} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function PostVivo({ post, aoApagar }: { post: PostSocial; aoApagar: () => void }) {
  return <PostCard post={usePostVivo(post)} souEu={false} aoApagar={aoApagar} />;
}

function Contador({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>{n}</Text>
      <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.muted }}>{label}</Text>
    </View>
  );
}

function Opcao({ label, perigo, muted, onPress }: { label: string; perigo?: boolean; muted?: boolean; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [st.opcao, pressed && { backgroundColor: colors.ground }]} onPress={onPress} accessibilityRole="button">
      <Text style={[st.txt, perigo && { color: colors.danger }, muted && { color: colors.muted }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  more: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  palco: { alignSelf: 'stretch', height: 230, alignItems: 'center', justifyContent: 'flex-end', backgroundColor: colors.lilacSoft, paddingBottom: 6 },
  nome: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  fundo: { flex: 1, backgroundColor: 'rgba(31,26,36,0.45)', justifyContent: 'flex-end' },
  folha: { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingVertical: 10, paddingBottom: 28 },
  opcao: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 24 },
  txt: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  tituloMenu: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, paddingHorizontal: 24, paddingVertical: 12 },
});
