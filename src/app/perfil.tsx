// Perfil do jogador (item 9.1): personagem, nível, distância, conquistas, coleções, galeria
// de looks e controle de privacidade (RF-002, RF-018).
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Badge, Body, Button, Card, Chip, Field, H1, H2, ProgressBar, Row, Screen } from '@/components/ui';
import { useDb, useMissions, usePlayer } from '@/hooks/useDerived';
import { Personagem } from '@/modules/avatar/Personagem';
import { PlayerAvatar3D } from '@/modules/avatar/PlayerAvatar3D';
import { COLLECTIONS, ITEMS } from '@/modules/catalog/data';
import { ativarLembrete, definirHorario, desativarLembrete, lembreteDisponivel, testarLembrete, useLembrete } from '@/modules/habits/lembrete';
import { formatarHorario, HORAS_LEMBRETE, PASSO_MINUTOS, somarMinutos } from '@/modules/habits/lembreteTexto';
import { abrirConexoes, Contador } from '@/modules/social/LinhaPessoa';
import { usandoNuvem } from '@/services/backend';
import * as social from '@/services/social';
import type { PerfilPublico } from '@/services/social';
import { useAuth } from '@/stores/auth';
import { useGame } from '@/stores/game';
import { usePreferencias } from '@/stores/preferencias';
import { colors, fonts, radius } from '@/theme';
import { formatKm } from '@/utils/dates';

export default function Perfil() {
  const db = useDb();
  const { level } = usePlayer();
  const missions = useMissions();
  const updateProfile = useGame((s) => s.updateProfile);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(db.profile);
  const [error, setError] = useState<string | null>(null);
  // Seguidores/seguindo vêm da nuvem (sem nuvem não há Social).
  const [meu, setMeu] = useState<PerfilPublico | null>(null);
  const { compartilharAtividades, setCompartilharAtividades } = usePreferencias();

  useFocusEffect(
    useCallback(() => {
      if (!usandoNuvem) return;
      let vivo = true;
      social
        .meuPerfil()
        .then((p) => vivo && setMeu(p))
        .catch(() => undefined);
      return () => {
        vivo = false;
      };
    }, []),
  );

  const approved = db.activities.filter((a) => a.status === 'aprovada');
  const totalM = approved.reduce((s, a) => s + a.distanceM, 0);
  const owned = new Set(db.inventory.map((u) => u.itemId));
  const achievements = missions.filter((m) => m.mission.type === 'permanente');
  const looks = db.posts.filter((p) => p.author === db.profile.username && p.look);
  const isPublic = db.profile.visibility === 'publico';

  async function save() {
    const err = await updateProfile({ username: form.username, displayName: form.displayName, bio: form.bio, visibility: form.visibility });
    if (err) setError(err);
    else {
      setError(null);
      setEditing(false);
    }
  }

  async function togglePrivacy(pub: boolean) {
    const p = db.profile;
    await updateProfile({ username: p.username, displayName: p.displayName, bio: p.bio, visibility: pub ? 'publico' : 'privado' });
  }

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Perfil</H1>
        <Button small variant="light" label="Fechar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </Row>

      <View style={st.stage}>
        <View style={st.ring} />
        <View style={StyleSheet.absoluteFill}>
          <PlayerAvatar3D pedestal="#CDBBF5" />
        </View>
        <View style={st.visibility}>
          <Badge label={isPublic ? 'Perfil público' : 'Perfil privado'} fg={colors.ink} bg="#FFFFFF" />
        </View>
      </View>

      {editing ? (
        <Card style={{ gap: 12 }}>
          <Field label="Nome" value={form.displayName} onChangeText={(v) => setForm({ ...form, displayName: v })} maxLength={30} />
          <Field label="Nome de usuário" prefix="@" autoCapitalize="none" value={form.username} onChangeText={(v) => setForm({ ...form, username: v.toLowerCase() })} maxLength={20} />
          <Field label="Bio" value={form.bio} onChangeText={(v) => setForm({ ...form, bio: v })} maxLength={120} placeholder="Ex.: caminhadas no fim de tarde" hint={`${form.bio.length}/120`} />
          {error && <Body style={{ color: colors.danger }}>{error}</Body>}
          <Row>
            <Button small variant="light" style={{ flex: 1, borderWidth: 1, borderColor: colors.line }} label="Cancelar" onPress={() => { setForm(db.profile); setError(null); setEditing(false); }} />
            <Button small style={{ flex: 1 }} label="Salvar" onPress={save} />
          </Row>
        </Card>
      ) : (
        <View style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{db.profile.displayName}</Text>
              <Body muted>@{db.profile.username} · Nível {level.level}</Body>
            </View>
            <Button small variant="light" label="Editar" onPress={() => { setForm(db.profile); setEditing(true); }} />
          </Row>
          {db.profile.bio ? <Body>{db.profile.bio}</Body> : null}
          {meu && (
            <Row gap={20} style={{ marginTop: 6 }}>
              <Contador n={meu.seguidores} label={meu.seguidores === 1 ? 'seguidor' : 'seguidores'} onPress={() => abrirConexoes(meu, 'seguidores')} />
              <Contador n={meu.seguindo} label="seguindo" onPress={() => abrirConexoes(meu, 'seguindo')} />
            </Row>
          )}
        </View>
      )}

      <Row>
        <Stat label="Distância" value={`${formatKm(totalM)} km`} />
        <Stat label="Atividades" value={String(approved.length)} />
        <Stat label="Peças" value={`${owned.size}/${ITEMS.length}`} />
      </Row>

      <H2>Conquistas</H2>
      <Row style={{ flexWrap: 'wrap', marginTop: -6 }}>
        {achievements.map((m) => (
          <View key={m.mission.id} style={[st.achievement, !m.claimed && { opacity: 0.45 }]} accessibilityLabel={`${m.mission.name}${m.claimed ? ', conquistada' : ', bloqueada'}`}>
            <Text style={st.achievementText}>{m.mission.name}</Text>
          </View>
        ))}
      </Row>

      <H2>Coleções</H2>
      <View style={{ gap: 8, marginTop: -6 }}>
        {COLLECTIONS.map((c) => {
          const items = ITEMS.filter((i) => i.collectionId === c.id);
          const have = items.filter((i) => owned.has(i.id)).length;
          return (
            <Card key={c.id} style={{ gap: 8, paddingVertical: 12 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={st.strong}>{c.name}</Text>
                <Body muted style={{ fontSize: 13 }}>{have} de {items.length}</Body>
              </Row>
              <ProgressBar ratio={have / items.length} color={c.ink} />
            </Card>
          );
        })}
      </View>

      <H2>Galeria de looks</H2>
      {looks.length === 0 ? (
        <Body muted style={{ marginTop: -6 }}>Publique um look na aba Social para ele aparecer aqui.</Body>
      ) : (
        <Row style={{ flexWrap: 'wrap', marginTop: -6 }}>
          {looks.map((p) => (
            <View key={p.id} style={st.look}>
              <Personagem size={120} base={p.look!.base} jacket={p.look!.jacket} pants={p.look!.pants} shoe={p.look!.shoe} accent={p.look!.accent} hair={p.look!.hair} accessory={p.look!.accessory} skin={db.avatar.skin} />
            </View>
          ))}
        </Row>
      )}

      <H2>Privacidade</H2>
      <Card style={{ gap: 12, marginTop: -6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={st.strong}>Perfil público</Text>
            <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
              {isPublic ? 'Qualquer pessoa vê personagem, nível, posts e stories.' : 'Só quem segue você vê seus posts e stories.'}
            </Body>
          </View>
          <Switch value={isPublic} onValueChange={togglePrivacy} trackColor={{ true: colors.primary, false: colors.track }} accessibilityLabel="Perfil público" />
        </Row>
        <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
          Seus trajetos de GPS ficam só com você e servem apenas para validar as atividades. Eles nunca aparecem no perfil, no feed nem nos cards.
        </Body>
        {usandoNuvem && (
          <>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={st.strong}>Publicar atividades nos stories</Text>
                <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
                  Ao terminar uma caminhada ou corrida aprovada, seus seguidores veem a distância e o tempo com o seu look. O trajeto nunca é publicado.
                </Body>
              </View>
              <Switch
                value={compartilharAtividades}
                onValueChange={setCompartilharAtividades}
                trackColor={{ true: colors.primary, false: colors.track }}
                accessibilityLabel="Publicar atividades nos stories"
              />
            </Row>
            <Button variant="light" label="Pessoas bloqueadas" onPress={() => router.push('/bloqueados')} />
          </>
        )}
      </Card>

      {lembreteDisponivel && (
        <>
          <H2>Lembretes</H2>
          <LembreteCard />
        </>
      )}
      {usandoNuvem && <ContaCard />}
    </Screen>
  );
}

function LembreteCard() {
  const db = useDb();
  const lembrete = useLembrete();
  const [teste, setTeste] = useState<string | null>(null);
  const horario = formatarHorario(lembrete.hora, lembrete.minuto);
  const mudar = (hora: number, minuto: number) => void definirHorario(hora, minuto, db.activities);
  const ajustar = (delta: number) => {
    const t = somarMinutos(lembrete.hora, lembrete.minuto, delta);
    mudar(t.hora, t.minuto);
  };

  async function testar() {
    const ok = await testarLembrete(10);
    setTeste(ok ? 'Aviso de teste em 10 segundos. Pode bloquear a tela ou sair do app.' : null);
  }

  return (
    <Card style={{ gap: 12, marginTop: -6 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={st.strong}>Lembrete da ofensiva</Text>
          <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
            {lembrete.ativo
              ? `Todo dia às ${horario}, se ainda não houver atividade no dia.`
              : 'Um aviso por dia para não perder a sequência.'}
          </Body>
        </View>
        <Switch
          value={lembrete.ativo}
          onValueChange={(v) => void (v ? ativarLembrete(db.activities) : desativarLembrete())}
          trackColor={{ true: colors.primary, false: colors.track }}
          accessibilityLabel="Lembrete da ofensiva"
        />
      </Row>
      {lembrete.negado && (
        <Body style={{ fontSize: 12, lineHeight: 16, color: colors.danger }}>
          As notificações estão bloqueadas para o app. Libere nas configurações do Android.
        </Body>
      )}

      <Text style={st.label}>Horário</Text>
      <Row style={{ justifyContent: 'center', gap: 18 }}>
        <Pressable style={st.ajuste} onPress={() => ajustar(-PASSO_MINUTOS)} accessibilityRole="button" accessibilityLabel={`${PASSO_MINUTOS} minutos mais cedo`} hitSlop={6}>
          <Text style={st.ajusteTxt}>−</Text>
        </Pressable>
        <Text style={st.horario} accessibilityLabel={`Horário do lembrete: ${horario}`}>{horario}</Text>
        <Pressable style={st.ajuste} onPress={() => ajustar(PASSO_MINUTOS)} accessibilityRole="button" accessibilityLabel={`${PASSO_MINUTOS} minutos mais tarde`} hitSlop={6}>
          <Text style={st.ajusteTxt}>+</Text>
        </Pressable>
      </Row>
      <Row gap={6} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
        {HORAS_LEMBRETE.map((h) => (
          <Chip key={h} label={`${h}h`} on={lembrete.hora === h && lembrete.minuto === 0} onPress={() => mudar(h, 0)} />
        ))}
      </Row>
      <Body muted style={{ fontSize: 12, lineHeight: 16, textAlign: 'center' }}>
        Toque em − ou + para ajustar de {PASSO_MINUTOS} em {PASSO_MINUTOS} minutos.
      </Body>

      <Button label="Enviar um aviso de teste" variant="light" onPress={() => void testar()} />
      {teste && <Body muted style={{ fontSize: 12, lineHeight: 16, textAlign: 'center' }}>{teste}</Body>}
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={st.stat}>
      <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>{label}</Text>
      <Text style={st.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted, marginBottom: -6 },
  horario: { fontFamily: fonts.display, fontSize: 36, color: colors.ink, minWidth: 110, textAlign: 'center', fontVariant: ['tabular-nums'] },
  ajuste: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  ajusteTxt: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink, lineHeight: 26 },
  stage: { height: 270, borderRadius: 32, backgroundColor: colors.lilacSoft, overflow: 'hidden' },
  ring: { position: 'absolute', right: -50, top: -50, width: 180, height: 180, borderRadius: 90, borderWidth: 30, borderColor: colors.peach },
  pedestal: { position: 'absolute', alignSelf: 'center', bottom: 14, width: 180, height: 34, borderRadius: 90, backgroundColor: '#CDBBF5' },
  stageAvatar: { position: 'absolute', bottom: 22, alignSelf: 'center' },
  visibility: { position: 'absolute', left: 14, top: 14 },
  name: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  strong: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  excluir: { gap: 8, borderTopWidth: 1, borderTopColor: colors.track, paddingTop: 12 },
  input: { borderWidth: 1, borderColor: colors.track, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, backgroundColor: colors.ground },
  stat: { flex: 1, padding: 12, backgroundColor: colors.card, borderRadius: 18 },
  statValue: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, marginTop: 2 },
  achievement: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.butter },
  achievementText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.ink },
  look: { width: 100, height: 140, borderRadius: 18, backgroundColor: colors.peachSoft, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 },
});

function ContaCard() {
  const email = useAuth((s) => s.session?.user.email ?? '');
  const sair = useAuth((s) => s.sair);
  const excluirConta = useAuth((s) => s.excluirConta);
  const [excluindo, setExcluindo] = useState(false);
  const [palavra, setPalavra] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erroExcluir, setErroExcluir] = useState<string | null>(null);
  const confirmado = palavra.trim().toUpperCase() === 'EXCLUIR';
  const excluir = async () => {
    setOcupado(true);
    setErroExcluir(null);
    const erro = await excluirConta(palavra);
    setOcupado(false);
    if (erro) setErroExcluir(erro);
  };
  return (
    <>
      <H2>Conta</H2>
      <Card style={{ gap: 10 }}>
        <View>
          <Body muted style={{ fontSize: 12 }}>Conectado como</Body>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>{email}</Text>
        </View>
        <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
          Seu progresso fica salvo na nuvem: entre com o mesmo e-mail em outro celular e continue de onde parou.
        </Body>
        <Button variant="light" label="Sair da conta" onPress={() => void sair()} />
        {!excluindo ? (
          <Pressable onPress={() => setExcluindo(true)} accessibilityRole="button" style={{ alignSelf: 'center', padding: 6 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.danger }}>Excluir conta</Text>
          </Pressable>
        ) : (
          <View style={st.excluir}>
            <Text style={st.strong}>Excluir conta para sempre</Text>
            <Body muted style={{ fontSize: 12, lineHeight: 17 }}>
              Apaga personagem, peças, moedas, XP, atividades, posts, comentários, curtidas e seguidores, na nuvem e
              neste celular. Não dá para desfazer. Digite EXCLUIR para confirmar.
            </Body>
            <TextInput
              value={palavra}
              onChangeText={setPalavra}
              placeholder="EXCLUIR"
              placeholderTextColor={colors.muted}
              autoCapitalize="characters"
              autoCorrect={false}
              style={st.input}
              accessibilityLabel="Digite EXCLUIR para confirmar"
            />
            {erroExcluir && <Body style={{ color: colors.danger, fontSize: 13 }}>{erroExcluir}</Body>}
            <Row gap={8}>
              <Button variant="light" label="Cancelar" style={{ flex: 1 }} onPress={() => (setExcluindo(false), setPalavra(''), setErroExcluir(null))} />
              <Button
                label={ocupado ? 'Excluindo…' : 'Excluir'}
                disabled={!confirmado || ocupado}
                style={confirmado ? { flex: 1, backgroundColor: colors.danger } : { flex: 1 }}
                onPress={() => void excluir()}
              />
            </Row>
          </View>
        )}
      </Card>
    </>
  );
}
