import { fireEvent, screen } from '@testing-library/react-native';

import { listarTrabajoPorPrestador, type TrabajoDePrestador } from '../../../api/gestion';
import type { Pagina } from '../../../api/paginacion';
import { renderPantalla } from '../../../testing/pantalla';
import { TrabajoPorPrestadorScreen } from '../TrabajoPorPrestadorScreen';

jest.mock('../../../api/gestion', () => ({ listarTrabajoPorPrestador: jest.fn() }));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (efecto: () => void) => {
    require('react').useEffect(efecto, [efecto]);
  },
}));

const mockListar = listarTrabajoPorPrestador as jest.Mock;

const PEDRO: TrabajoDePrestador = {
  uuid: 'p1',
  nombre: 'Pedro Gas',
  solicitudes: 3,
  realizados: 1,
  porServicio: [
    { servicio: 'Gas', solicitudes: 2, realizados: 1 },
    { servicio: 'Plomería', solicitudes: 1, realizados: 0 },
  ],
};

function pagina(contenido: TrabajoDePrestador[]): Pagina<TrabajoDePrestador> {
  return { contenido, pagina: 0, tamanio: 20, totalElementos: contenido.length, totalPaginas: 1 };
}

beforeEach(() => mockListar.mockReset());

describe('TrabajoPorPrestadorScreen', () => {
  it('muestra cada prestador con su trabajo por servicio', async () => {
    mockListar.mockResolvedValue(pagina([PEDRO]));
    await renderPantalla(<TrabajoPorPrestadorScreen />);
    expect(await screen.findByText('Pedro Gas')).toBeOnTheScreen();
    expect(screen.getByText('3 solicitudes · 1 realizada')).toBeOnTheScreen();
    expect(screen.getByLabelText('Gas: 2 · 1 realizado')).toBeOnTheScreen();
    expect(screen.getByLabelText('Plomería: 1 · 0 realizados')).toBeOnTheScreen();
    expect(mockListar).toHaveBeenCalledWith({ desde: expect.stringMatching(/^\d{4}-\d{2}-01$/) }, { page: 0, size: 20 });
  });

  it('al elegir otro período vuelve a pedir', async () => {
    mockListar.mockResolvedValue(pagina([PEDRO]));
    await renderPantalla(<TrabajoPorPrestadorScreen />);
    await screen.findByText('Pedro Gas');
    await fireEvent.press(screen.getByRole('button', { name: 'Últimos 12 meses' }));
    expect(mockListar).toHaveBeenCalledTimes(2);
    expect(mockListar.mock.calls[1][0]).not.toEqual(mockListar.mock.calls[0][0]);
  });

  it('sin solicitudes muestra el vacío', async () => {
    mockListar.mockResolvedValue(pagina([]));
    await renderPantalla(<TrabajoPorPrestadorScreen />);
    expect(await screen.findByText('Ningún prestador tuvo solicitudes en este período.')).toBeOnTheScreen();
  });

  it('si falla la carga permite reintentar', async () => {
    mockListar.mockRejectedValueOnce(new Error('red'));
    mockListar.mockResolvedValue(pagina([PEDRO]));
    await renderPantalla(<TrabajoPorPrestadorScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Pedro Gas')).toBeOnTheScreen();
  });
});
