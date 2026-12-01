import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { listarLogsTecnicos, type LogTecnico } from '../../../api/gestion';
import type { Pagina } from '../../../api/paginacion';
import { renderPantalla } from '../../../testing/pantalla';
import { LogsTecnicos } from '../LogsTecnicos';

jest.mock('../../../api/gestion', () => ({
  ...jest.requireActual('../../../api/gestion'),
  listarLogsTecnicos: jest.fn(),
}));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (efecto: () => void) => {
    require('react').useEffect(efecto, [efecto]);
  },
}));

const mockListar = listarLogsTecnicos as jest.Mock;
const PRIMERA = { page: 0, size: 20 };

function log(cambios: Partial<LogTecnico>): LogTecnico {
  return {
    secuencia: 1,
    instante: '2026-11-30T15:00:00Z',
    nivel: 'ERROR',
    logger: 'ManejadorGlobalDeErrores',
    mensaje: 'Error no manejado en /api/v1/solicitudes',
    detalle: 'java.lang.IllegalStateException: algo falló\n\tat Clase.metodo(Clase.java:10)',
    ...cambios,
  };
}

function pagina(contenido: LogTecnico[]): Pagina<LogTecnico> {
  return { contenido, pagina: 0, tamanio: 20, totalElementos: contenido.length, totalPaginas: 1 };
}

beforeEach(() => mockListar.mockReset());

describe('LogsTecnicos', () => {
  it('muestra nivel, hora en Argentina, mensaje y logger', async () => {
    mockListar.mockResolvedValue(pagina([log({}), log({ secuencia: 2, nivel: 'WARN', mensaje: 'No se pudo borrar', detalle: null })]));
    await renderPantalla(<LogsTecnicos />);
    expect(await screen.findByText('Error no manejado en /api/v1/solicitudes')).toBeOnTheScreen();
    expect(screen.getByText('Error')).toBeOnTheScreen();
    expect(screen.getByText('Advertencia')).toBeOnTheScreen();
    expect(screen.getAllByText(/30\/11\/2026.*12:00/)).toHaveLength(2);
    expect(screen.getAllByText('ManejadorGlobalDeErrores')).toHaveLength(2);
    expect(mockListar).toHaveBeenCalledWith({ nivel: undefined, texto: undefined }, PRIMERA);
  });

  it('el detalle se despliega al tocar la tarjeta, y solo si hay', async () => {
    mockListar.mockResolvedValue(pagina([log({})]));
    await renderPantalla(<LogsTecnicos />);
    await screen.findByText('Ver detalle');
    expect(screen.queryByText(/IllegalStateException/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /Ver detalle$/ }));
    expect(screen.getByText(/IllegalStateException: algo falló/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /Ocultar detalle$/ }));
    expect(screen.queryByText(/IllegalStateException/)).toBeNull();
  });

  it('filtra por nivel con los chips y busca mientras se escribe', async () => {
    mockListar.mockResolvedValue(pagina([log({})]));
    await renderPantalla(<LogsTecnicos />);
    await screen.findByText('Error no manejado en /api/v1/solicitudes');
    await fireEvent.press(screen.getByRole('button', { name: 'Errores' }));
    await waitFor(() => expect(mockListar).toHaveBeenLastCalledWith({ nivel: 'ERROR', texto: undefined }, PRIMERA));
    await fireEvent.changeText(screen.getByLabelText('Buscar en los mensajes'), ' smtp ');
    await waitFor(() => expect(mockListar).toHaveBeenLastCalledWith({ nivel: 'ERROR', texto: 'smtp' }, PRIMERA));
    await fireEvent.press(screen.getByRole('button', { name: 'Todos' }));
    await waitFor(() => expect(mockListar).toHaveBeenLastCalledWith({ nivel: undefined, texto: 'smtp' }, PRIMERA));
  });

  it('sin logs lo explica, y con filtros ofrece limpiarlos', async () => {
    mockListar.mockResolvedValue(pagina([]));
    await renderPantalla(<LogsTecnicos />);
    expect(await screen.findByText('No hay advertencias ni errores desde que arrancó el servidor.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Advertencias' }));
    expect(await screen.findByText('No hay logs con esos filtros.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Limpiar filtros' }));
    await waitFor(() => expect(mockListar).toHaveBeenLastCalledWith({ nivel: undefined, texto: undefined }, PRIMERA));
  });

  it('si falla la carga permite reintentar', async () => {
    mockListar.mockRejectedValueOnce(new Error('red'));
    mockListar.mockResolvedValue(pagina([log({})]));
    await renderPantalla(<LogsTecnicos />);
    expect(await screen.findByText('No pudimos cargar los logs.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Error no manejado en /api/v1/solicitudes')).toBeOnTheScreen();
  });
});
