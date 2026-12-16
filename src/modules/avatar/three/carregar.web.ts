import { Asset } from 'expo-asset';

// No navegador o loader precisa da URL do arquivo.
export function fonteDoModelo(modulo: number): string {
  return Asset.fromModule(modulo).uri;
}
