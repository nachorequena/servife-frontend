import { act, renderHook } from '@testing-library/react-native';

import { ESPERA_DE_BUSQUEDA_MS, useTextoDiferido } from '../useTextoDiferido';

describe('useTextoDiferido', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('devuelve el texto recortado recién después de la espera', async () => {
    const { result, rerender } = await renderHook(({ texto }: { texto: string }) => useTextoDiferido(texto), { initialProps: { texto: '' } });
    expect(result.current).toBeUndefined();

    await rerender({ texto: '  ana ' });
    expect(result.current).toBeUndefined();
    await act(async () => {
      jest.advanceTimersByTime(ESPERA_DE_BUSQUEDA_MS);
    });
    expect(result.current).toBe('ana');
  });

  it('cada tecla reinicia la espera', async () => {
    const { result, rerender } = await renderHook(({ texto }: { texto: string }) => useTextoDiferido(texto), { initialProps: { texto: '' } });
    await rerender({ texto: 'an' });
    await act(async () => {
      jest.advanceTimersByTime(ESPERA_DE_BUSQUEDA_MS - 1);
    });
    await rerender({ texto: 'ana' });
    await act(async () => {
      jest.advanceTimersByTime(ESPERA_DE_BUSQUEDA_MS - 1);
    });
    expect(result.current).toBeUndefined();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe('ana');
  });

  it('vaciar el campo se aplica al instante', async () => {
    const { result, rerender } = await renderHook(({ texto }: { texto: string }) => useTextoDiferido(texto), { initialProps: { texto: 'ana' } });
    expect(result.current).toBe('ana');
    await rerender({ texto: '   ' });
    expect(result.current).toBeUndefined();
  });
});
