import type { routes } from '../app/routes';
export default function Pending({ route }: { route: (typeof routes)[number] }) {
  const Icon = route.icon;
  return (
    <section className="rounded-lg border border-dashed border-kerb p-10 text-center text-muted">
      <Icon className="mx-auto mb-3" size={32} />
      <p>{route.empty}</p>
    </section>
  );
}
