import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ACCIONES_DE_AUDITORIA, listarAuditoria, type AccionDeAuditoria, type RegistroDeAuditoria } from '../../api/gestion';
import type { ParametrosDePagina } from '../../api/paginacion';
import { Card, EstadoVacio, HojaInferior } from '../../components';
import { CampoDeSeleccion } from '../../components/CampoDeSeleccion';
import { useListaPaginada } from '../../hooks/useListaPaginada';
import { bordes, colores, espaciado, tamanios, tipografia } from '../../theme';
import { formatearFechaHora } from '../../utils/formato';
import { TarjetasCargando } from './TarjetasCargando';

const TEXTOS: Record<AccionDeAuditoria, string> = {
  INGRESO: 'Ingreso',
  GESTOR_CREADO: 'Alta de gestor',
  USUARIO_EDITADO: 'Usuario editado',
  USUARIO_SUSPENDIDO: 'Usuario suspendido',
  USUARIO_REACTIVADO: 'Usuario reactivado',
  USUARIO_DADO_DE_BAJA: 'Usuario dado de baja',
  PRESTADOR_APROBADO: 'Prestador aprobado',
  PRESTADOR_RECHAZADO: 'Prestador rechazado',
  SERVICIO_CREADO: 'Tipo de servicio creado',
  SERVICIO_EDITADO: 'Tipo de servicio editado',
  SERVICIO_DADO_DE_BAJA: 'Tipo de servicio dado de baja',
  SOLICITUD_CREADA: 'Solicitud creada',
  SOLICITUD_ESTADO: 'Cambio de estado de solicitud',
};

const ROLES = { CLIENTE: 'Cliente', PRESTADOR: 'Prestador', GESTOR: 'Gestor' } as const;

const claveDe = (r: RegistroDeAuditoria) => r.uuid;

function quien(r: RegistroDeAuditoria): string {
  if (r.actorRol === null) return 'Sin usuario identificado';
  return `${r.actorNombre ?? 'Usuario desconocido'} · ${ROLES[r.actorRol]}`;
}

/**
 * Registro de actividad · CU12 · E17 (D47). Sin maqueta propia. Solo lectura: arriba se filtra por acción y
 * abajo van las acciones, lo más nuevo primero, paginadas.
 */
export function RegistroDeActividadScreen() {
  const [accion, setAccion] = useState<AccionDeAuditoria | undefined>(undefined);
  const [eligiendo, setEligiendo] = useState(false);
  // Cambiar el filtro cambia la función, y useListaPaginada vuelve a pedir desde la primera página.
  const cargarPagina = useCallback(
    (pagina: ParametrosDePagina) => listarAuditoria(accion === undefined ? {} : { accion }, pagina),
    [accion],
  );
  const { items, cargando, cargandoMas, refrescando, error, errorMas, errorAlActualizar, cargarMas, refrescar, reintentar } =
    useListaPaginada(cargarPagina, claveDe);

  function elegir(nueva: AccionDeAuditoria | undefined) {
    setEligiendo(false);
    setAccion(nueva);
  }

  return (
    <View style={estilos.pantalla}>
      <View style={estilos.filtro}>
        <CampoDeSeleccion
          etiqueta="Acción"
          valor={accion === undefined ? 'Todas' : TEXTOS[accion]}
          placeholder="Todas"
          onPress={() => setEligiendo(true)}
        />
      </View>
      <HojaInferior visible={eligiendo} alCerrar={() => setEligiendo(false)} titulo="Filtrar por acción">
        <ScrollView style={estilos.opciones}>
          {[undefined, ...ACCIONES_DE_AUDITORIA].map((opcion) => (
            <Pressable
              key={opcion ?? 'todas'}
              accessibilityRole="radio"
              accessibilityState={{ checked: opcion === accion }}
              onPress={() => elegir(opcion)}
              style={estilos.opcion}
            >
              <Text style={estilos.textoOpcion}>{opcion === undefined ? 'Todas' : TEXTOS[opcion]}</Text>
              {opcion === accion && <Ionicons name="checkmark" size={tamanios.icono} color={colores.verdeTexto} />}
            </Pressable>
          ))}
        </ScrollView>
      </HojaInferior>
      {cargando && !refrescando ? (
        <TarjetasCargando />
      ) : error && items.length === 0 ? (
        <EstadoVacio
          icono="cloud-offline-outline"
          mensaje="No pudimos cargar el registro."
          accion={{ etiqueta: 'Reintentar', onPress: reintentar }}
        />
      ) : (
        <FlatList
          testID="lista-actividad"
          data={items}
          keyExtractor={claveDe}
          renderItem={({ item: r }) => (
            <Card variante="blanca">
              <View style={estilos.datos}>
                <Text style={estilos.accion}>{TEXTOS[r.accion] ?? r.accion}</Text>
                {r.detalle !== null && <Text style={estilos.dato}>{r.detalle}</Text>}
                <Text style={estilos.dato}>{quien(r)}</Text>
                <Text style={estilos.dato}>{formatearFechaHora(r.creadoEn)}</Text>
              </View>
            </Card>
          )}
          contentContainerStyle={estilos.lista}
          onEndReached={cargarMas}
          onEndReachedThreshold={0.5}
          refreshing={refrescando}
          onRefresh={refrescar}
          ListHeaderComponent={
            errorAlActualizar ? <Text style={estilos.aviso}>No pudimos actualizar la lista. Deslizá para reintentar.</Text> : undefined
          }
          ListEmptyComponent={<EstadoVacio icono="receipt-outline" mensaje="No hay actividad registrada." />}
          ListFooterComponent={
            errorMas ? (
              <EstadoVacio mensaje="No pudimos cargar más." accion={{ etiqueta: 'Reintentar', onPress: cargarMas }} />
            ) : cargandoMas ? (
              <ActivityIndicator color={colores.lila} />
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  filtro: { paddingHorizontal: espaciado.l, paddingTop: espaciado.l },
  opciones: { maxHeight: tamanios.avatarGrande * 3 },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: tamanios.celdaIcono,
    borderBottomWidth: bordes.fino,
    borderBottomColor: colores.bordeSuave,
  },
  textoOpcion: { ...tipografia.cuerpo, color: colores.tinta },
  lista: { padding: espaciado.l, paddingTop: 0, gap: espaciado.s, flexGrow: 1 },
  aviso: { ...tipografia.cuerpo, color: colores.rojo, marginBottom: espaciado.s },
  datos: { flex: 1, gap: espaciado.xs },
  accion: { ...tipografia.seccion, color: colores.tinta },
  dato: { ...tipografia.cuerpo, color: colores.tintaSecundaria },
});
