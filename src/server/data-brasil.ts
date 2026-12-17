// Relógio de Brasília para o servidor. As regras do jogo usam "dia" e "semana" no horário local
// (missão diária, ofensiva, loja do dia, limite diário de km). No celular o horário local já é o do
// jogador; no servidor (UTC) não. No pacote da Edge Function, todo `Date` das regras é trocado por
// esta classe (esbuild `define`), que faz as contas como em America/Sao_Paulo (UTC−3, sem horário
// de verão desde 2019). O instante (getTime/toISOString) não muda; só a leitura de dia/hora.
// Quando houver jogadores em outros fusos, guardar o fuso no perfil e usar aqui.

const OFFSET_MS = -3 * 3600_000;
const Real = globalThis.Date;

type Partes = [number, number, number?, number?, number?, number?, number?];

export class DataBR extends Real {
  constructor(...args: unknown[]) {
    if (args.length >= 2) {
      const [y, m, d = 1, h = 0, mi = 0, s = 0, ms = 0] = args as Partes;
      super(Real.UTC(y, m, d, h, mi, s, ms) - OFFSET_MS);
    } else if (args.length === 1) {
      const v = args[0];
      super(v instanceof Real ? v.getTime() : (v as string | number));
    } else {
      super();
    }
  }

  /** Data "deslocada": seus campos UTC são os campos locais de Brasília. */
  private local(): Date {
    return new Real(this.getTime() + OFFSET_MS);
  }
  private aplicar(l: Date): number {
    this.setTime(l.getTime() - OFFSET_MS);
    return this.getTime();
  }

  getFullYear() { return this.local().getUTCFullYear(); }
  getMonth() { return this.local().getUTCMonth(); }
  getDate() { return this.local().getUTCDate(); }
  getDay() { return this.local().getUTCDay(); }
  getHours() { return this.local().getUTCHours(); }
  getMinutes() { return this.local().getUTCMinutes(); }
  getSeconds() { return this.local().getUTCSeconds(); }
  getMilliseconds() { return this.local().getUTCMilliseconds(); }
  getTimezoneOffset() { return -OFFSET_MS / 60000; }

  setFullYear(y: number, m?: number, d?: number) {
    const l = this.local();
    l.setUTCFullYear(y, m ?? l.getUTCMonth(), d ?? l.getUTCDate());
    return this.aplicar(l);
  }
  setMonth(m: number, d?: number) {
    const l = this.local();
    l.setUTCMonth(m, d ?? l.getUTCDate());
    return this.aplicar(l);
  }
  setDate(d: number) {
    const l = this.local();
    l.setUTCDate(d);
    return this.aplicar(l);
  }
  setHours(h: number, mi?: number, s?: number, ms?: number) {
    const l = this.local();
    l.setUTCHours(h, mi ?? l.getUTCMinutes(), s ?? l.getUTCSeconds(), ms ?? l.getUTCMilliseconds());
    return this.aplicar(l);
  }
}
