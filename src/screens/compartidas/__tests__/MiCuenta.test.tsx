import { render, screen, userEvent } from '@testing-library/react-native';

import { ApiError } from '../../../api/errores';
import { actualizarMiUsuario, cambiarContrasenia, type Usuario } from '../../../api/identidad';
import { PerfilClienteScreen } from '../../cliente/PerfilClienteScreen';
import { PerfilGestorScreen } from '../../gestor/PerfilGestorScreen';
import { PerfilPropioScreen } from '../../prestador/PerfilPropioScreen';
import { MiCuenta } from '../MiCuenta';

jest.mock('../../prestador/MiServicio', () => ({ MiServicio: () => null }));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
}));
// Mis direcciones tiene su propio test; acá solo importa que aparezca para el cliente.
jest.mock('../../cliente/MisDirecciones', () => ({
  MisDirecciones: () => require('react').createElement(require('react-native').Text, null, 'Mis direcciones'),
}));
/** El calendario nativo no corre en Jest: se reemplaza por un campo de texto con la misma interfaz. */
jest.mock('../../../components/SelectorDeFecha', () => ({
  SelectorDeFecha: ({ etiqueta, value, onChange, maximo, inicial, onQuitar, error }: Record<string, string & ((v?: string) => void)>) => {
    const React = require('react');
    const { Pressable, Text, TextInput } = require('react-native');
    return React.createElement(
      React.Fragment,
      null,
      React.createElement(TextInput, {
        accessibilityLabel: etiqueta,
        value,
        onChangeText: onChange,
        placeholder: `${inicial}|${maximo}`,
      }),
      value !== '' && onQuitar && React.createElement(Pressable, { onPress: onQuitar }, React.createElement(Text, null, 'Quitar fecha')),
      error !== undefined && React.createElement(Text, null, error),
    );
  },
}));
jest.mock('../../../utils/formato', () => ({
  ...jest.requireActual('../../../utils/formato'),
  hoyEnArgentina: () => '2026-10-08',
}));

jest.mock('../../../api/identidad', () => ({
  actualizarMiUsuario: jest.fn(),
  cambiarContrasenia: jest.fn(),
}));

const mockActualizarUsuario = jest.fn();
const mockIngresar = jest.fn();
const mockCerrar = jest.fn();
let mockUsuario: Usuario;
jest.mock('../../../store/sesion', () => ({
  useSesion: () => ({
    sesion: { rol: mockUsuario.rol, usuario: mockUsuario },
    actualizarUsuario: mockActualizarUsuario,
    ingresar: mockIngresar,
    cerrar: mockCerrar,
  }),
}));

const mockA6 = actualizarMiUsuario as jest.Mock;
const mockA7 = cambiarContrasenia as jest.Mock;

const cliente: Usuario = {
  uuid: 'u1',
  rol: 'CLIENTE',
  nombreApellido: 'Ana Pérez',
  email: 'ana@mail.com',
  telefono: '3425551234',
  direccion: 'Calle 1',
  fecNacimiento: '1990-05-17',
  estadoValidacion: null,
};

beforeEach(() => {
  mockA6.mockReset();
  mockA7.mockReset();
  mockActualizarUsuario.mockReset();
  mockIngresar.mockReset().mockResolvedValue(undefined);
  mockCerrar.mockReset().mockResolvedValue(undefined);
  mockUsuario = cliente;
});

describe('MiCuenta', () => {
  it('carga los datos del usuario de la sesión y avisa que es provisoria', async () => {
    await render(<MiCuenta />);
    expect(screen.getByText('Pantalla provisoria: sin diseño en la maqueta (D10).')).toBeTruthy();
    expect(screen.getByLabelText('Nombre y apellido').props.value).toBe('Ana Pérez');
    expect(screen.getByLabelText('Teléfono').props.value).toBe('3425551234');
    // El cliente maneja la dirección en Mis direcciones; A6 reenvía su principal tal cual.
    expect(screen.queryByLabelText('Dirección')).toBeNull();
    expect(screen.getByText('Mis direcciones')).toBeTruthy();
    expect(screen.getByLabelText('Fecha de nacimiento').props.value).toBe('1990-05-17');
    expect(screen.queryByText(/Estado de validación/)).toBeNull();
  });

  it('guardar llama A6, actualiza la sesión y confirma; los vacíos van como null', async () => {
    const guardado = { ...cliente, nombreApellido: 'Ana M', telefono: null };
    mockA6.mockResolvedValue(guardado);
    await render(<MiCuenta />);
    const usuario = userEvent.setup();
    await usuario.clear(screen.getByLabelText('Nombre y apellido'));
    await usuario.type(screen.getByLabelText('Nombre y apellido'), 'Ana M');
    await usuario.clear(screen.getByLabelText('Teléfono'));
    await usuario.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(mockA6).toHaveBeenCalledWith({
      nombreApellido: 'Ana M',
      telefono: null,
      direccion: 'Calle 1',
      fecNacimiento: '1990-05-17',
    });
    expect(mockActualizarUsuario).toHaveBeenCalledWith(guardado);
    expect(await screen.findByText('Datos guardados.')).toBeTruthy();
  });

  it('la fecha de nacimiento abre en el año 2000 y no deja elegir hoy ni el futuro', async () => {
    await render(<MiCuenta />);
    expect(screen.getByLabelText('Fecha de nacimiento').props.placeholder).toBe('2000-01-01|2026-10-07');
  });

  it('Quitar fecha manda la fecha de nacimiento como null', async () => {
    mockA6.mockResolvedValue({ ...cliente, fecNacimiento: null });
    await render(<MiCuenta />);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByText('Quitar fecha'));
    await usuario.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(mockA6).toHaveBeenCalledWith({
      nombreApellido: 'Ana Pérez',
      telefono: '3425551234',
      direccion: 'Calle 1',
      fecNacimiento: null,
    });
  });

  it('el error del backend en la fecha de nacimiento sale bajo el campo', async () => {
    mockA6.mockRejectedValue(
      new ApiError(400, 'VALIDACION', 'Datos inválidos', [{ campo: 'fecNacimiento', detalle: 'tiene que ser una fecha pasada' }]),
    );
    await render(<MiCuenta />);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('tiene que ser una fecha pasada')).toBeTruthy();
  });

  it('un error de red al guardar avisa y no toca la sesión', async () => {
    mockA6.mockRejectedValue(new TypeError('Network request failed'));
    await render(<MiCuenta />);
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    expect(mockActualizarUsuario).not.toHaveBeenCalled();
  });

  it('el gestor no ve teléfono, dirección ni fecha, y manda solo el nombre', async () => {
    mockUsuario = { ...cliente, rol: 'GESTOR', telefono: null, direccion: null, fecNacimiento: null };
    mockA6.mockResolvedValue(mockUsuario);
    await render(<MiCuenta />);
    expect(screen.queryByLabelText('Teléfono')).toBeNull();
    expect(screen.queryByLabelText('Dirección')).toBeNull();
    expect(screen.queryByLabelText('Fecha de nacimiento')).toBeNull();
    const usuario = userEvent.setup();
    await usuario.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(mockA6).toHaveBeenCalledWith({ nombreApellido: 'Ana Pérez' });
  });

  it('el prestador ve su estado de validación', async () => {
    mockUsuario = { ...cliente, rol: 'PRESTADOR', estadoValidacion: 'PENDIENTE' };
    await render(<MiCuenta />);
    expect(screen.getByText('Estado de validación: Pendiente')).toBeTruthy();
  });

  it('el prestador sigue editando su dirección acá y no ve Mis direcciones', async () => {
    mockUsuario = { ...cliente, rol: 'PRESTADOR', estadoValidacion: 'APROBADO' };
    await render(<MiCuenta />);
    expect(screen.getByLabelText('Dirección').props.value).toBe('Calle 1');
    expect(screen.queryByText('Mis direcciones')).toBeNull();
  });

  describe('cambiar contraseña', () => {
    async function completar(actual: string, nueva: string, repetir: string) {
      const usuario = userEvent.setup();
      await usuario.type(screen.getByLabelText('Contraseña actual'), actual);
      await usuario.type(screen.getByLabelText('Contraseña nueva'), nueva);
      await usuario.type(screen.getByLabelText('Repetir contraseña'), repetir);
      await usuario.press(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    }

    it('llama A7, vuelve a ingresar con la contraseña nueva, confirma y limpia los campos', async () => {
      mockA7.mockResolvedValue(undefined);
      await render(<MiCuenta />);
      await completar('vieja1234', 'nueva1234', 'nueva1234');
      expect(mockA7).toHaveBeenCalledWith({ contraseniaActual: 'vieja1234', contraseniaNueva: 'nueva1234' });
      expect(await screen.findByText('Contraseña actualizada.')).toBeTruthy();
      expect(mockIngresar).toHaveBeenCalledWith('ana@mail.com', 'nueva1234', mockUsuario.rol);
      expect(mockCerrar).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Contraseña actual').props.value).toBe('');
      expect(screen.getByLabelText('Contraseña nueva').props.value).toBe('');
      expect(screen.getByLabelText('Repetir contraseña').props.value).toBe('');
    });

    it('si no puede ingresar de nuevo, avisa y cierra la sesión', async () => {
      mockA7.mockResolvedValue(undefined);
      mockIngresar.mockRejectedValue(new TypeError('Network request failed'));
      await render(<MiCuenta />);
      await completar('vieja1234', 'nueva1234', 'nueva1234');
      expect(await screen.findByText('Contraseña actualizada. Ingresá de nuevo.')).toBeTruthy();
      expect(mockIngresar).toHaveBeenCalledWith('ana@mail.com', 'nueva1234', mockUsuario.rol);
      expect(mockCerrar).toHaveBeenCalledTimes(1);
    });

    it('si A7 falla no vuelve a ingresar', async () => {
      mockA7.mockRejectedValue(new TypeError('Network request failed'));
      await render(<MiCuenta />);
      await completar('vieja1234', 'nueva1234', 'nueva1234');
      expect(await screen.findByText('No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
      expect(mockIngresar).not.toHaveBeenCalled();
    });

    it('valida la regla y que coincidan antes de llamar', async () => {
      await render(<MiCuenta />);
      await completar('vieja1234', 'corta', 'otra');
      expect(screen.getByText('mínimo 8 caracteres, con al menos una letra y un número')).toBeTruthy();
      expect(screen.getByText('No coinciden')).toBeTruthy();
      expect(mockA7).not.toHaveBeenCalled();
    });

    it('contraseniaActual mala muestra "no coincide" bajo Contraseña actual', async () => {
      mockA7.mockRejectedValue(
        new ApiError(400, 'VALIDACION', 'Datos inválidos.', [{ campo: 'contraseniaActual', detalle: 'no coincide' }]),
      );
      await render(<MiCuenta />);
      await completar('mala12345', 'nueva1234', 'nueva1234');
      expect(await screen.findByText('no coincide')).toBeTruthy();
      expect(screen.queryByText('Contraseña actualizada.')).toBeNull();
    });
  });
});

describe('pantallas de perfil', () => {
  it('el cliente muestra Mi cuenta con un solo Cerrar sesión y sin PantallaPendiente', async () => {
    await render(<PerfilClienteScreen />);
    expect(screen.getByLabelText('Nombre y apellido')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Cerrar sesión' })).toHaveLength(1);
    expect(screen.queryByText(/Endpoints:/)).toBeNull();
  });

  it('el gestor muestra Mi cuenta con un solo Cerrar sesión y sin PantallaPendiente', async () => {
    mockUsuario = { ...cliente, rol: 'GESTOR' };
    await render(<PerfilGestorScreen />);
    expect(screen.getByLabelText('Nombre y apellido')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Cerrar sesión' })).toHaveLength(1);
    expect(screen.queryByText(/Endpoints:/)).toBeNull();
  });

  it('el gestor entra al registro de actividad desde su perfil', async () => {
    mockUsuario = { ...cliente, rol: 'GESTOR' };
    await render(<PerfilGestorScreen />);
    await userEvent.setup().press(screen.getByRole('button', { name: 'Ver registro de actividad' }));
    expect(mockNavigate).toHaveBeenCalledWith('RegistroDeActividad');
  });

  it('el prestador muestra Mi cuenta, con un solo Cerrar sesión', async () => {
    mockUsuario = { ...cliente, rol: 'PRESTADOR', estadoValidacion: 'APROBADO' };
    await render(<PerfilPropioScreen />);
    expect(screen.getByText('Estado de validación: Aprobado')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Cerrar sesión' })).toHaveLength(1);
  });
});
