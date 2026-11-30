import { fireEvent, screen } from '@testing-library/react-native';

import { renderPantalla } from '../../../testing/pantalla';
import { RegistrosScreen } from '../RegistrosScreen';

// Cada sección tiene su propio test; acá solo importa cuál se muestra.
jest.mock('../RegistroDeActividad', () => ({
  RegistroDeActividad: () => require('react').createElement(require('react-native').Text, null, 'Sección actividad'),
}));
jest.mock('../LogsTecnicos', () => ({
  LogsTecnicos: () => require('react').createElement(require('react-native').Text, null, 'Sección técnicos'),
}));

describe('RegistrosScreen', () => {
  it('arranca en Actividad y el selector cambia a Técnicos y vuelve', async () => {
    await renderPantalla(<RegistrosScreen />);
    expect(screen.getByText('Sección actividad')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Actividad' }).props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByRole('button', { name: 'Técnicos' }));
    expect(screen.getByText('Sección técnicos')).toBeOnTheScreen();
    expect(screen.queryByText('Sección actividad')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Actividad' }));
    expect(screen.getByText('Sección actividad')).toBeOnTheScreen();
  });
});
