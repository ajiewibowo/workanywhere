// app/sandbox/programmatic/components/role/MarketSignalsBlock.tsx

type SignalsData = {
  activity: string | null;
  openings: number | null;
  trend: string | null;
} | null;

export default function MarketSignalsBlock({ data }: { data: SignalsData }) {
  if (!data || (!data.activity && !data.openings && !data.trend)) return null;

  return (
    <section className="mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Market Signals</h3>

      <div className="grid grid-cols-1 gap-1 text-gray-700">
        {data.activity && <p>Activity Level: {data.activity}</p>}
        {data.openings && <p>Openings: {data.openings}</p>}
        {data.trend && <p>Trend Velocity: {data.trend}</p>}
      </div>
    </section>
  );
}
