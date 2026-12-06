interface ModuleSpec {
  readonly phase: string;
  readonly title: string;
  readonly detail: string;
}

const MODULES: readonly ModuleSpec[] = [
  {
    phase: 'Fase 1',
    title: 'Agenda sin cruces',
    detail: 'Cálculo dinámico sobre jornada y exclusión transaccional tsrange en PostgreSQL.',
  },
  {
    phase: 'Fase 1',
    title: 'Pagos Wompi o efectivo',
    detail: 'Webhooks con firma de integridad y protección anti-bot contra citas falsas.',
  },
  {
    phase: 'Fase 1',
    title: 'Kardex y comisiones',
    detail: 'Movimientos auditables y snapshots de precio, costo y porcentaje por barbero.',
  },
  {
    phase: 'Fase 1',
    title: 'Fidelidad 5 + 1',
    detail: 'Identificación por celular con validación segura para redimir el sexto servicio.',
  },
  {
    phase: 'Fase 1',
    title: 'Aislamiento multi-tenant',
    detail: 'Row-Level Security y tenant_id obligatorio para separar cada negocio.',
  },
  {
    phase: 'Fase 2',
    title: 'Domicilios tipo Rappi',
    detail: 'Manicure, pedicure y catálogo de belleza o tiendas naturistas a domicilio.',
  },
];

export function ModulesOverview() {
  return (
    <section id="modulos" className="section" aria-labelledby="modulos-title">
      <h2 id="modulos-title">Módulos del sistema</h2>
      <div className="ruled-grid">
        {MODULES.map((item) => (
          <article key={item.title} className="ruled-item">
            <span className="muted">{item.phase}</span>
            <h3>{item.title}</h3>
            <p>{item.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
