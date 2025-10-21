import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { historicalStockData } from '../data/mockData';
import { PALETTE } from '../theme/palette';

interface StockChartProps {
  depCode: string;
  depName: string;
}

const StockChart = ({ depCode, depName }: StockChartProps) => {
  const [year, setYear] = useState('2024');
  const depData = historicalStockData[depCode];

  if (!depData) {
    return (
      <p className="text-center text-neutral-400">
        No historical data available for this department.
      </p>
    );
  }

  const yearData = depData[year];

  return (
    <div className="w-full h-full flex flex-col text-white">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold">
          {depName} ({depCode}) - Historique du Stock
        </h3>
        <div className="flex space-x-2">
          {Object.keys(depData).map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${
                year === y ? 'bg-brand-500 text-white' : 'bg-brand-700 hover:bg-brand-600'
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      {/* parent avec une hauteur explicite pour ResponsiveContainer */}
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={yearData}>
            <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.neutral[600]} />
            <XAxis dataKey="week" stroke={PALETTE.neutral[400]} />
            <YAxis yAxisId="left" stroke={PALETTE.chart.stock} />
            <YAxis yAxisId="right" orientation="right" stroke={PALETTE.chart.flu} />
            <Tooltip
              contentStyle={{
                backgroundColor: PALETTE.neutral[900],
                border: `1px solid ${PALETTE.neutral[600]}`
              }}
              labelStyle={{ color: PALETTE.neutral[50] }}
            />
            <Legend />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="stock"
              name="Stock"
              stroke={PALETTE.chart.stock}
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 6 }}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="deliveries"
              name="Livraisons"
              stroke={PALETTE.chart.deliveries}
              strokeWidth={1}
              dot={false}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="acts"
              name="Actes"
              stroke={PALETTE.chart.acts}
              strokeWidth={1}
              dot={false}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="fluActivity"
              name="Activité Grippale"
              stroke={PALETTE.chart.flu}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default StockChart;
