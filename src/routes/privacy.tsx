import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { LEGAL_OWNER, contactText } from "@/lib/legal";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Política de privacidad — MealFlow" },
      { name: "description", content: "Qué datos usa MealFlow, para qué y cómo puedes borrarlos." },
      { property: "og:title", content: "Política de privacidad — MealFlow" },
      {
        property: "og:description",
        content: "Qué datos usa MealFlow, para qué y cómo puedes borrarlos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Política de privacidad">
      <p>
        MealFlow{LEGAL_OWNER ? `, operada por ${LEGAL_OWNER},` : ""} te ayuda a planear comidas,
        compras y presupuesto. Esta política explica qué datos usamos, para qué y qué control
        tienes. Aplica a la web y a las apps de iOS y Android.
      </p>
      <LegalSection title="Datos que guardamos">
        <ul className="list-disc pl-5 grid gap-1">
          <li>Cuenta: tu correo electrónico y tu contraseña (cifrada).</li>
          <li>
            Tu perfil y tu plan: objetivo, sexo, edad, estatura, peso, metas de calorías y agua,
            dieta, alergias y las personas de tu hogar que agregues.
          </li>
          <li>
            Lo que registras: despensa, listas de compras, gastos, comidas, nutrición, hidratación y
            recetas guardadas o creadas.
          </li>
          <li>Fotos de comida o de tu nevera, solo cuando tú eliges escanearlas.</li>
        </ul>
      </LegalSection>
      <LegalSection title="Para qué los usamos">
        <p>
          Solo para darte el servicio: calcular tu plan, sugerir recetas sin tus alérgenos, estimar
          calorías y costos y guardar tu información entre dispositivos.
        </p>
        <p>
          No vendemos tus datos, no mostramos publicidad personalizada y no te rastreamos en otras
          apps o sitios.
        </p>
      </LegalSection>
      <LegalSection title="Inteligencia artificial">
        <p>
          Cuando usas el Chef IA o escaneas una foto, enviamos tu pregunta o la foto, junto con tus
          preferencias y alergias, a un proveedor de modelos de IA a través de la pasarela de IA de
          Lovable, solo para generar la respuesta. No guardamos las fotos en nuestra base de datos.
          Las calorías y los valores nutricionales son estimaciones y no son consejo médico.
        </p>
      </LegalSection>
      <LegalSection title="Dónde se guardan">
        <p>
          Tus datos se guardan en la nube de Lovable (basada en Supabase), con conexiones cifradas y
          reglas que solo te dejan ver tus propios datos.
        </p>
      </LegalSection>
      <LegalSection title="Permisos del teléfono">
        <ul className="list-disc pl-5 grid gap-1">
          <li>
            Cámara y fotos: solo para escanear comida, tu nevera o códigos de barras cuando tú lo
            pides.
          </li>
          <li>
            Notificaciones: solo para los recordatorios que actives. Se programan en tu teléfono.
          </li>
        </ul>
      </LegalSection>
      <LegalSection title="Apple Salud y Health Connect">
        <p>
          Solo si lo activas en Perfil, MealFlow lee de Apple Salud (iPhone) o Health Connect
          (Android) tus pasos, calorías activas y peso, y guarda allí las comidas (calorías) y el
          agua que registras. Estos datos se quedan en tu teléfono: no los enviamos a nuestros
          servidores, no los usamos para publicidad y no los compartimos con nadie. Puedes
          desconectarlo en cualquier momento desde Perfil o desde los ajustes de salud de tu
          teléfono.
        </p>
      </LegalSection>
      <LegalSection title="Pagos">
        <p>
          Si en el futuro compras MealFlow Premium dentro de la app, el pago lo procesa Apple o
          Google. Nosotros no vemos ni guardamos los datos de tu tarjeta.
        </p>
      </LegalSection>
      <LegalSection title="Tus derechos y cómo borrar tus datos">
        <p>
          Puedes ver y corregir tus datos en{" "}
          <Link to="/profile" className="underline">
            Perfil
          </Link>
          . Desde ahí también puedes
          <strong> eliminar tu cuenta</strong>: borramos tu cuenta y todos tus datos de inmediato.
          Si no puedes entrar, escríbenos a {contactText()} y lo haremos por ti.
        </p>
      </LegalSection>
      <LegalSection title="Menores">
        <p>MealFlow no está dirigida a menores de 13 años y no recogemos sus datos a sabiendas.</p>
      </LegalSection>
      <LegalSection title="Cambios y contacto">
        <p>
          Si cambiamos esta política, actualizaremos la fecha de arriba. Para cualquier pregunta
          escríbenos a {contactText()}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
