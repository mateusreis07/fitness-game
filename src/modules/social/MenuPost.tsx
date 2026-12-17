// Menu dos "···": opções diferentes para post meu e post dos outros, com denúncia por motivo.
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import * as social from '@/services/social';
import type { MotivoDenuncia, PostSocial } from '@/services/social';
import { useSocial } from '@/stores/social';
import { colors, fonts, radius } from '@/theme';
import { avisar, confirmar } from '@/utils/avisar';

const MOTIVOS: { v: MotivoDenuncia; label: string }[] = [
  { v: 'spam', label: 'Spam ou propaganda' },
  { v: 'ofensivo', label: 'Ofensivo ou assédio' },
  { v: 'impostor', label: 'Fingindo ser outra pessoa' },
  { v: 'outro', label: 'Outro motivo' },
];

interface Opcao {
  label: string;
  perigo?: boolean;
  onPress: () => void;
}

// aoDesistir: chamado quando a pessoa sai sem concluir nada (Cancelar, toque fora ou desistiu na confirmação).
export function MenuPost({ post, souEu, aberto, fechar, aoApagar, aoDesistir }: { post: PostSocial; souEu: boolean; aberto: boolean; fechar: () => void; aoApagar?: () => void; aoDesistir?: () => void }) {
  const [tela, setTela] = useState<'menu' | 'denunciar'>('menu');
  const { sigo, seguir, mudarPost, carregar } = useSocial();
  const voceSegue = sigo.includes(post.userId);

  const sair = () => {
    setTela('menu');
    fechar();
  };
  const desistir = () => {
    sair();
    aoDesistir?.();
  };
  const tentar = async (f: () => Promise<unknown>, ok?: string) => {
    try {
      await f();
      if (ok) avisar(ok);
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível concluir.');
    }
    aoDesistir?.();
  };

  const opcoes: Opcao[] = souEu
    ? [
        {
          label: 'Apagar post',
          perigo: true,
          onPress: () => {
            sair();
            confirmar('Apagar este post? Curtidas e comentários também somem.', 'Apagar', () =>
              void tentar(async () => {
                await social.apagarPost(post.id);
                mudarPost(post.id, () => null);
                aoApagar?.();
              }),
              'Confirmar',
              aoDesistir,
            );
          },
        },
      ]
    : [
        { label: 'Ver perfil', onPress: () => (sair(), router.push({ pathname: '/u/[username]', params: { username: post.author } })) },
        { label: voceSegue ? `Deixar de seguir @${post.author}` : `Seguir @${post.author}`, onPress: () => (sair(), void tentar(() => seguir(post.author, post.userId, !voceSegue))) },
        { label: 'Denunciar post', perigo: true, onPress: () => setTela('denunciar') },
        {
          label: `Bloquear @${post.author}`,
          perigo: true,
          onPress: () => {
            sair();
            confirmar(`Bloquear @${post.author}? Vocês deixam de se seguir e um não verá mais os posts e comentários do outro.`, 'Bloquear', () =>
              void tentar(async () => {
                await social.bloquear(post.author, true);
                await carregar();
                aoApagar?.();
              }, `@${post.author} foi bloqueado.`),
              'Confirmar',
              aoDesistir,
            );
          },
        },
      ];

  return (
    <Modal visible={aberto} transparent animationType="fade" onRequestClose={desistir}>
      <Pressable style={st.fundo} onPress={desistir} accessibilityLabel="Fechar menu">
        <Pressable style={st.folha} onPress={() => undefined}>
          {tela === 'menu' ? (
            opcoes.map((o) => (
              <Pressable key={o.label} style={({ pressed }) => [st.opcao, pressed && { backgroundColor: colors.ground }]} onPress={o.onPress} accessibilityRole="button">
                <Text style={[st.txt, o.perigo && { color: colors.danger }]}>{o.label}</Text>
              </Pressable>
            ))
          ) : (
            <>
              <Text style={st.titulo}>Por que você está denunciando?</Text>
              {MOTIVOS.map((m) => (
                <Pressable
                  key={m.v}
                  style={({ pressed }) => [st.opcao, pressed && { backgroundColor: colors.ground }]}
                  accessibilityRole="button"
                  onPress={() => (sair(), void tentar(() => social.denunciarPost(post.id, m.v), 'Obrigado. A denúncia foi enviada e será analisada.'))}>
                  <Text style={st.txt}>{m.label}</Text>
                </Pressable>
              ))}
            </>
          )}
          <Pressable style={st.opcao} onPress={desistir} accessibilityRole="button">
            <Text style={[st.txt, { color: colors.muted }]}>Cancelar</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(31,26,36,0.45)', justifyContent: 'flex-end' },
  folha: { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingVertical: 10, paddingBottom: 28 },
  opcao: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 24 },
  txt: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  titulo: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, paddingHorizontal: 24, paddingVertical: 12 },
});
