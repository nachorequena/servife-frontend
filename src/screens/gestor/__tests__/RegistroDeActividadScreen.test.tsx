import { fireEvent, screen } from '@testing-library/react-native';

import { listarAuditoria, type RegistroDeAuditoria } from '../../../api/gestion';
import type { Pagina } from '../../../api/paginacion';
import { renderPantalla } from '../../../testing/pantalla';
import { RegistroDeActividadScreen } from '../RegistroDeActividadScreen';

jest.mock('../../../api/gestion', () => ({
  ...jest.requireActual('../../../api/gestion'),
  listarAuditoria: jest.fn(),
}));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (efecto: () => void) => {
    require('react').useEffect(efecto, [efecto]);
  },
}));

const mockListar = listarAuditoria as jest.Mock;

function registro(cambios: Partial<RegistroDeAuditoria>): RegistroDeAuditoria {
  return {
    uuid: 'r1',
    creadoEn: '2026-11-30T15:00:00Z',
    accion: 'SERVICIO_CREADO',
    entidad: 'TIPO_SERVICIO',
    entidadUuid: 'e1',
    detalle: 'Pintura',
    actorUuid: 'g1',
    actorRol: 'GESTOR',
    actorNombre: 'Gina Gestora',
    ...cambios,
  };
}

function pagina(contenido: RegistroDeAuditoria[]): Pagina<RegistroDeAuditoria> {
  return { contenido, pagina: 0, tamanio: 20, totalElementos: contenido.length, totalPaginas: 1 };
}

beforeEach(() => mockListar.mockReset());

describe('RegistroDeActividadScreen', () => {
  it('muestra qué se hizo, sobre qué, quién y cuándo en hora de Argentina', async () => {
    mockListar.mockResolvedValue(pagina([registro({})]));
    await renderPantalla(<RegistroDeActividadScreen />);
    expect(await screen.findByText('Tipo de servicio creado')).toBeOnTheScreen();
    expect(screen.getByText('Pintura')).toBeOnTheScreen();
    expect(screen.getByText('Gina Gestora · Gestor')).toBeOnTheScreen();
    expect(screen.getByText(/30\/11\/2026.*12:00/)).toBeOnTheScreen();
    expect(mockListar).toHaveBeenCalledWith({}, { page: 0, size: 20 });
  });

  it('un registro sin usuario identificado lo dice', async () => {
    mockListar.mockResolvedValue(pagina([registro({ actorRol: null, actorNombre: null, actorUuid: null, detalle: null })]));
    await renderPantalla(<RegistroDeActividadScreen />);
    expect(await screen.findByText('Sin usuario identificado')).toBeOnTheScreen();
  });

  it('filtra por acción', async () => {
    mockListar.mockResolvedValue(pagina([registro({})]));
    await renderPantalla(<RegistroDeActividadScreen />);
    await screen.findByText('Pintura');
    await fireEvent.press(screen.getByRole('button', { name: 'Acción' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Ingreso' }));
    expect(mockListar).toHaveBeenLastCalledWith({ accion: 'INGRESO' }, { page: 0, size: 20 });
  });

  it('sin registros muestra el vacío', async () => {
    mockListar.mockResolvedValue(pagina([]));
    await renderPantalla(<RegistroDeActividadScreen />);
    expect(await screen.findByText('No hay actividad registrada.')).toBeOnTheScreen();
  });

  it('si falla la carga permite reintentar', async () => {
    mockListar.mockRejectedValueOnce(new Error('red'));
    mockListar.mockResolvedValue(pagina([registro({})]));
    await renderPantalla(<RegistroDeActividadScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Pintura')).toBeOnTheScreen();
  });
});
