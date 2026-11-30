import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { listarLogsTecnicos, type LogTecnico, type NivelDeLog } from '../../api/gestion';
import type { ParametrosDePagina } from '../../api/paginacion';
import { Card, Chip, EstadoVacio, Etiqueta, Input, type TonoDeEtiqueta } from '../../components';
import { useListaPaginada } from '../../hooks/useListaPaginada';
import { useTextoDiferido } from '../../hooks/useTextoDiferido';
import { colores, espaciado, tipografia } from '../../theme';
import { formatearFechaHora } from '../../utils/formato';
import { TarjetasCargando } from './TarjetasCargando';

/** Límite del backend para texto (E18). */
const MAXIMO_TEXTO = 120;

const NIVELES: { valor: NivelDeLog | undefined; etiqueta: string }[] = [
  { valor: undefined, etiqueta: 'Todos' },
  { valor: 'WARN', etiqueta: 'Advertencias' },
  { valor: 'ERROR', etiqueta: 'Errores' },
];
const ETIQUETA_DE_NIVEL: Record<NivelDeLog, { texto: string; tono: TonoDeEtiqueta }> = {
  WARN: { texto: 'Advertencia', tono: 'advertencia' },
  ERROR: { texto: 'Error', tono: 'error' },
};

const claveDe = (l: LogTecnico) => String(l.secuencia);

/**
 * Logs técnicos · D50 · E18. Sección "Técnicos" de la tab Registros. Sin maqueta. Advertencias y errores recientes
 * del backend, ya saneados: chips de nivel, búsqueda en mensaje y logger que se aplica sola, y tarjetas que se
 * tocan para ver el detalle (el stack trace). Viven en memoria: se pierden al reiniciar la API.
 */
export function LogsTecnicos() {
  const [nivel, setNivel] = useState<NivelDeLog>();
  const [busqueda, setBusqueda] = useState('');
  const texto = useTextoDiferido(busqueda);
  const [abierto, setAbierto] = useState<number | null>(null);

  const cargarPagina = useCallback(
    (pagina: ParametrosDePagina) => listarLogsTecnicos({ nivel, texto }, pagina),
    [nivel, texto],
  );
  const { items, cargando, cargandoMas, refrescando, error, errorMas, errorAlActualizar, cargarMas, refrescar, reintentar } =
    useListaPaginada(cargarPagina, claveDe);

  const hayFiltros = nivel !== undefined || texto !== undefined;

  function limpiarFiltros() {
    setNivel(undefined);
    setBusqueda('');
  }

  return (
    <View style={estilos.seccion}>
      <View style={estilos.cabecera}>
        <Input
          etiqueta="Buscar en los mensajes"
          icono="search-outline"
          value={busqueda}
          onChangeText={setBusqueda}
          returnKeyType="search"
          autoCapitalize="none"
          maxLength={MAXIMO_TEXTO}
        />
        <View style={estilos.chips} accessibilityRole="radiogroup" accessibilityLabel="Nivel">
          {NIVELES.map((n) => (
            <Chip key={n.etiqueta} etiqueta={n.etiqueta} seleccionado={nivel === n.valor} onPress={() => setNivel(n.valor)} />
          ))}
        </View>
      </View>

      {cargando && !refrescando ? (
        <TarjetasCargando />
      ) : error && items.length === 0 ? (
        <EstadoVacio
          icono="cloud-offline-outline"
          mensaje="No pudimos cargar los logs."
          accion={{ etiqueta: 'Reintentar', onPress: reintentar }}
        />
      ) : (
        <FlatList
          testID="lista-logs"
          data={items}
          keyExtractor={claveDe}
          renderItem={({ item: l }) => {
            const etiqueta = ETIQUETA_DE_NIVEL[l.nivel];
            const desplegado = abierto === l.secuencia;
            return (
              <Card
                variante="blanca"
                onPress={l.detalle === null ? undefined : () => setAbierto(desplegado ? null : l.secuencia)}
                accessibilityLabel={l.detalle === null ? undefined : `${etiqueta.texto}: ${l.mensaje ?? ''}. ${desplegado ? 'Ocultar' : 'Ver'} detalle`}
              >
                <View style={estilos.datos}>
                  <View style={estilos.fila}>
                    <Etiqueta texto={etiqueta.texto} tono={etiqueta.tono} />
                    <Text style={estilos.dato}>{formatearFechaHora(l.instante)}</Text>
                  </View>
                  <Text style={estilos.mensaje}>{l.mensaje ?? 'Sin mensaje'}</Text>
                  {l.logger !== null && <Text style={estilos.dato}>{l.logger}</Text>}
                  {l.detalle !== null &&
                    (desplegado ? (
                      <Text style={estilos.detalle} selectable>
                        {l.detalle}
                      </Text>
                    ) : (
                      <Text style={estilos.verDetalle}>Ver detalle</Text>
                    ))}
                </View>
              </Card>
            );
          }}
          contentContainerStyle={estilos.lista}
          onEndReached={cargarMas}
          onEndReachedThreshold={0.5}
          refreshing={refrescando}
          onRefresh={refrescar}
          ListHeaderComponent={
            errorAlActualizar ? <Text style={estilos.aviso}>No pudimos actualizar la lista. Deslizá para reintentar.</Text> : undefined
          }
          ListEmptyComponent={
            <EstadoVacio
              icono="pulse-outline"
              mensaje={hayFiltros ? 'No hay logs con esos filtros.' : 'No hay advertencias ni errores desde que arrancó el servidor.'}
              accion={hayFiltros ? { etiqueta: 'Limpiar filtros', onPress: limpiarFiltros } : undefined}
            />
          }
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
  seccion: { flex: 1 },
  cabecera: { paddingHorizontal: espaciado.l, paddingTop: espaciado.s, gap: espaciado.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espaciado.s },
  lista: { padding: espaciado.l, gap: espaciado.s, flexGrow: 1 },
  aviso: { ...tipografia.cuerpo, color: colores.rojo, marginBottom: espaciado.s },
  datos: { flex: 1, gap: espaciado.xs },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espaciado.s },
  mensaje: { ...tipografia.cuerpo, color: colores.tinta, fontWeight: '600' },
  dato: { ...tipografia.cuerpo, color: colores.tintaSecundaria },
  verDetalle: { ...tipografia.etiqueta, color: colores.lilaTexto },
  detalle: { ...tipografia.etiqueta, fontWeight: '400', color: colores.tintaSecundaria },
});
