# Publicar MealFlow en App Store y Google Play

Esta guía es para ti, sin conocimientos técnicos. La parte de código ya está hecha: la app empaqueta la web dentro del teléfono, tiene recordatorios, borrado de cuenta, política de privacidad, términos, ícono y pantalla de inicio, y GitHub puede compilarla en la nube. Lo que queda son pasos que solo tú puedes hacer, porque piden tu identidad, tu tarjeta o tu firma.

**No necesitas un Mac.** La versión de iPhone se compila en un Mac de la nube de GitHub (el flujo "iOS build (TestFlight)"). Tú solo usas el navegador.

## Resumen de costos

| Qué | Costo | Cada cuánto |
| --- | --- | --- |
| Apple Developer Program | USD 99 | Cada año |
| Google Play Console | USD 25 | Una sola vez |
| Compilar en GitHub Actions | Gratis en la mayoría de los casos (los minutos de Mac gastan más cuota; un build de iOS tarda unos 15 a 25 minutos) | Por build |

## Paso 0. Antes de empezar (una vez)

1. **Publica la web en Lovable** después de unir el PR de "tiendas". La app del teléfono usa el sitio publicado para el Chef IA, el escáner de fotos y el borrado de cuenta, así que el sitio tiene que tener los cambios nuevos.
2. **Anota la dirección publicada** de tu web (hoy es `https://screenshot-to-soul-5758.lovable.app`, que ya viene puesta por defecto en la app). En GitHub ve a tu repositorio > **Settings** > **Secrets and variables** > **Actions** > pestaña **Variables** > **New repository variable**: nombre `NATIVE_API_ORIGIN`, valor esa dirección. Si no la pones, la app usa la dirección de vista previa de Lovable que ya tenía.
3. **Completa tus datos legales**: en `src/lib/legal.ts` hay dos campos vacíos, `LEGAL_OWNER` (tu nombre o el de tu empresa) y `LEGAL_CONTACT_EMAIL` (un correo de soporte). Puedes pedírselo a Lovable: "pon mi nombre X y mi correo Y en src/lib/legal.ts". Las tiendas exigen un contacto real.
4. Tus enlaces legales para las fichas de las tiendas serán `<tu dirección>/privacy` y `<tu dirección>/terms`.

## Parte A. Google Play (Android)

### A1. Crear la cuenta (una vez)
1. Entra a <https://play.google.com/console/signup> con tu cuenta de Google.
2. Elige **cuenta personal** (o de organización si tienes empresa con número D-U-N-S), paga USD 25 y verifica tu identidad con tu documento.
3. Las cuentas personales nuevas deben hacer una **prueba cerrada con al menos 12 personas durante 14 días** antes de poder publicar en producción. Ve juntando 12 correos de Gmail de amigos o familia.

### A2. Crear tu llave de firma (una vez)
Google necesita que cada versión vaya firmada con tu "llave de subida". Se crea con un archivo `.jks` y contraseñas que tú eliges. La forma más fácil sin instalar nada es pedirle a Claude en este proyecto: "créame el keystore de Android y dime cómo guardarlo", y luego guardar tú mismo los valores en GitHub. Lo importante:

- Guarda el archivo `.jks` y las contraseñas en un lugar seguro (por ejemplo tu gestor de contraseñas). Si los pierdes, Google puede restablecer la llave de subida, pero es un trámite.
- En GitHub > **Settings** > **Secrets and variables** > **Actions** > pestaña **Secrets**, crea estos cuatro secretos:
  - `ANDROID_KEYSTORE_BASE64`: el archivo `.jks` convertido a texto base64
  - `ANDROID_KEYSTORE_PASSWORD`: la contraseña del keystore
  - `ANDROID_KEY_ALIAS`: el alias de la llave (por ejemplo `mealflow`)
  - `ANDROID_KEY_PASSWORD`: la contraseña de la llave

### A3. Compilar la app para Play
1. En GitHub abre la pestaña **Actions** > **Android release (Google Play)** > **Run workflow**. Escribe la versión (por ejemplo `1.0.0`) y pulsa el botón verde.
2. Cuando termine (unos 10 minutos), abre la ejecución y descarga el archivo de **Artifacts**. Dentro está `app-release.aab`.

### A4. Crear la app en Play Console y subirla
1. En Play Console: **Crear app** > nombre "MealFlow", idioma español, tipo **App**, **Gratis** (puedes vender suscripciones dentro aunque la app sea gratis).
2. **Prueba cerrada** > crea una pista, agrega los correos de tus 12 testers, y en **Crear versión** sube el `.aab`. Acepta **Play App Signing** cuando te lo ofrezca.
3. Completa la sección **Contenido de la app** (Google no deja publicar sin esto):
   - **Política de privacidad**: `<tu dirección>/privacy`
   - **Acceso a la app**: indica que hay inicio de sesión y crea una **cuenta de prueba** (correo y contraseña) para los revisores.
   - **Anuncios**: no tiene anuncios.
   - **Clasificación de contenido**: llena el cuestionario (app de estilo de vida / salud, sin contenido sensible).
   - **Público objetivo**: mayores de 13 años.
   - **Seguridad de los datos**: declara que recoges correo, datos de salud y estado físico (peso, calorías, alergias), fotos (solo para analizarlas, no se guardan), y actividad en la app; que se cifran en tránsito; que no se comparten para publicidad; y que el usuario puede pedir que se borren (la app tiene **Eliminar cuenta** en Perfil, y el enlace web para borrar es `<tu dirección>/privacy`).
   - **App de salud**: MealFlow es de nutrición y bienestar, no es un dispositivo médico.
   - **Permisos de Health Connect**: Play te pedirá una declaración. Explica que lees pasos, calorías activas y peso para ajustar el plan de comidas, y que escribes nutrición e hidratación cuando el usuario registra comidas o agua. Indica que los datos no salen del teléfono ni se usan para publicidad.
4. **Ficha de Play Store**: descripción corta (80 caracteres), descripción larga, ícono 512×512 (puedes usar `assets/icon-only.png`), imagen destacada 1024×500, y al menos 2 capturas de teléfono.
5. Después de 14 días de prueba cerrada con 12 testers, pide **Acceso a producción** y envía la versión a revisión.

## Parte B. App Store (iPhone)

### B1. Crear la cuenta (una vez)
1. Necesitas un **Apple ID con verificación en dos pasos**.
2. Inscríbete en <https://developer.apple.com/programs/enroll/>. Si te inscribes como persona, tu nombre aparecerá como vendedor en la tienda. Paga USD 99. La aprobación puede tardar de horas a un par de días.
3. Cuando te aprueben, en <https://developer.apple.com/account> > **Membership details** copia tu **Team ID** (10 caracteres).

### B2. Crear la app en App Store Connect
1. Entra a <https://appstoreconnect.apple.com> > **Apps** > **+** > **Nueva app**.
2. Plataforma iOS, nombre "MealFlow" (si está tomado, prueba "MealFlow: plan de comidas"), idioma principal español, **ID de paquete**: `app.mealflow.mobile` (si no aparece en la lista, primero regístralo en developer.apple.com > **Identifiers** > **+** > App IDs, con ese mismo valor), SKU: `mealflow`.

### B3. Crear la llave de API para que GitHub firme y suba la app (una vez)
Con esta llave, el Mac de la nube crea solo los certificados y perfiles. No tienes que tocar certificados a mano.

1. App Store Connect > **Usuarios y acceso** > **Integraciones** > **App Store Connect API** > **Generar clave de API**. Nombre: "GitHub", acceso: **Admin** (necesario para crear certificados).
2. Copia el **Issuer ID** (arriba de la lista) y el **Key ID** de la clave nueva, y descarga el archivo `AuthKey_XXXX.p8`. Solo se puede descargar una vez: guárdalo bien.
3. En GitHub > **Settings** > **Secrets and variables** > **Actions** > **Secrets**, crea:
   - `APPLE_TEAM_ID`: tu Team ID
   - `ASC_KEY_ID`: el Key ID
   - `ASC_ISSUER_ID`: el Issuer ID
   - `ASC_KEY_P8_BASE64`: el contenido del archivo `.p8` convertido a base64 (Claude puede ayudarte a convertirlo, o en Windows/Mac hay webs y comandos para "base64 encode file")

### B4. Compilar y subir a TestFlight
1. GitHub > **Actions** > **iOS build (TestFlight)** > **Run workflow**, versión `1.0.0`.
2. Tarda unos 20 minutos. Al terminar, la versión aparece en App Store Connect > tu app > **TestFlight** después de 10 a 30 minutos de "procesamiento".
3. Para probarla en tu iPhone: instala la app **TestFlight** desde el App Store, y en App Store Connect > TestFlight > **Pruebas internas** agrégate como tester. Te llegará la invitación.

### B5. Enviar a revisión
En App Store Connect > tu app > versión **1.0**:

1. **Capturas**: al menos 3 de iPhone de 6,9" (1320×2868 px; sirven las de un iPhone 15/16 Pro Max o del simulador). La app es solo para iPhone, así que no necesitas capturas de iPad.
2. **Texto**: subtítulo (30 caracteres), descripción, palabras clave, **URL de soporte** (puede ser tu web) y **URL de política de privacidad** (`<tu dirección>/privacy`).
3. **Privacidad de la app** ("etiquetas nutricionales"): declara Correo, Salud y estado físico, Fotos (no vinculadas ni guardadas), Contenido del usuario, todo **vinculado al usuario**, **sin rastreo** (no tracking). La app usa HealthKit: en la nota para el revisor explica que es opcional y se activa en Perfil.
4. **Información para la revisión**: crea una **cuenta de prueba** y escribe el correo y la contraseña. Añade una nota: "Para probar: inicia sesión con la cuenta de prueba. El Chef IA y el escáner de fotos usan IA. La cuenta se puede borrar en Perfil > Eliminar cuenta."
5. **Clasificación por edad**: cuestionario, resultado esperado 4+ o 12+.
6. Elige el **build** que subió GitHub y pulsa **Enviar a revisión**. Apple suele responder en 1 a 3 días.

## Cobros dentro de la app (cuando decidas activarlos)

Hoy los pagos están apagados (`PAYMENTS_ENABLED = false`) y en el teléfono Premium aparece como "acceso anticipado gratis", sin botón de pago, para no tener problemas en la revisión.

Apple y Google exigen que las suscripciones digitales compradas dentro de la app usen sus sistemas de pago (cobran 15% el primer año si facturas menos de USD 1 millón). El código ya está preparado con **RevenueCat**, que une ambos. Cuando quieras activarlo:

1. Crea los productos de suscripción en App Store Connect (**Suscripciones**) y en Play Console (**Monetizar > Suscripciones**), con un plan mensual y uno anual. En Apple también debes firmar el **Acuerdo de apps de pago** y llenar datos bancarios y fiscales.
2. Crea una cuenta gratis en <https://www.revenuecat.com>, agrega las dos apps, un entitlement llamado `premium` y una "offering" con los paquetes mensual y anual.
3. Guarda las claves públicas de RevenueCat como variables de GitHub: `REVENUECAT_IOS_KEY` y `REVENUECAT_ANDROID_KEY`.
4. Pide a Claude: "activa los pagos con RevenueCat". Falta poner `PAYMENTS_ENABLED = true` y conectar el webhook de RevenueCat para que Premium se active también en la web.

## Si algo falla

- **El flujo de GitHub sale en rojo**: abre la ejecución, copia el error y pégalo en el proyecto. Los errores típicos son un secreto mal copiado.
- **Apple rechaza la app**: copia el mensaje de "Resolution Center" en el proyecto y lo resolvemos.
- **El Chef IA no responde en el teléfono**: revisa que publicaste la web en Lovable después de unir el PR y que `NATIVE_API_ORIGIN` apunta a esa dirección.

## Detalles técnicos (para quien mantenga el código)

- `bun run build:native` genera la app web estática en `.output/public` (modo SPA de TanStack Start) y `bunx cap sync` la copia a `android/` e `ios/`.
- Las funciones de servidor se llaman desde la app al sitio publicado (`src/lib/native.ts`); el servidor permite los orígenes `capacitor://localhost` y `https://localhost` solo en `/_serverFn/` (`src/server.ts`, `src/start.ts`).
- Para probar rápido contra un sitio en vivo: `CAP_SERVER_URL=https://… bunx cap sync`.
- Ícono y splash: se regeneran desde `assets/` con `bun run cap:assets`.
- Recordatorios: notificaciones locales (`src/lib/reminders.ts`), sin servidor de push.
- Inicio de sesión con Google está oculto en la app del teléfono: Google bloquea su login dentro de vistas web y, si se ofrece, Apple exige también "Iniciar sesión con Apple".
- Apple Salud / Health Connect: `src/lib/health.ts` (plugin `@capgo/capacitor-health`). Lee pasos, calorías activas y peso; escribe comidas (kcal) y agua. En Android se quitan del manifiesto todos los permisos de salud que no se usan. La URL de privacidad para Health Connect está en `android/app/src/main/res/values/strings.xml` (`health_connect_privacy_policy_url`): cámbiala a tu dominio publicado.
