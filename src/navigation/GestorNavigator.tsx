import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { Campanita } from '../components/Campanita';
import { AvisosScreen } from '../screens/compartidas/AvisosScreen';
import { DashboardScreen } from '../screens/gestor/DashboardScreen';
import { ExpedienteScreen } from '../screens/gestor/ExpedienteScreen';
import { FormularioTipoServicio } from '../screens/gestor/FormularioTipoServicio';
import { FormularioUsuario } from '../screens/gestor/FormularioUsuario';
import { PerfilGestorScreen } from '../screens/gestor/PerfilGestorScreen';
import { RegistrosScreen } from '../screens/gestor/RegistrosScreen';
import { ServiciosScreen } from '../screens/gestor/ServiciosScreen';
import { TrabajoPorPrestadorScreen } from '../screens/gestor/TrabajoPorPrestadorScreen';
import { UsuariosScreen } from '../screens/gestor/UsuariosScreen';
import { ValidacionesScreen } from '../screens/gestor/ValidacionesScreen';
import { colores } from '../theme';
import { iconoDeTab } from './iconos';
import { useOpcionesDePila } from './opcionesDePila';
import type { GestorStackParams, GestorTabsParams } from './tipos';

const Tab = createBottomTabNavigator<GestorTabsParams>();
const Stack = createNativeStackNavigator<GestorStackParams>();

/**
 * Tabs del gestor. Las del prototipo de Figma son Dashboard, Validaciones y Perfil: D04 no las
 * enumera, están pendientes de confirmar (servife-ia/.ai/06-roadmap.md). "Usuarios" (CU12, CU15–17),
 * "Servicios" (CU13) y "Registros" (actividad y logs técnicos, D50) son provisorias: no tienen maqueta.
 */
function GestorTabs() {
  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colores.lila, headerRight: () => <Campanita /> }}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarIcon: iconoDeTab('stats-chart') }} />
      <Tab.Screen name="Validaciones" component={ValidacionesScreen} options={{ tabBarIcon: iconoDeTab('shield-checkmark') }} />
      <Tab.Screen name="Usuarios" component={UsuariosScreen} options={{ tabBarIcon: iconoDeTab('people') }} />
      <Tab.Screen name="Servicios" component={ServiciosScreen} options={{ tabBarIcon: iconoDeTab('construct') }} />
      <Tab.Screen name="Registros" component={RegistrosScreen} options={{ tabBarIcon: iconoDeTab('document-text') }} />
      <Tab.Screen name="Perfil" component={PerfilGestorScreen} options={{ tabBarIcon: iconoDeTab('person') }} />
    </Tab.Navigator>
  );
}

/** Panel del gestor dentro de la app, protegido por rol. La navegación del gestor es lila. */
export function GestorNavigator() {
  const opcionesDePila = useOpcionesDePila();
  return (
    <Stack.Navigator screenOptions={opcionesDePila}>
      <Stack.Screen name="Tabs" component={GestorTabs} options={{ headerShown: false }} />
      <Stack.Screen name="FormularioTipoServicio" component={FormularioTipoServicio} options={{ title: 'Tipo de servicio' }} />
      <Stack.Screen
        name="FormularioUsuario"
        component={FormularioUsuario}
        options={({ route }) => ({ title: route.params?.usuario ? 'Editar usuario' : 'Nuevo gestor' })}
      />
      <Stack.Screen name="Expediente" component={ExpedienteScreen} options={{ title: 'Expediente de validación' }} />
      <Stack.Screen name="TrabajoPorPrestador" component={TrabajoPorPrestadorScreen} options={{ title: 'Trabajo por prestador' }} />
      <Stack.Screen name="Avisos" component={AvisosScreen} options={{ title: 'Avisos' }} />
    </Stack.Navigator>
  );
}
