import type { NavigatorScreenParams } from '@react-navigation/native';

import type { UsuarioAdmin } from '../api/gestion';
import type { Publicacion } from '../api/reputacion';
import type { AccionSobreSolicitud } from '../api/solicitudes';

/**
 * Parámetros de cada ruta. Los IDs que viajan son siempre uuid (servife-ia/.ai/07-security.md).
 * Tabs por rol según D04 (servife-ia/.ai/09-ux-ui.md §Navegación).
 */

export type AccesoParams = {
  Ingresar: { aviso?: string } | undefined;
  Registro: undefined;
  Recuperar: undefined;
  Restablecer: { email: string };
  /** Verificar el correo (A15, D49). aviso: lo que se muestra en Ingresar al terminar. */
  VerificarCorreo: { email: string; aviso?: string };
};

export type ClienteTabsParams = {
  Inicio: undefined;
  Mensajes: undefined;
  Historial: { aviso?: string } | undefined;
  Perfil: undefined;
};

export type ClienteStackParams = {
  Tabs: NavigatorScreenParams<ClienteTabsParams> | undefined;
  Filtros: undefined;
  PerfilPrestador: { uuidPrestador: string };
  FormularioSolicitud: { uuidPrestador: string };
  DetalleSolicitud: { uuidSolicitud: string };
  Valoracion: { uuidSolicitud: string };
  ValoracionesDelPrestador: { uuidPrestador: string };
  /** El trabajo viaja entero: no hay un GET de una sola publicación. nombrePrestador: el encabezado, como en Instagram. */
  DetalleTrabajo: { publicacion: Publicacion; nombrePrestador?: string };
  Chat: { uuidChat: string };
  Avisos: undefined;
};

export type PrestadorTabsParams = {
  Dashboard: undefined;
  Solicitudes: undefined;
  Mensajes: undefined;
  Trabajos: undefined;
  Perfil: undefined;
};

export type PrestadorStackParams = {
  Tabs: undefined;
  /** Con publicacion, edita ese trabajo (D5); sin ella, publica uno nuevo (D4). */
  NuevoTrabajo: { publicacion?: Publicacion } | undefined;
  /** El trabajo viaja entero: no hay un GET de una sola publicación. */
  DetalleTrabajo: { publicacion: Publicacion };
  /** `accion`: deja abierta esa acción al cargar (ACEPTAR desde la tarjeta, con el campo de precio). */
  DetalleSolicitud: { uuidSolicitud: string; accion?: AccionSobreSolicitud };
  Chat: { uuidChat: string };
  Avisos: undefined;
  /** Carga de documentos para la validación (E7, D01). */
  Documentos: undefined;
};

/**
 * D04 no enumera las tabs del gestor: Dashboard, Validaciones y Perfil son las del prototipo de Figma;
 * Servicios (CU13) y Usuarios (CU12) se sumaron sin maqueta. Pendientes de confirmar.
 */
export type GestorTabsParams = {
  Dashboard: undefined;
  Validaciones: undefined;
  Usuarios: undefined;
  Servicios: undefined;
  Perfil: undefined;
};

export type GestorStackParams = {
  Tabs: undefined;
  FormularioTipoServicio: { uuid?: string };
  /** Sin usuario: alta de un gestor (E13). Con usuario: edición (E14) con sus datos actuales. */
  FormularioUsuario: { usuario?: UsuarioAdmin };
  /** Expediente de validación de un prestador (E8, D01). rubro y requiereMatricula vienen de E5, para avisar lo que falta. */
  Expediente: { uuidPrestador: string; nombreApellido: string; rubro?: string; requiereMatricula?: boolean };
  /** Trabajo por prestador y por servicio (E9c, D46). Se entra desde el Dashboard. */
  TrabajoPorPrestador: undefined;
  /** Registro de actividad (E17, D47). Se entra desde Perfil. */
  RegistroDeActividad: undefined;
  Avisos: undefined;
};
