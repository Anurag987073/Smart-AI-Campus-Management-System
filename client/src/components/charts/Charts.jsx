import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie, ReferenceLine } from 'recharts';

const PALETTE = ['#0F172A', '#2563EB', '#16A34A', '#EA7A12', '#DC2626', '#64748B', '#94A3B8', '#CBD5E1', '#475569'];
const axis = { fontSize: 12, fill: '#6B7280' };

export function SimpleBar({ data, xKey = 'name', yKey = 'value', height = 260, referenceLine, domain, colorFn, horizontal = false }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 8, left: horizontal ? 24 : -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F3" vertical={horizontal} horizontal={!horizontal} />
        {horizontal ? <><XAxis type="number" tick={axis} axisLine={false} tickLine={false} domain={domain} /><YAxis type="category" dataKey={xKey} tick={axis} axisLine={false} tickLine={false} width={90} /></>
          : <><XAxis dataKey={xKey} tick={axis} axisLine={false} tickLine={false} interval={0} /><YAxis tick={axis} axisLine={false} tickLine={false} domain={domain} allowDecimals={false} /></>}
        <Tooltip cursor={{ fill: '#F7F8FA' }} contentStyle={{ borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 12 }} />
        {referenceLine !== undefined && (horizontal ? <ReferenceLine x={referenceLine} stroke="#9CA3AF" strokeDasharray="4 4" /> : <ReferenceLine y={referenceLine} stroke="#9CA3AF" strokeDasharray="4 4" label={{ value: `${referenceLine}%`, fontSize: 11, fill: '#6B7280', position: 'insideTopRight' }} />)}
        <Bar dataKey={yKey} radius={[6, 6, 0, 0]} maxBarSize={36}>
          {data.map((d, i) => <Cell key={i} fill={colorFn ? colorFn(d) : '#0F172A'} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, height = 220 }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const shown = data.filter((d) => d.value > 0);
  if (!total) return <p className="py-10 text-center text-sm text-ink-muted">No data yet</p>;
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row">
      <div style={{ width: height, height }} className="shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={shown} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none">
              {shown.map((d, i) => <Cell key={d.name} fill={PALETTE[data.indexOf(d) % PALETTE.length]} />)}
            </Pie>
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-ink-soft"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{d.name}</span>
            <span className="font-medium">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
