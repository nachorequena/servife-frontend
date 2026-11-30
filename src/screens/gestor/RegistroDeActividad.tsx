import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  ACCIONES_DE_AUDITORIA,
  listarAuditoria,
  type AccionDeAuditoria,
  type FiltroDeAuditoria,
  type RegistroDeAuditoria,
  type RolDeUsuario,
} from '../../api/gestion';
import type { ParametrosDePagina } from '../../api/paginacion';
import { Button, Card, Chip, EstadoVacio, HojaInferior, Input, SelectorDeFecha } from '../../components';
import { useListaPaginada } from '../../hooks/useListaPaginada';
import { useTextoDiferido } from '../../hooks/useTextoDiferido';
import { colores, espaciado, tamanios, tipografia } from '../../theme';
import { formatearFechaHora, formatearFechaSola, hoyEnArgentina } from '../../utils/formato';
import { TarjetasCargando } from './TarjetasCargando';

/** Límite del backend para texto (E17). */
const MAXIMO_TEXTO = 120;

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

const ROLES: { valor: RolDeUsuario; etiqueta: string; plural: string }[] = [
  { valor: 'CLIENTE', etiqueta: 'Cliente', plural: 'Clientes' },
  { valor: 'PRESTADOR', etiqueta: 'Prestador', plural: 'Prestadores' },
  { valor: 'GESTOR', etiqueta: 'Gestor', plural: 'Gestores' },
];
const NOMBRE_DE_ROL = Object.fromEntries(ROLES.map((r) => [r.valor, r.etiqueta])) as Record<RolDeUsuario, string>;

/** Filtros de la hoja (sin el texto, que va en el buscador). */
type Filtros = Omit<FiltroDeAuditoria, 'texto'>;

const claveDe = (r: RegistroDeAuditoria) => r.uuid;

function quien(r: RegistroDeAuditoria): string {
  if (r.actorRol === null) return 'Sin usuario identificado';
  return `${r.actorNombre ?? 'Usuario desconocido'} · ${NOMBRE_DE_ROL[r.actorRol]}`;
}

/**
 * Registro de actividad · CU12 · E17 (D47). Sección "Actividad" de la tab Registros (D50). Sin maqueta. Solo
 * lectura, con el patrón de Usuarios: búsqueda por el nombre de quien hizo la acción que se aplica sola, y
 * acción, rol y fechas en una hoja ("Filtros (n)", con los activos como chips que se quitan). Abajo, lo más nuevo
 * primero, paginado.
 */
export function RegistroDeActividad() {
  const [busqueda, setBusqueda] = useState('');
  const texto = useTextoDiferido(busqueda);
  const [filtros, setFiltros] = useState<Filtros>({});
  const [borrador, setBorrador] = useState<Filtros>({});
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);

  // Cambiar un filtro cambia la función, y useListaPaginada vuelve a pedir desde la primera página.
  const cargarPagina = useCallback(
    (pagina: ParametrosDePagina) => listarAuditoria({ ...filtros, texto }, pagina),
    [filtros, texto],
  );
  const { items, cargando, cargandoMas, refrescando, error, errorMas, errorAlActualizar, cargarMas, refrescar, reintentar } =
    useListaPaginada(cargarPagina, claveDe);

  const cantidadDeFiltros = [filtros.accion, filtros.rol, filtros.desde, filtros.hasta].filter((f) => f !== undefined).length;
  const hayFiltros = cantidadDeFiltros > 0 || texto !== undefined;
  const hoy = hoyEnArgentina();

  function abrirFiltros() {
    setBorrador(filtros);
    setFiltrosAbiertos(true);
  }

  function aplicarFiltros() {
    setFiltros(borrador);
    setFiltrosAbiertos(false);
  }

  function quitar(campo: keyof Filtros) {
    setFiltros((f) => ({ ...f, [campo]: undefined }));
  }

  function limpiarFiltros() {
    setFiltros({});
    setBusqueda('');
  }

  return (
    <View style={estilos.seccion}>
      <View style={estilos.cabecera}>
        <Input
          etiqueta="Buscar por quién lo hizo"
          icono="search-outline"
          value={busqueda}
          onChangeText={setBusqueda}
          returnKeyType="search"
          maxLength={MAXIMO_TEXTO}
        />
        <View style={estilos.filaFiltros}>
          <Button
            etiqueta={cantidadDeFiltros > 0 ? `Filtros (${cantidadDeFiltros})` : 'Filtros'}
            variante="contorno"
            tamanio="chico"
            icono="options-outline"
            ancho="contenido"
            onPress={abrirFiltros}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.activos}>
            {filtros.accion !== undefined && (
              <Chip etiqueta={`${TEXTOS[filtros.accion]} ✕`} descripcion="Quitar filtro de acción" seleccionado onPress={() => quitar('accion')} />
            )}
            {filtros.rol !== undefined && (
              <Chip etiqueta={`${NOMBRE_DE_ROL[filtros.rol]} ✕`} descripcion="Quitar filtro de rol" seleccionado onPress={() => quitar('rol')} />
            )}
            {filtros.desde !== undefined && (
              <Chip
                etiqueta={`Desde ${formatearFechaSola(filtros.desde)} ✕`}
                descripcion="Quitar fecha desde"
                seleccionado
                onPress={() => quitar('desde')}
              />
            )}
            {filtros.hasta !== undefined && (
              <Chip
                etiqueta={`Hasta ${formatearFechaSola(filtros.hasta)} ✕`}
                descripcion="Quitar fecha hasta"
                seleccionado
                onPress={() => quitar('hasta')}
              />
            )}
          </ScrollView>
        </View>
      </View>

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
          ListEmptyComponent={
            <EstadoVacio
              icono="receipt-outline"
              mensaje={hayFiltros ? 'No hay actividad con esos filtros.' : 'No hay actividad registrada.'}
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

      <HojaInferior visible={filtrosAbiertos} titulo="Filtros" alCerrar={() => setFiltrosAbiertos(false)}>
        <ScrollView style={estilos.hoja} contentContainerStyle={estilos.contenidoHoja}>
          <Text style={estilos.grupo}>Acción</Text>
          <View style={estilos.chips}>
            {ACCIONES_DE_AUDITORIA.map((a) => (
              <Chip
                key={a}
                etiqueta={TEXTOS[a]}
                seleccionado={borrador.accion === a}
                onPress={() => setBorrador((b) => ({ ...b, accion: b.accion === a ? undefined : a }))}
              />
            ))}
          </View>
          <Text style={estilos.grupo}>Quién lo hizo</Text>
          <View style={estilos.chips}>
            {ROLES.map((r) => (
              <Chip
                key={r.valor}
                etiqueta={r.plural}
                seleccionado={borrador.rol === r.valor}
                onPress={() => setBorrador((b) => ({ ...b, rol: b.rol === r.valor ? undefined : r.valor }))}
              />
            ))}
          </View>
          <SelectorDeFecha
            etiqueta="Desde"
            value={borrador.desde ?? ''}
            onChange={(desde) => setBorrador((b) => ({ ...b, desde }))}
            maximo={borrador.hasta ?? hoy}
            onQuitar={() => setBorrador((b) => ({ ...b, desde: undefined }))}
          />
          <SelectorDeFecha
            etiqueta="Hasta"
            value={borrador.hasta ?? ''}
            onChange={(hasta) => setBorrador((b) => ({ ...b, hasta }))}
            minimo={borrador.desde}
            maximo={hoy}
            onQuitar={() => setBorrador((b) => ({ ...b, hasta: undefined }))}
          />
        </ScrollView>
        <View style={estilos.filaBotones}>
          <View style={estilos.mitad}>
            <Button etiqueta="Limpiar" variante="contorno" onPress={() => setBorrador({})} />
          </View>
          <View style={estilos.mitad}>
            <Button etiqueta="Aplicar" onPress={aplicarFiltros} />
          </View>
        </View>
      </HojaInferior>
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: { flex: 1 },
  cabecera: { paddingHorizontal: espaciado.l, paddingTop: espaciado.s },
  filaFiltros: { flexDirection: 'row', alignItems: 'center', gap: espaciado.s },
  activos: { gap: espaciado.s, alignItems: 'center' },
  lista: { padding: espaciado.l, gap: espaciado.s, flexGrow: 1 },
  aviso: { ...tipografia.cuerpo, color: colores.rojo, marginBottom: espaciado.s },
  datos: { flex: 1, gap: espaciado.xs },
  accion: { ...tipografia.seccion, color: colores.tinta },
  dato: { ...tipografia.cuerpo, color: colores.tintaSecundaria },
  hoja: { maxHeight: tamanios.avatarGrande * 3 },
  contenidoHoja: { gap: espaciado.m },
  grupo: { ...tipografia.cuerpo, fontWeight: '700', color: colores.tinta },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espaciado.s },
  filaBotones: { flexDirection: 'row', gap: espaciado.s },
  mitad: { flex: 1 },
});
