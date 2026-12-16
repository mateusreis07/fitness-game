// Livro-razão de XP e moedas: o saldo é sempre a soma das transações (auditável).
// Toda escrita passa por uma chave de idempotência, então repetir a mesma operação não
// credita nem debita duas vezes.
import type { CurrencyKind, LedgerEntry } from '@/types';
import { uid } from '@/utils/id';

export const balance = (ledger: LedgerEntry[], kind: CurrencyKind): number =>
  ledger.reduce((sum, e) => (e.kind === kind ? sum + e.amount : sum), 0);

export const hasKey = (ledger: LedgerEntry[], key: string): boolean =>
  ledger.some((e) => e.idempotencyKey === key);

/** Devolve o razão com a nova entrada, ou o mesmo razão se a chave já foi usada. */
export function post(
  ledger: LedgerEntry[],
  entry: Omit<LedgerEntry, 'id' | 'createdAt' | 'idempotencyKey'> & { idempotencyKey: string },
  now: Date,
): LedgerEntry[] {
  if (entry.amount === 0 || hasKey(ledger, entry.idempotencyKey)) return ledger;
  return [...ledger, { ...entry, id: uid(), createdAt: now.toISOString() }];
}
