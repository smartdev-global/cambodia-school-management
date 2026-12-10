'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export function OverviewAreaChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
        <defs>
          <linearGradient id="smartEduBlue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#1d6ef5" stopOpacity={0.32} />
            <stop offset="95%" stopColor="#1d6ef5" stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            fontSize: '12px',
            boxShadow: '0 8px 20px rgba(10,37,88,0.08)',
          }}
        />
        <Area
          type="monotone"
          dataKey="count"
          stroke="#1d6ef5"
          strokeWidth={2.5}
          fillOpacity={1}
          fill="url(#smartEduBlue)"
          animationDuration={1100}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function OverviewDonutChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="val"
          nameKey="name"
          innerRadius={28}
          outerRadius={44}
          paddingAngle={3}
          animationDuration={1000}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: '10px', fontSize: '11px' }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
