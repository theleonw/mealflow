import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { LEGAL_OWNER, contactText } from "@/lib/legal";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Términos de uso — MealFlow" },
      { name: "description", content: "Las reglas para usar MealFlow." },
      { property: "og:title", content: "Términos de uso — MealFlow" },
      { property: "og:description", content: "Las reglas para usar MealFlow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage title="Términos de uso">
      <p>
        Al crear una cuenta o usar MealFlow{LEGAL_OWNER ? ` (de ${LEGAL_OWNER})` : ""} aceptas estos
        términos.
      </p>
      <LegalSection title="El servicio">
        <p>
          MealFlow te ayuda a planear comidas, compras, presupuesto y nutrición. Podemos mejorar,
          cambiar o retirar funciones con el tiempo.
        </p>
      </LegalSection>
      <LegalSection title="No es consejo médico">
        <p>
          Los planes, calorías, macros, costos y respuestas del Chef IA son estimaciones generales.
          No reemplazan a un médico o nutricionista. Revisa siempre las etiquetas de los alimentos
          si tienes alergias: la app no puede garantizar que un alimento esté libre de alérgenos.
        </p>
      </LegalSection>
      <LegalSection title="Tu cuenta">
        <p>
          Eres responsable de tu cuenta y de lo que registras. Puedes eliminarla cuando quieras
          desde{" "}
          <Link to="/profile" className="underline">
            Perfil
          </Link>
          .
        </p>
      </LegalSection>
      <LegalSection title="Uso aceptable">
        <p>
          No uses MealFlow para actividades ilegales, para intentar acceder a datos de otras
          personas ni para sobrecargar o dañar el servicio.
        </p>
      </LegalSection>
      <LegalSection title="Suscripciones">
        <p>
          Si MealFlow Premium se ofrece dentro de la app, se cobra a través de tu cuenta de Apple o
          Google, se renueva automáticamente salvo que la canceles al menos 24 horas antes del final
          del periodo, y la gestionas o cancelas desde los ajustes de suscripciones de tu teléfono.
        </p>
      </LegalSection>
      <LegalSection title="Responsabilidad">
        <p>
          MealFlow se ofrece «tal cual». En la medida que permita la ley, no respondemos por daños
          indirectos derivados del uso de las estimaciones de la app.
        </p>
      </LegalSection>
      <LegalSection title="Contacto">
        <p>
          Escríbenos a {contactText()}. Consulta también la{" "}
          <Link to="/privacy" className="underline">
            Política de privacidad
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
