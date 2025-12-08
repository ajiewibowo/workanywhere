import { getRoleSlots } from "@/lib/programmatic/slots/ui-loader";
import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

export default async function RoleContent({ slug }: { slug: string }) {
  const slots = await getRoleSlots(slug);

  if (!slots) {
    return (
      <div className="opacity-60 text-sm">
        Content is being prepared. Please check back shortly.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h2>Overview</h2>
        <p>{slots.overview}</p>
      </section>

      <section>
        <h2>Key Skills</h2>
        <ul>
          {slots.keySkills.map(s => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Responsibilities</h2>
        <ul>
          {slots.responsibilities.map(r => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Market Insights</h2>
        <p>{slots.marketInsights}</p>
      </section>

      {slots.faq && slots.faq.length > 0 && (
        <section>
          <h2>FAQ</h2>
          <dl>
            {slots.faq.map((item, idx) => (
              <div key={idx}>
                <dt>{item.q}</dt>
                <dd>{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {slots.marketSignals && (
        <section>
          <h2>Market Signals</h2>
          <p>{slots.marketSignals}</p>
        </section>
      )}

      {slots.relatedRoles && slots.relatedRoles.length > 0 && (
        <section>
          <h2>Related Roles</h2>
          <ul>
            {slots.relatedRoles.map(role => (
              <li key={role}>{role}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
