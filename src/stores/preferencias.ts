// Preferências guardadas no aparelho.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const CHAVE = 'ffg:preferencias';

interface Preferencias {
  /** Ao terminar uma atividade aprovada, publica um story com distância e tempo (nunca o trajeto). */
  compartilharAtividades: boolean;
  setCompartilharAtividades(v: boolean): void;
}

export const usePreferencias = create<Preferencias>((set, get) => ({
  compartilharAtividades: true,
  setCompartilharAtividades(v) {
    set({ compartilharAtividades: v });
    void AsyncStorage.setItem(CHAVE, JSON.stringify({ compartilharAtividades: get().compartilharAtividades })).catch(() => undefined);
  },
}));

void AsyncStorage.getItem(CHAVE)
  .then((raw) => {
    if (!raw) return;
    const p = JSON.parse(raw) as { compartilharAtividades?: unknown };
    if (typeof p.compartilharAtividades === 'boolean') usePreferencias.setState({ compartilharAtividades: p.compartilharAtividades });
  })
  .catch(() => undefined);
