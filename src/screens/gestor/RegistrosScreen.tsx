import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip } from '../../components';
import { colores, espaciado } from '../../theme';
import { LogsTecnicos } from './LogsTecnicos';
import { RegistroDeActividad } from './RegistroDeActividad';

type Seccion = 'ACTIVIDAD' | 'TECNICOS';

const SECCIONES: { valor: Seccion; etiqueta: string }[] = [
  { valor: 'ACTIVIDAD', etiqueta: 'Actividad' },
  { valor: 'TECNICOS', etiqueta: 'Técnicos' },
];

/**
 * Tab Registros del gestor (D50). Sin maqueta (D10). Arriba, chips para elegir la sección: Actividad (lo que
 * hicieron los usuarios, E17) o Técnicos (advertencias y errores del backend, E18). Cada sección tiene sus filtros.
 */
export function RegistrosScreen() {
  const [seccion, setSeccion] = useState<Seccion>('ACTIVIDAD');
  return (
    <View style={estilos.pantalla}>
      <View style={estilos.selector} accessibilityRole="radiogroup" accessibilityLabel="Sección">
        {SECCIONES.map((s) => (
          <Chip
            key={s.valor}
            etiqueta={s.etiqueta}
            seleccionado={seccion === s.valor}
            onPress={() => setSeccion(s.valor)}
          />
        ))}
      </View>
      {seccion === 'ACTIVIDAD' ? <RegistroDeActividad /> : <LogsTecnicos />}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  selector: { flexDirection: 'row', gap: espaciado.s, paddingHorizontal: espaciado.l, paddingTop: espaciado.m },
});
