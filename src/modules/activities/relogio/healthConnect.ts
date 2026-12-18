// Leitura de treinos do Health Connect (Android): corridas e caminhadas gravadas no relógio
// (Garmin, Samsung, Fitbit...) que o app da marca repassou ao celular. Só leitura.
// A biblioteca é carregada sob demanda: no iPhone, na web e em APKs de desenvolvimento antigos
// (sem o módulo nativo) ela não existe, e importar direto derrubaria a tela.
import { Platform, TurboModuleRegistry } from 'react-native';
import type * as HealthConnect from 'react-native-health-connect';
import type { ActivityType } from '@/types';

type Lib = typeof HealthConnect;
let cache: Lib | null | undefined;

function lib(): Lib | null {
  if (cache !== undefined) return cache;
  cache = null;
  // Sem o módulo nativo, carregar a biblioteca lança erro (e o modo de desenvolvimento mostra a tela vermelha).
  if (Platform.OS !== 'android' || !TurboModuleRegistry.get('HealthConnect')) return cache;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cache = require('react-native-health-connect') as Lib;
  } catch {
    cache = null;
  }
  return cache;
}

export type Disponibilidade = 'ok' | 'sem-modulo' | 'instalar' | 'atualizar' | 'indisponivel';

/** O Health Connect pode ser usado neste aparelho? */
export async function disponibilidade(): Promise<Disponibilidade> {
  const hc = lib();
  if (!hc) return Platform.OS === 'android' ? 'sem-modulo' : 'indisponivel';
  try {
    const s = await hc.getSdkStatus();
    if (s === hc.SdkAvailabilityStatus.SDK_AVAILABLE) return (await hc.initialize()) ? 'ok' : 'indisponivel';
    if (s === hc.SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'atualizar';
    return 'instalar';
  } catch {
    return 'sem-modulo';
  }
}

const LER_TREINOS = { accessType: 'read', recordType: 'ExerciseSession' } as const;

export async function temPermissao(): Promise<boolean> {
  const hc = lib();
  if (!hc) return false;
  const dadas = await hc.getGrantedPermissions();
  return dadas.some((p) => p.accessType === 'read' && p.recordType === 'ExerciseSession');
}

/** Abre a tela do sistema para permitir a leitura dos treinos. */
export async function pedirPermissao(): Promise<boolean> {
  const hc = lib();
  if (!hc) return false;
  const dadas = await hc.requestPermission([LER_TREINOS]);
  return dadas.some((p) => p.accessType === 'read' && p.recordType === 'ExerciseSession');
}

export function abrirHealthConnect() {
  lib()?.openHealthConnectSettings();
}

export interface PontoRelogio {
  time: string;
  latitude: number;
  longitude: number;
  horizontalAccuracy?: { inMeters: number };
}

export interface TreinoRelogio {
  id: string;
  /** null: modalidade que não conta (bicicleta, natação...). */
  tipo: ActivityType | null;
  esteira: boolean;
  inicio: string;
  fim: string;
  /** Pacote do app que gravou (ex.: com.garmin.android.apps.connectmobile). */
  origem: string;
  digitado: boolean;
  /** 'ok': trajeto já veio; 'pedir': precisa do consentimento do usuário; 'sem': o app não mandou trajeto. */
  trajeto: 'ok' | 'pedir' | 'sem';
  rota: PontoRelogio[];
}

/** Treinos dos últimos dias, do mais novo para o mais antigo. */
export async function listarTreinos(dias = 7): Promise<TreinoRelogio[]> {
  const hc = lib();
  if (!hc) return [];
  const fim = new Date();
  const ini = new Date(fim.getTime() - dias * 86_400_000);
  const T = hc.ExerciseType;
  const out: TreinoRelogio[] = [];
  let pageToken: string | undefined;
  do {
    const r = await hc.readRecords('ExerciseSession', {
      timeRangeFilter: { operator: 'between', startTime: ini.toISOString(), endTime: fim.toISOString() },
      pageToken,
    });
    for (const s of r.records) {
      const tipo: ActivityType | null =
        s.exerciseType === T.RUNNING || s.exerciseType === T.RUNNING_TREADMILL ? 'corrida'
          : s.exerciseType === T.WALKING || s.exerciseType === T.HIKING ? 'caminhada'
            : null;
      const rota = s.exerciseRoute;
      out.push({
        id: s.metadata?.id ?? `${s.startTime}`,
        tipo,
        esteira: s.exerciseType === T.RUNNING_TREADMILL,
        inicio: s.startTime,
        fim: s.endTime,
        origem: s.metadata?.dataOrigin ?? '',
        digitado: s.metadata?.recordingMethod === 3,
        trajeto: rota?.type === 'DATA' && rota.route.length ? 'ok' : rota?.type === 'CONSENT_REQUIRED' ? 'pedir' : 'sem',
        rota: rota?.type === 'DATA' ? rota.route : [],
      });
    }
    pageToken = r.pageToken || undefined;
  } while (pageToken);
  return out.sort((a, b) => b.inicio.localeCompare(a.inicio));
}

/** Pede ao usuário (tela do sistema) para ler o trajeto de um treino gravado por outro app. */
export async function pedirTrajeto(id: string): Promise<PontoRelogio[]> {
  const hc = lib();
  if (!hc) return [];
  return hc.requestExerciseRoute(id);
}
