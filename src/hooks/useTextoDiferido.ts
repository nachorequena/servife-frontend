import { useEffect, useState } from 'react';

/** Espera entre la última tecla y la búsqueda. */
export const ESPERA_DE_BUSQUEDA_MS = 400;

/**
 * Búsqueda que se aplica sola mientras se escribe: devuelve el texto sin espacios de los costados un rato después
 * de la última tecla, o undefined si quedó vacío (eso es al instante, así "Limpiar filtros" no espera).
 */
export function useTextoDiferido(texto: string, espera = ESPERA_DE_BUSQUEDA_MS): string | undefined {
  const limpio = texto.trim();
  const [diferido, setDiferido] = useState<string | undefined>(limpio === '' ? undefined : limpio);

  useEffect(() => {
    if (limpio === '') {
      setDiferido(undefined);
      return;
    }
    const temporizador = setTimeout(() => setDiferido(limpio), espera);
    return () => clearTimeout(temporizador);
  }, [limpio, espera]);

  return diferido;
}
