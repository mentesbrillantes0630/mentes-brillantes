# Conexión a cuentas nuevas — después de subir el código

## Firebase
1. En la consola Firebase, crea proyecto nuevo, sin habilitar Analytics si no lo necesitas. Conserva plan Spark. No uses proyecto viejo.
2. En Authentication → Sign-in method, habilita Email/Password. Crea tres usuarios en Authentication → Users: padre, José Pablo y Jacobo, cada uno con su acceso propio. Son cuentas de Firebase; el Gmail administrador no se comparte. Guarda sus UIDs (no contraseñas).
3. Crea Cloud Firestore (base predeterminada), en modo producción. Selecciona la ubicación con cuidado: no es fácilmente reversible. En Rules, copia `firestore.rules`, reemplaza `REPLACE_PARENT_UID`, `REPLACE_JOSE_UID`, `REPLACE_JACOBO_UID` por los UIDs correctos, publica. No dejes reglas públicas. Verifica por separado que los UIDs correspondan a usuarios distintos. El `firestore.indexes.json` es opcional al principio y excluye el campo payload de índices innecesarios (si utilizas CLI, configúralo en un proyecto nuevo exclusivamente).
4. Project settings → General → Your apps, registra una app web. Anota `projectId` y `apiKey` del objeto de configuración. No se necesita cuenta de servicio ni clave privada. Confirma que las APIs Identity Toolkit, Secure Token y Firestore estén permitidas para esa clave.

## Cloudflare
1. En R2, crea bucket **privado** `mentes-brillantes`. Mantén deshabilitado acceso público y dominio público. Revisa los requisitos de facturación, la cuota gratuita y el consumo antes de activar R2; no compres un plan Workers Paid. R2 Standard puede exigir método de pago y generar cargos si se excede la cuota. Si no aceptas ese riesgo, detén esta configuración.
2. Crea Worker nuevo `mentes-brillantes` conectado al repositorio GitHub privado. Autoriza solo ese repositorio. `wrangler.jsonc` contiene el binding `MEDIA`, el directorio de assets y el código del Worker. El nombre debe coincidir con el Worker creado. En Workers Builds usa raíz del repo y comando de despliegue `npx wrangler deploy`; no se requiere build adicional. Usa Node 22. No conectes el repo anterior ni modifiques su dominio.
3. En configuración del Worker, crea las variables/secrets **FIREBASE_PROJECT_ID**, **FIREBASE_API_KEY**, **PARENT_UID**, **JOSE_UID**, **JACOBO_UID** con los valores del proyecto nuevo. Añade **PROFILE_EMAILS** como Secret de Production con un JSON que tenga exactamente los tres correos de Firebase bajo las claves `parent`, `jose-pablo`, `jacobo`. No publiques los correos en Git. Verifica los UID contra la tabla de Authentication y las reglas de Firestore antes del primer ingreso por perfil. `keep_vars` ayuda a conservar variables configuradas desde el panel. Nunca pongas contraseñas o tokens en Git. No publiques `.env`, `.dev.vars` ni JSON de cuentas de servicio.
4. Despliega y entra por HTTPS al subdominio asignado. Comprueba que `/api/config` entrega el projectId y API key del proyecto correcto (identificadores públicos de Firebase); `/api/units` sin sesión debe devolver 403. La app no permite modo local en un dominio público.
5. Inicia sesión como adulto y carga Unit 42 desde Panel de padres. No se sube a GitHub: el Worker guarda paquete e índice privado en R2. Comprueba que los estudiantes pueden descargarla, pero no subir material ni abrir auditoría.

## Prueba de aceptación obligatoria
- PC: inicia sesión con José Pablo, responde mal y luego correctamente, registra una segunda actividad y espera **Cambios confirmados en nube**.
- Android: misma cuenta; abre Unit 42. Verifica el punto de continuación y el error inicial. Sigue estudiando, espera confirmación.
- PC: actualiza el avance y comprueba el registro de Android.
- iOS: abre la misma URL en Safari, inicia sesión, añade a pantalla de inicio si es compatible. Descarga el material, abre la app instalada una vez con conexión. Pon modo avión, realiza una actividad y vuelve a conectar; espera confirmación. No borres almacenamiento.
- Padre: inicia sesión en otro dispositivo, sin descargar el paquete. Actualiza avances: el índice ligero permite consultar lecturas y tests. Abre informe de José Pablo para validar respuestas abiertas. Comprueba Jacobo independiente.
- Conflicto: dos dispositivos desconectados resuelven actividades de la misma unidad; reconecta ambos; verifica que los registros se combinan, que no se duplica un reenvío y que los errores iniciales se conservan. Si ambos responden al mismo ítem de un test en paralelo, el expediente usa la primera respuesta según orden determinista de fecha e ID; ambos eventos se conservan en el diario. Evita rendir simultáneamente el mismo examen. La hora local puede afectar el orden de intentos; no borra las evidencias.
- R2: libera la descarga de una unidad completada desde el panel. Verifica que sigue apareciendo el resultado y que puede descargarse de nuevo.
- Reglas: prueba usuarios desconocidos, lectura del otro alumno y escritura de review/reset por alumno. Deben denegarse. Las pruebas simuladas de código no sustituyen esta prueba real de reglas.
- Exporta respaldo general después de actualizar los avances. Guárdalo en almacenamiento privado; no publiques datos de menores.

**No consideres la fase 3 aprobada para producción hasta completar estas comprobaciones.** Si algo falla, conserva el HTML autónomo aprobado y los respaldos, sin cambiar el sistema anterior.

Fuentes oficiales: https://developers.cloudflare.com/workers/static-assets/binding/ · https://firebase.google.com/docs/firestore/use-rest-api · https://firebase.google.com/docs/firestore/quotas · https://firebase.google.com/docs/firestore/reference/rest/v1/Write
