// Post com os comentários: ler, comentar e apagar (o seu comentário, ou qualquer um no seu post).
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Body, Button, Card, H1, Row, Screen } from '@/components/ui';
import { PostCard } from '@/modules/social/PostCard';
import { Rosto } from '@/modules/social/Rosto';
import * as social from '@/services/social';
import type { Comentario, PostSocial } from '@/services/social';
import { useAuth } from '@/stores/auth';
import { usePostVivo, useSocial } from '@/stores/social';
import { colors, fonts, radius } from '@/theme';
import { avisar, confirmar } from '@/utils/avisar';
import { relativeTime } from '@/utils/dates';

const MAX = 280;

export default function PostDetalhe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eu = useAuth((s) => s.session?.user.id);
  const mudarPost = useSocial((s) => s.mudarPost);
  const [carregado, setCarregado] = useState<PostSocial | null | undefined>(undefined);
  const [lista, setLista] = useState<Comentario[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/social'));

  const buscar = useCallback(async () => {
    try {
      return await Promise.all([social.post(id), social.comentarios(id)]);
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível carregar.');
      return null;
    }
  }, [id]);
  const aplicar = (r: Awaited<ReturnType<typeof buscar>>) => {
    if (!r) return;
    if (r[0]) useSocial.getState().guardar([r[0]]);
    setCarregado(r[0]);
    setLista(r[1]);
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

  // Versão do store (curtida otimista, contagem de comentários) quando existir.
  const post = usePostVivo(carregado);
  const souDono = post?.userId === eu;

  async function enviar() {
    const t = texto.trim();
    if (!t || enviando) return;
    setEnviando(true);
    try {
      await social.comentar(id, t);
      setTexto('');
      mudarPost(id, (p) => ({ ...p, comments: p.comments + 1 }));
      await carregar();
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível comentar.');
    } finally {
      setEnviando(false);
    }
  }

  function apagar(c: Comentario) {
    confirmar('Apagar este comentário?', 'Apagar', async () => {
      try {
        await social.apagarComentario(c.id);
        setLista((l) => l.filter((x) => x.id !== c.id));
        mudarPost(id, (p) => ({ ...p, comments: Math.max(0, p.comments - 1) }));
        setCarregado((p) => (p ? { ...p, comments: Math.max(0, p.comments - 1) } : p));
      } catch (e) {
        avisar(e instanceof Error ? e.message : 'Não foi possível apagar.');
      }
    });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.ground }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <Row style={{ justifyContent: 'space-between' }}>
          <H1>Post</H1>
          <Button small variant="light" label="Voltar" onPress={fechar} />
        </Row>

        {post === undefined && <Body muted>Carregando…</Body>}
        {post === null && (
          <Card>
            <Body>Esse post não está mais disponível.</Body>
          </Card>
        )}
        {post && <PostCard post={post} souEu={souDono} detalhe aoApagar={fechar} />}

        {post && (
          <>
            <Text style={st.titulo}>{lista.length === 0 ? 'Nenhum comentário ainda' : `${lista.length} ${lista.length === 1 ? 'comentário' : 'comentários'}`}</Text>
            {lista.map((c) => (
              <Row key={c.id} gap={10} style={{ alignItems: 'flex-start' }}>
                <Pressable onPress={() => router.push({ pathname: '/u/[username]', params: { username: c.username } })} accessibilityRole="button" accessibilityLabel={`Perfil de ${c.username}`}>
                  <Rosto avatar={c.avatar} tamanho={34} />
                </Pressable>
                <View style={st.balao}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text style={st.autor}>{c.userId === eu ? 'Você' : c.username}</Text>
                    <Text style={st.quando}>{relativeTime(c.createdAt)}</Text>
                  </Row>
                  <Body style={{ fontSize: 14, lineHeight: 19 }}>{c.text}</Body>
                  {(c.userId === eu || souDono) && (
                    <Pressable onPress={() => apagar(c)} accessibilityRole="button" accessibilityLabel="Apagar comentário" hitSlop={8} style={{ alignSelf: 'flex-start', marginTop: 2 }}>
                      <Text style={st.apagar}>Apagar</Text>
                    </Pressable>
                  )}
                </View>
              </Row>
            ))}

            <Card style={{ gap: 8, padding: 12 }}>
              <TextInput
                value={texto}
                onChangeText={(t) => setTexto(t.slice(0, MAX))}
                placeholder="Escreva um comentário…"
                placeholderTextColor={colors.muted}
                multiline
                style={st.input}
                accessibilityLabel="Comentário"
              />
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={st.quando}>{texto.length}/{MAX}</Text>
                <Button small label={enviando ? 'Enviando…' : 'Comentar'} disabled={!texto.trim() || enviando} onPress={() => void enviar()} />
              </Row>
            </Card>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  titulo: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  balao: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  autor: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  quando: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  apagar: { fontFamily: fonts.semibold, fontSize: 12, color: colors.danger },
  input: { minHeight: 44, maxHeight: 120, fontFamily: fonts.regular, fontSize: 15, color: colors.ink, padding: 0, textAlignVertical: 'top' },
});
