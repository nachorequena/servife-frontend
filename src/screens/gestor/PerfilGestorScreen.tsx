import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '../../components';
import type { GestorStackParams } from '../../navigation/tipos';
import { colores, espaciado } from '../../theme';
import { MiCuenta } from '../compartidas/MiCuenta';

/** Perfil del gestor (provisorio hasta D10): Mi cuenta y la entrada al registro de actividad (D47). */
export function PerfilGestorScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<GestorStackParams>>();
  return (
    <ScrollView contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled">
      <View style={estilos.actividad}>
        <Button
          etiqueta="Ver registro de actividad"
          variante="secundario"
          onPress={() => navigation.navigate('RegistroDeActividad')}
        />
      </View>
      <MiCuenta />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, backgroundColor: colores.fondo },
  actividad: { paddingHorizontal: espaciado.l, paddingTop: espaciado.l },
});
