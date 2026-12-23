"use client";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { reps } from "@/lib/demo";
export default function Activity({ days }: { days: number }) {
  const data = reps
    .map((value, i) => ({
      value,
      date: new Date(Date.UTC(2026, 11, i - 6)).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        timeZone: "UTC",
      }),
    }))
    .slice(-days);
  return (
    <article className="min-w-0">
      <h2>Atividade dos alunos</h2>
      <p>Registros de treino por dia</p>
      <div className="mt-6 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 8, right: 16, bottom: 0, left: -24 }}
          >
            <defs>
              <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f67a3a" stopOpacity=".38" />
                <stop offset="1" stopColor="#f67a3a" stopOpacity=".01" />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="#37404a"
              strokeDasharray="4 5"
            />
            <XAxis
              dataKey="date"
              tickMargin={10}
              minTickGap={18}
              stroke="#b7bbc0"
              axisLine={false}
              tickLine={false}
              fontSize={12}
            />
            <YAxis
              stroke="#b7bbc0"
              fontSize={12}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                background: "#111418",
                border: "1px solid #3b434d",
                borderRadius: 10,
              }}
            />
            <Area
              name="Registros"
              dataKey="value"
              type="monotone"
              stroke="#f67a3a"
              strokeWidth={3}
              fill="url(#fill)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
