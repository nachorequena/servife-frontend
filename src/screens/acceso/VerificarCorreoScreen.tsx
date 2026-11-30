import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { ApiError } from '../../api/errores';
import { reenviarCodigoDeVerificacion, verificarCorreo } from '../../api/identidad';
import { Button, Input } from '../../components';
import type { AccesoParams } from '../../navigation/tipos';
import { colores, espaciado, tipografia } from '../../theme';
import { MENSAJE_DE_RED } from '../../utils/errores';

type Props = NativeStackScreenProps<AccesoParams, 'VerificarCorreo'>;

const AVISO_POR_DEFECTO = 'Correo verificado. Ingresá con tu contraseña.';

/**
 * Verificar el correo · CU01 · A15 (y A16 para reenviar), D49. Se llega al registrarse o al intentar ingresar
 * sin haber verificado. CODIGO_INVALIDO se muestra bajo "Código"; al verificar vuelve a Ingresar con el aviso.
 */
export function VerificarCorreoScreen({ navigation, route }: Props) {
  const { email, aviso } = route.params;
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [reenviado, setReenviado] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | undefined>();
  const [error, setError] = useState<ApiError | null>(null);
  const [falloDeRed, setFalloDeRed] = useState(false);

  function limpiarMensajes() {
    setErrorLocal(undefined);
    setError(null);
    setFalloDeRed(false);
    setReenviado(false);
  }

  function registrarFallo(e: unknown) {
    if (e instanceof ApiError) {
      setError(e);
    } else {
      setFalloDeRed(true);
    }
  }

  async function verificar() {
    limpiarMensajes();
    if (!/^\d{6}$/.test(codigo)) {
      setErrorLocal('El código tiene 6 dígitos.');
      return;
    }
    setEnviando(true);
    try {
      await verificarCorreo({ email, codigo });
      navigation.popTo('Ingresar', { aviso: aviso ?? AVISO_POR_DEFECTO });
    } catch (e) {
      registrarFallo(e);
    } finally {
      setEnviando(false);
    }
  }

  async function reenviar() {
    limpiarMensajes();
    setReenviando(true);
    try {
      await reenviarCodigoDeVerificacion({ email });
      setReenviado(true);
    } catch (e) {
      registrarFallo(e);
    } finally {
      setReenviando(false);
    }
  }

  const codigoInvalido = error?.codigo === 'CODIGO_INVALIDO';
  const errorDeCodigo = errorLocal ?? (codigoInvalido ? error.message : error?.errorDe('codigo'));
  const mensajeGeneral = error && !codigoInvalido && error.errorDe('codigo') === undefined ? error.message : undefined;

  return (
    <ScrollView contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled">
      <Text style={estilos.titulo}>Verificá tu correo</Text>
      <Text style={estilos.texto}>
        Para activar tu cuenta cargá el código de 6 dígitos que mandamos a tu correo. Vence en 15 minutos.
      </Text>
      <Text style={estilos.correo}>{email}</Text>
      <Input
        etiqueta="Código"
        value={codigo}
        onChangeText={setCodigo}
        keyboardType="number-pad"
        maxLength={6}
        autoCorrect={false}
        error={errorDeCodigo}
      />
      <Button etiqueta="Verificar" onPress={verificar} deshabilitado={enviando} />
      <Button etiqueta="Reenviar código" variante="terciario" onPress={reenviar} deshabilitado={reenviando} />
      {reenviado && <Text style={estilos.mensaje}>Te mandamos un código nuevo.</Text>}
      {mensajeGeneral !== undefined && <Text style={estilos.mensaje}>{mensajeGeneral}</Text>}
      {falloDeRed && <Text style={estilos.mensaje}>{MENSAJE_DE_RED}</Text>}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, backgroundColor: colores.fondo, padding: espaciado.l },
  titulo: { ...tipografia.titulo, color: colores.tinta, marginBottom: espaciado.s },
  texto: { ...tipografia.cuerpo, color: colores.tintaSecundaria, marginBottom: espaciado.s },
  correo: { ...tipografia.seccion, color: colores.tinta, marginBottom: espaciado.l },
  mensaje: { ...tipografia.cuerpo, color: colores.tinta, marginTop: espaciado.m },
});
