# Mentes Brillantes · Academia Digital

**Fase 3 · versión inicial 0.1.0 (candidata de integración, aún no desplegada)**

Motor extraído de `Mentes-Brillantes-Unit-42-Lectura-Fluida.html`. Conserva Nordic + Flow, lectura continua, ejercicios, feedback progresivo, lector ampliable, enfoque, auditoría, informes y evaluaciones. Nueva marca tipográfica MB. No depende del repositorio anterior ni incluye claves, cuentas, material de los cursos o expedientes reales.

## 1. Subir a GitHub

Crea un repositorio **privado vacío** llamado `mentes-brillantes-smart`. Descomprime el ZIP de código en una carpeta; sube su contenido (no el ZIP, no el paquete `.mbunit`) desde Add file → Upload files, o usa Git. Deben verse `public/`, `worker/`, `tests/`, `docs/`, `schemas/`, `scripts/`, `package.json`, `wrangler.jsonc`, `firestore.rules`, `firebase.json` y `.gitignore` en la raíz. Si GitHub web omite archivos ocultos, añade `.gitignore` manualmente. No subas PDF/audio, informes ni credenciales. La extensión oficial del paquete es `.mbunit` (sin punto intermedio).

## 2. Probar en el PC sin servicios ni instalar dependencias

Necesitas Node.js 22 o posterior. Desde PowerShell situado en la carpeta descomprimida:

```powershell
node --version
npm test
npm run preview
```

Abre `http://127.0.0.1:8787/?local=1` en Chrome/Edge. Panel de padres → Importar nueva unidad → elige `BBC-English-Unit-42.mbunit`. Abre la unidad. Responde mal y luego bien; vuelve a la biblioteca, cierra y abre la página, revisa el avance y cambia de perfil. Esta prueba guarda solo en IndexedDB local, **no sincroniza**. Termina con Ctrl+C. No abras `index.html` como archivo `file://`.

Para probar también el paquete real por Node, en PowerShell:

```powershell
$env:MB_UNIT_FILE = 'C:\ruta\BBC-English-Unit-42.mbunit'
npm test
Remove-Item Env:MB_UNIT_FILE
```

## 3. Conexión en la nube (fase de puesta en marcha)

Lee `docs/CONFIGURACION-NUBE.md`. Se requiere un proyecto nuevo de Firebase y un Worker/bucket nuevos. No cambies los recursos antiguos. No publiques reglas abiertas ni agregues una cuenta de servicio al código. Configuración pendiente de las cuentas del propietario.

## 4. Diseño técnico

- `public/engine.html`, `engine.js`, `nordic-flow.css`: motor educativo reutilizado y adaptado al manifiesto.
- `public/app.js`: biblioteca, importación, perfiles, expedientes y descargas.
- `public/package.js`: validación de paquetes e índice ligero; `schemas/unit.schema.json`: contrato estructural.
- `public/progress.js`: diario de intentos y reductor determinista; no se sobrescribe una instantánea global.
- `public/db.js`: IndexedDB (material, eventos, índices, cursores).
- `public/cloud.js`: Firebase Auth REST y Firestore REST; envíos pendientes y lecturas incrementales con sello temporal de servidor.
- `worker/index.js`: API autenticada de biblioteca privada R2; autorización por UID. `firestore.rules`: permisos por alumno, creación inmutable de eventos.
- `public/sw.js` y `manifest.webmanifest`: PWA y caché de la aplicación.

## 5. Estado real

Pruebas Node de validación, fusión, reintentos, refuerzo, rondas de test, transporte de eventos y autorización simulada. La conexión a Firebase/R2 reales, la interfaz en navegadores de los niños y la persistencia offline en Android/iOS/PC todavía deben probarse. El navegador del entorno de desarrollo bloqueó localhost. No hay una garantía de sincronización real antes de la prueba de aceptación. Los materiales descargados pueden ser eliminados por el sistema operativo; el respaldo es indispensable. Los cambios de otro dispositivo se aplican al abrir/reabrir una unidad, o mediante Actualizar avance; no se interrumpe un ejercicio en curso. El panel consulta automáticamente las últimas unidades visibles y permite actualizar todas manualmente. Los datos de estudio se envían en segundo plano mientras la aplicación está abierta y se reintentan al reconectar; no se promete sincronización con la app cerrada. Cuando no hay red, la primera autenticación y las descargas nuevas no son posibles.

La edición inicial usa correo/contraseña de Firebase Auth con tres UIDs separados; acceso Google OAuth no incluido. Solo el adulto publica material, audita y valida respuestas abiertas desde la interfaz. Como el contenido offline incluye claves de corrección, no es una herramienta de examen de alta seguridad. Las pruebas orales requieren adulto. Los cortes del audio de Unit 42 siguen orientativos, y los criterios del test no son una clave oficial de BBC. Los ajustes de audio realizados en auditoría son locales, no se sincronizan: para publicar una corrección crea una versión nueva del paquete. Compatibilidad para próximas unidades del mismo esquema; otras academias requieren adaptar sus particularidades. Objetivo de costo $0 dentro de cuotas; revisa facturación y consumo.
