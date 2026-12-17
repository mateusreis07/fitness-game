// Quando e o que o lembrete diário diz. Função pura (testável); o agendamento fica em lembrete.ts.
import type { Activity } from '@/types';
import { ofensiva } from './habits';

export const HORAS_LEMBRETE = [7, 12, 18, 19, 20, 21];
export const HORA_PADRAO = 19;
/** Passo do ajuste fino do horário, em minutos. */
export const PASSO_MINUTOS = 15;

/** "19:00", "7:30". */
export const formatarHorario = (hora: number, minuto = 0) => `${hora}:${String(minuto).padStart(2, '0')}`;

/** Soma minutos a um horário, dando a volta no dia (23:45 + 15 = 0:00). */
export function somarMinutos(hora: number, minuto: number, delta: number): { hora: number; minuto: number } {
  const total = (((hora * 60 + minuto + delta) % 1440) + 1440) % 1440;
  return { hora: Math.floor(total / 60), minuto: total % 60 };
}
/** Quantos dias à frente ficam agendados (se o app não for aberto, ainda avisa nos próximos dias). */
const DIAS_AGENDADOS = 3;

export interface LembreteAgendado {
  quando: Date;
  titulo: string;
  corpo: string;
}

const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

export function planejarLembretes(activities: Activity[], hora: number, minuto = 0, now = new Date()): LembreteAgendado[] {
  const of = ofensiva(activities, now);
  const hojeNaHora = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hora, minuto);
  // Já fez hoje ou já passou da hora: o próximo aviso é amanhã.
  const comecaAmanha = of.hojeFeito || now >= hojeNaHora;
  const out: LembreteAgendado[] = [];
  for (let i = 0; i < DIAS_AGENDADOS; i++) {
    const offset = (comecaAmanha ? 1 : 0) + i;
    const quando = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hora, minuto);
    let titulo = 'Bora se mexer hoje?';
    let corpo = 'Uma caminhada curta já começa uma nova ofensiva.';
    if (i === 0) {
      // Ofensiva que estará em jogo no dia do aviso.
      const emJogo = offset === 0 ? of.atual : of.hojeFeito ? of.atual : 0;
      if (emJogo > 0) {
        titulo = `Sua ofensiva de ${dias(emJogo)} está em jogo`;
        corpo = 'Faça uma atividade até a meia-noite para não perder a sequência.';
      }
    }
    out.push({ quando, titulo, corpo });
  }
  return out;
}
