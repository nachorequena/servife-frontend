import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { listarAuditoria, type RegistroDeAuditoria } from '../../../api/gestion';
import type { Pagina } from '../../../api/paginacion';
import { renderPantalla } from '../../../testing/pantalla';
import { RegistroDeActividad } from '../RegistroDeActividad';

jest.mock('../../../api/gestion', () => ({
  ...jest.requireActual('../../../api/gestion'),
  listarAuditoria: jest.fn(),
}));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (efecto: () => void) => {
    require('react').useEffect(efecto, [efecto]);
  },
}));
/** El calendario nativo no corre en Jest: se reemplaza por un campo de texto con la misma interfaz. */
jest.mock('../../../components/SelectorDeFecha', () => ({
  SelectorDeFecha: ({ etiqueta, value, onChange, minimo, maximo }: Record<string, string & ((v?: string) => void)>) => {
    const React = require('react');
    const { TextInput } = require('react-native');
    return React.createElement(TextInput, {
      accessibilityLabel: etiqueta,
      value,
      onChangeText: onChange,
      placeholder: `${minimo}|${maximo}`,
    });
  },
}));
jest.mock('../../../utils/formato', () => ({
  ...jest.requireActual('../../../utils/formato'),
  hoyEnArgentina: () => '2026-11-30',
}));

const mockListar = listarAuditoria as jest.Mock;
const PRIMERA = { page: 0, size: 20 };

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

describe('RegistroDeActividad', () => {
  it('muestra qué se hizo, sobre qué, quién y cuándo en hora de Argentina', async () => {
    mockListar.mockResolvedValue(pagina([registro({})]));
    await renderPantalla(<RegistroDeActividad />);
    expect(await screen.findByText('Tipo de servicio creado')).toBeOnTheScreen();
    expect(screen.getByText('Pintura')).toBeOnTheScreen();
    expect(screen.getByText('Gina Gestora · Gestor')).toBeOnTheScreen();
    expect(screen.getByText(/30\/11\/2026.*12:00/)).toBeOnTheScreen();
    expect(mockListar).toHaveBeenCalledWith({ texto: undefined }, PRIMERA);
  });

  it('un registro sin usuario identificado lo dice', async () => {
    mockListar.mockResolvedValue(pagina([registro({ actorRol: null, actorNombre: null, actorUuid: null, detalle: null })]));
    await renderPantalla(<RegistroDeActividad />);
    expect(await screen.findByText('Sin usuario identificado')).toBeOnTheScreen();
  });

  it('busca por quién lo hizo mientras se escribe', async () => {
    mockListar.mockResolvedValue(pagina([registro({})]));
    await renderPantalla(<RegistroDeActividad />);
    await screen.findByText('Pintura');
    expect(screen.getByLabelText('Buscar por quién lo hizo').props.maxLength).toBe(120);
    await fireEvent.changeText(screen.getByLabelText('Buscar por quién lo hizo'), '  gina ');
    await waitFor(() => expect(mockListar).toHaveBeenLastCalledWith({ texto: 'gina' }, PRIMERA));
  });

  it('acción, rol y fechas se eligen en una hoja y quedan como chips que se pueden quitar', async () => {
    mockListar.mockResolvedValue(pagina([registro({})]));
    await renderPantalla(<RegistroDeActividad />);
    await screen.findByText('Pintura');
    await fireEvent.press(screen.getByRole('button', { name: 'Filtros' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ingreso' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Clientes' }));
    await fireEvent.changeText(screen.getByLabelText('Desde'), '2026-11-01');
    // Hasta no puede ser anterior a Desde ni posterior a hoy.
    expect(screen.getByLabelText('Hasta').props.placeholder).toBe('2026-11-01|2026-11-30');
    await fireEvent.changeText(screen.getByLabelText('Hasta'), '2026-11-15');
    expect(mockListar).toHaveBeenCalledTimes(1); // nada cambia hasta aplicar
    await fireEvent.press(screen.getByRole('button', { name: 'Aplicar' }));

    await waitFor(() =>
      expect(mockListar).toHaveBeenLastCalledWith(
        { accion: 'INGRESO', rol: 'CLIENTE', desde: '2026-11-01', hasta: '2026-11-15', texto: undefined },
        PRIMERA,
      ),
    );
    expect(screen.getByRole('button', { name: 'Filtros (4)' })).toBeOnTheScreen();
    expect(screen.getByText('Desde 01/11/2026 ✕')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Quitar filtro de rol' }));
    await waitFor(() => expect(mockListar).toHaveBeenLastCalledWith(expect.objectContaining({ rol: undefined, accion: 'INGRESO' }), PRIMERA));
    expect(screen.getByRole('button', { name: 'Filtros (3)' })).toBeOnTheScreen();
  });

  it('sin registros muestra el vacío, y con filtros ofrece limpiarlos', async () => {
    mockListar.mockResolvedValue(pagina([]));
    await renderPantalla(<RegistroDeActividad />);
    expect(await screen.findByText('No hay actividad registrada.')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Buscar por quién lo hizo'), 'nadie');
    expect(await screen.findByText('No hay actividad con esos filtros.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByLabelText('Buscar por quién lo hizo').props.value).toBe('');
    expect(await screen.findByText('No hay actividad registrada.')).toBeOnTheScreen();
  });

  it('si falla la carga permite reintentar', async () => {
    mockListar.mockRejectedValueOnce(new Error('red'));
    mockListar.mockResolvedValue(pagina([registro({})]));
    await renderPantalla(<RegistroDeActividad />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Pintura')).toBeOnTheScreen();
  });
});
