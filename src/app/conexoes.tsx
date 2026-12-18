// Seguidores ou "seguindo" de uma pessoa (a sua ou a de outro perfil que você pode ver).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Body, Button, Chip, H1, Row, Screen } from '@/components/ui';
import { LinhaPessoa } from '@/modules/social/LinhaPessoa';
import * as social from '@/services/social';
import type { PerfilPublico } from '@/services/social';
import { useSocial } from '@/stores/social';

type Tipo = 'seguidores' | 'seguindo';

export default function Conexoes() {
  const params = useLocalSearchParams<{ userId: string; username: string; tipo: Tipo }>();
  const [tipo, setTipo] = useState<Tipo>(params.tipo === 'seguindo' ? 'seguindo' : 'seguidores');
  const [lista, setLista] = useState<{ tipo: Tipo; pessoas: PerfilPublico[] } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/social'));

  useEffect(() => {
    void useSocial.getState().garantirSigo();
  }, []);

  useEffect(() => {
    let vivo = true;
    social
      .conexoes(params.userId, tipo)
      .then((pessoas) => vivo && (setErro(null), setLista({ tipo, pessoas })))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, [params.userId, tipo]);

  const pessoas = lista?.tipo === tipo ? lista.pessoas : null;
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>@{params.username}</H1>
        <Button small variant="light" label="Fechar" onPress={fechar} />
      </Row>
      <Row gap={8}>
        <Chip label="Seguidores" on={tipo === 'seguidores'} onPress={() => setTipo('seguidores')} />
        <Chip label="Seguindo" on={tipo === 'seguindo'} onPress={() => setTipo('seguindo')} />
      </Row>
      {erro && <Body muted>{erro}</Body>}
      {!erro && pessoas === null && <Body muted>Carregando…</Body>}
      {pessoas?.length === 0 && <Body muted>{tipo === 'seguidores' ? 'Ninguém segue ainda.' : 'Ainda não segue ninguém.'}</Body>}
      {pessoas?.map((p) => (
        <LinhaPessoa key={p.userId} p={p} />
      ))}
    </Screen>
  );
}
