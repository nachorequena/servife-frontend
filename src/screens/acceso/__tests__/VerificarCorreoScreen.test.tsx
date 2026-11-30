import { fireEvent, screen } from '@testing-library/react-native';

import { ApiError } from '../../../api/errores';
import { reenviarCodigoDeVerificacion, verificarCorreo } from '../../../api/identidad';
import { renderPantalla } from '../../../testing/pantalla';
import { VerificarCorreoScreen } from '../VerificarCorreoScreen';

jest.mock('../../../api/identidad', () => ({ verificarCorreo: jest.fn(), reenviarCodigoDeVerificacion: jest.fn() }));

const mockVerificar = verificarCorreo as jest.Mock;
const mockReenviar = reenviarCodigoDeVerificacion as jest.Mock;
const navigation = { popTo: jest.fn() } as any;

const montar = (aviso?: string) =>
  renderPantalla(
    <VerificarCorreoScreen navigation={navigation} route={{ params: { email: 'ana@mail.com', aviso } } as any} />,
  );

async function cargar(codigo: string) {
  await fireEvent.changeText(screen.getByLabelText('Código'), codigo);
  await fireEvent.press(screen.getByRole('button', { name: 'Verificar' }));
}

beforeEach(() => {
  mockVerificar.mockReset().mockResolvedValue(undefined);
  mockReenviar.mockReset().mockResolvedValue(undefined);
  navigation.popTo.mockReset();
});

describe('VerificarCorreoScreen', () => {
  it('verifica con el código y vuelve a Ingresar con el aviso', async () => {
    await montar();
    expect(screen.getByText('ana@mail.com')).toBeOnTheScreen();
    await cargar('123456');
    expect(mockVerificar).toHaveBeenCalledWith({ email: 'ana@mail.com', codigo: '123456' });
    expect(navigation.popTo).toHaveBeenCalledWith('Ingresar', {
      aviso: 'Correo verificado. Ingresá con tu contraseña.',
    });
  });

  it('usa el aviso que le pasa el registro', async () => {
    await montar('Cuenta creada. Un gestor va a validar tu perfil.');
    await cargar('123456');
    expect(navigation.popTo).toHaveBeenCalledWith('Ingresar', {
      aviso: 'Cuenta creada. Un gestor va a validar tu perfil.',
    });
  });

  it('un código incompleto no llama a la API', async () => {
    await montar();
    await cargar('12');
    expect(screen.getByText('El código tiene 6 dígitos.')).toBeOnTheScreen();
    expect(mockVerificar).not.toHaveBeenCalled();
  });

  it('muestra el código inválido bajo el campo y no sale de la pantalla', async () => {
    mockVerificar.mockRejectedValue(new ApiError(400, 'CODIGO_INVALIDO', 'El código no es válido o venció. Pedí uno nuevo.'));
    await montar();
    await cargar('000000');
    expect(await screen.findByText('El código no es válido o venció. Pedí uno nuevo.')).toBeOnTheScreen();
    expect(navigation.popTo).not.toHaveBeenCalled();
  });

  it('reenvía el código y lo confirma', async () => {
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Reenviar código' }));
    expect(mockReenviar).toHaveBeenCalledWith({ email: 'ana@mail.com' });
    expect(await screen.findByText('Te mandamos un código nuevo.')).toBeOnTheScreen();
  });
});
