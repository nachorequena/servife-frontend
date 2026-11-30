import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { listarTrabajoPorPrestador, type TrabajoDePrestador } from '../../api/gestion';
import type { ParametrosDePagina } from '../../api/paginacion';
import { EstadoVacio } from '../../components';
import {
  BarrasHorizontales,
  SelectorDePeriodo,
  TarjetaDeGrafico,
  desdeHaceMeses,
  type MesesDePeriodo,
} from '../../components/graficos';
import { useListaPaginada } from '../../hooks/useListaPaginada';
import { colores, espaciado, tipografia } from '../../theme';
import { TarjetasCargando } from './TarjetasCargando';

const claveDe = (p: TrabajoDePrestador) => p.uuid;

const contar = (cantidad: number, singular: string, plural: string) => `${cantidad} ${cantidad === 1 ? singular : plural}`;

/**
 * Trabajo por prestador · CU12 · E9c (D46). Sin maqueta propia. El período se elige arriba (3, 6 o 12 meses) y
 * abajo va una tarjeta por prestador con sus solicitudes por servicio, de más a menos, paginada.
 */
export function TrabajoPorPrestadorScreen() {
  const [meses, setMeses] = useState<MesesDePeriodo>(6);
  // Cambiar el período cambia la función, y useListaPaginada vuelve a pedir desde la primera página.
  const cargarPagina = useCallback(
    (pagina: ParametrosDePagina) => listarTrabajoPorPrestador({ desde: desdeHaceMeses(meses) }, pagina),
    [meses],
  );
  const { items, cargando, cargandoMas, refrescando, error, errorMas, errorAlActualizar, cargarMas, refrescar, reintentar } =
    useListaPaginada(cargarPagina, claveDe);

  return (
    <View style={estilos.pantalla}>
      <View style={estilos.periodo}>
        <SelectorDePeriodo meses={meses} onCambiar={setMeses} />
      </View>
      {cargando && !refrescando ? (
        <TarjetasCargando />
      ) : error && items.length === 0 ? (
        <EstadoVacio
          icono="cloud-offline-outline"
          mensaje="No pudimos cargar el trabajo por prestador."
          accion={{ etiqueta: 'Reintentar', onPress: reintentar }}
        />
      ) : (
        <FlatList
          testID="lista-trabajo"
          data={items}
          keyExtractor={claveDe}
          renderItem={({ item: p }) => (
            <TarjetaDeGrafico
              titulo={p.nombre}
              subtitulo={`${contar(p.solicitudes, 'solicitud', 'solicitudes')} · ${contar(p.realizados, 'realizada', 'realizadas')}`}
            >
              <BarrasHorizontales
                vacio="Sin solicitudes en este período."
                barras={p.porServicio.map((s) => ({
                  clave: s.servicio,
                  etiqueta: s.servicio,
                  valor: s.solicitudes,
                  detalle: contar(s.realizados, 'realizado', 'realizados'),
                }))}
              />
            </TarjetaDeGrafico>
          )}
          contentContainerStyle={estilos.lista}
          onEndReached={cargarMas}
          onEndReachedThreshold={0.5}
          refreshing={refrescando}
          onRefresh={refrescar}
          ListHeaderComponent={
            errorAlActualizar ? <Text style={estilos.aviso}>No pudimos actualizar la lista. Deslizá para reintentar.</Text> : undefined
          }
          ListEmptyComponent={<EstadoVacio icono="bar-chart-outline" mensaje="Ningún prestador tuvo solicitudes en este período." />}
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
  periodo: { paddingHorizontal: espaciado.l, paddingTop: espaciado.l },
  lista: { padding: espaciado.l, gap: espaciado.m, flexGrow: 1 },
  aviso: { ...tipografia.cuerpo, color: colores.rojo, marginBottom: espaciado.s },
});
