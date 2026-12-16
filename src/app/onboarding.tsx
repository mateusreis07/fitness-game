// Jornada inicial (item 4.1): conceito → nome → corpo → look → itens recebidos e primeira missão.
// O personagem aparece e é personalizado antes da primeira atividade.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Body, Button, Card, Chip, Field, H1, Row, Screen, Swatch } from '@/components/ui';
import { useDb, useMissions } from '@/hooks/useDerived';
import { Peca } from '@/modules/avatar/Peca';
import { PlayerAvatar3D } from '@/modules/avatar/PlayerAvatar3D';
import { BASE_MODELS, HAIR_COLORS, ITEMS, SKIN_TONES, itemById } from '@/modules/catalog/data';
import { displayNameError, normalizeUsername, usernameError } from '@/modules/profile/validation';
import { useGame } from '@/stores/game';
import { colors, fonts, radius } from '@/theme';
import type { AvatarAppearance, Slot } from '@/types';

const STEPS = ['Boas-vindas', 'Nome', 'Corpo', 'Look', 'Pronto'] as const;
const STARTERS = ITEMS.filter((i) => i.unlock.type === 'inicial');
const LOOK_SLOTS: { slot: Slot; label: string }[] = [
  { slot: 'superior', label: 'Parte de cima' },
  { slot: 'calcado', label: 'Tênis' },
  { slot: 'acessorio', label: 'Acessório' },
];

export default function Onboarding() {
  const db = useDb();
  const complete = useGame((s) => s.completeOnboarding);
  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState(db.profile.onboardedAt ? db.profile.displayName : '');
  const [username, setUsername] = useState(db.profile.onboardedAt ? db.profile.username : '');
  const [isPublic, setIsPublic] = useState(db.profile.visibility === 'publico');
  const [touched, setTouched] = useState(false);
  const [draft, setDraft] = useState<AvatarAppearance>(db.avatar);
  const [error, setError] = useState<string | null>(null);

  const nameErr = displayNameError(displayName);
  const userErr = usernameError(username);
  // Próxima conquista ainda aberta (num cadastro novo, "Primeira atividade").
  const missions = useMissions();
  const firstMission = missions.find((m) => m.mission.type === 'permanente' && !m.claimed && m.mission.reward.itemId)?.mission;
  const firstReward = firstMission?.reward.itemId ? itemById(firstMission.reward.itemId) : undefined;

  async function next() {
    setError(null);
    if (step === 1) {
      setTouched(true);
      if (nameErr || userErr) return;
    }
    if (step === 3) {
      const err = await complete({ displayName, username, bio: db.profile.bio, visibility: isPublic ? 'publico' : 'privado' }, draft);
      if (err) {
        setError(err);
        return;
      }
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  const showAvatar = step >= 2 && step <= 3;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        {step > 0 && step < 4 ? (
          <Pressable accessibilityRole="button" onPress={() => setStep(step - 1)} style={st.back}>
            <Text style={st.backText}>Voltar</Text>
          </Pressable>
        ) : (
          <View style={st.back} />
        )}
        <Row gap={6} accessibilityLabel={`Etapa ${step + 1} de ${STEPS.length}: ${STEPS[step]}`}>
          {STEPS.map((s, i) => (
            <View key={s} style={[st.dot, i === step && { width: 22, backgroundColor: colors.ink }, i < step && { backgroundColor: colors.primary }]} />
          ))}
        </Row>
        <View style={st.back} />
      </Row>

      {step === 0 && (
        <>
          <View style={[st.stage, { backgroundColor: colors.lilacSoft }]}>
            <View style={st.ring} />
            <View style={st.ball} />
            <View style={StyleSheet.absoluteFill}>
              <PlayerAvatar3D appearance={draft} pedestal="#CDBBF5" />
            </View>
          </View>
          <H1>Sua caminhada vira estilo.</H1>
          <View style={{ gap: 10 }}>
            <Bullet n="1" text="Caminhe ou corra de verdade, no seu ritmo." />
            <Bullet n="2" text="Ganhe XP, moedas e peças de coleção." />
            <Bullet n="3" text="Monte seu look e compartilhe com a galera." />
          </View>
          <Button label="Criar meu personagem" onPress={next} />
        </>
      )}

      {step === 1 && (
        <>
          <H1>Como vamos te chamar?</H1>
          <Field label="Nome" value={displayName} onChangeText={setDisplayName} placeholder="Ex.: Lu" maxLength={30} error={touched ? nameErr : null} />
          <Field
            label="Nome de usuário"
            prefix="@"
            value={username}
            onChangeText={(v) => setUsername(normalizeUsername(v))}
            placeholder="lu.anda"
            maxLength={20}
            autoCapitalize="none"
            error={touched || username.length > 0 ? userErr : null}
            hint="Letras minúsculas, números, ponto e sublinhado."
          />
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={st.strong}>Perfil público</Text>
              <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
                {isPublic ? 'Qualquer pessoa vê seu personagem, nível e conquistas.' : 'Só seguidores que você aprovar veem seu perfil.'} Trajetos nunca aparecem.
              </Body>
            </View>
            <Switch value={isPublic} onValueChange={setIsPublic} trackColor={{ true: colors.primary, false: colors.track }} accessibilityLabel="Perfil público" />
          </Card>
          <Button label="Continuar" onPress={next} />
        </>
      )}

      {showAvatar && (
        <View style={[st.stage, { height: 300, backgroundColor: colors.successSoft }]}>
          <View style={StyleSheet.absoluteFill}>
            <PlayerAvatar3D appearance={draft} pedestal="#B8E8DA" />
          </View>
        </View>
      )}

      {step === 2 && (
        <>
          <Text style={st.label}>Modelo-base</Text>
          <Row>
            {BASE_MODELS.map((b) => (
              <Chip key={b.id} label={b.name} on={draft.baseId === b.id} onPress={() => setDraft({ ...draft, baseId: b.id })} />
            ))}
          </Row>
          <Text style={st.label}>Tom de pele</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {SKIN_TONES.map((c) => (
              <Swatch key={c} color={c} on={draft.skin === c} onPress={() => setDraft({ ...draft, skin: c })} label={`Tom de pele ${c}`} />
            ))}
          </Row>
          <Text style={st.label}>Cabelo</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {HAIR_COLORS.map((c) => (
              <Swatch key={c} color={c} on={draft.hair === c} onPress={() => setDraft({ ...draft, hair: c })} label={`Cor de cabelo ${c}`} />
            ))}
          </Row>
          <Button label="Continuar" onPress={next} />
        </>
      )}

      {step === 3 && (
        <>
          {LOOK_SLOTS.map(({ slot, label }) => (
            <View key={slot} style={{ gap: 8 }}>
              <Text style={st.label}>{label}</Text>
              <Row>
                {STARTERS.filter((i) => i.slot === slot).map((it) => {
                  const on = draft.equipped[slot] === it.id;
                  return (
                    <Pressable
                      key={it.id}
                      accessibilityRole="button"
                      accessibilityLabel={it.name}
                      accessibilityState={{ selected: on }}
                      onPress={() => setDraft({ ...draft, equipped: { ...draft.equipped, [slot]: it.id } })}
                      style={[st.option, on && { borderColor: colors.primary }]}>
                      <Peca item={it} size={52} />
                    </Pressable>
                  );
                })}
              </Row>
            </View>
          ))}
          {error && <Body style={{ color: colors.danger }}>{error}</Body>}
          <Button label="Pronto, esse é meu look" onPress={next} />
        </>
      )}

      {step === 4 && (
        <>
          <H1>Bem-vindo, {db.profile.displayName}!</H1>
          <Body muted>Estas peças já são suas. As próximas você conquista se movendo.</Body>
          <Row style={{ flexWrap: 'wrap' }}>
            {STARTERS.map((it) => (
              <View key={it.id} style={st.gift}>
                <Peca item={it} size={44} />
              </View>
            ))}
          </Row>
          {firstMission && (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.peachSoft }}>
              {firstReward && (
                <View style={[st.gift, { backgroundColor: '#FFFFFF' }]}>
                  <Peca item={firstReward} size={44} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: '#7A4A2E' }}>Sua próxima missão</Text>
                <Text style={st.strong}>{firstMission.name}</Text>
                {firstReward && <Body style={{ fontSize: 12 }}>Recompensa: {firstReward.name}</Body>}
              </View>
            </Card>
          )}
          <Button variant="mint" label="Registrar minha primeira atividade" onPress={() => router.replace('/atividades')} />
          <Button variant="light" label="Ir para o início" onPress={() => router.replace('/')} />
        </>
      )}
    </Screen>
  );
}

function Bullet({ n, text }: { n: string; text: string }) {
  return (
    <Row gap={12}>
      <View style={st.bullet}>
        <Text style={{ fontFamily: fonts.display, fontSize: 15, color: colors.ink }}>{n}</Text>
      </View>
      <Body style={{ flex: 1 }}>{text}</Body>
    </Row>
  );
}

const st = StyleSheet.create({
  back: { minWidth: 64, minHeight: 44, justifyContent: 'center' },
  backText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primaryInk },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  stage: { height: 320, borderRadius: 32, overflow: 'hidden' },
  ring: { position: 'absolute', left: -40, bottom: -70, width: 200, height: 200, borderRadius: 100, borderWidth: 34, borderColor: colors.peach },
  ball: { position: 'absolute', right: 26, top: 26, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.mint },
  pedestal: { position: 'absolute', alignSelf: 'center', bottom: 14, width: 190, height: 34, borderRadius: 95, backgroundColor: '#B8E8DA' },
  stageAvatar: { position: 'absolute', bottom: 22, alignSelf: 'center' },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  strong: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  option: { width: 76, height: 76, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  gift: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  bullet: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.butter, alignItems: 'center', justifyContent: 'center' },
});
