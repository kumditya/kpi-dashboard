import React from 'react';
import { Box, Skeleton } from '@mui/material';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { FalloutReason } from '../../types';

interface FalloutReasonsChartProps {
  data: FalloutReason[];
  loading?: boolean;
}

const COLORS = ['#d32f2f', '#f44336', '#e57373', '#ef5350', '#ff5252', '#ff1744', '#c62828', '#b71c1c'];

const FalloutReasonsChart: React.FC<FalloutReasonsChartProps> = ({
  data,
  loading = false,
}) => {
  if (loading) {
    return <Skeleton variant="rectangular" height={300} />;
  }

  if (!data || data.length === 0) {
    return (
      <Box
        sx={{
          height: 300,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'text.secondary',
        }}
      >
        No fallout reasons available
      </Box>
    );
  }

  const chartData = data.slice(0, 8).map((item) => ({
    name: item.fallout_reason,
    value: item.occurrence_count,
    percentage: item.percentage,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percentage }) => `${name}: ${percentage.toFixed(1)}%`}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: any, name: string, props: any) => [
            `${value} (${props.payload.percentage.toFixed(1)}%)`,
            'Count',
          ]}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default FalloutReasonsChart;

// Made with Bob
