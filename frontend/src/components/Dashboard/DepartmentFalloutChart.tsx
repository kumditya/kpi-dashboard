import React from 'react';
import { Box, Skeleton } from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { DepartmentFallout } from '../../types';

interface DepartmentFalloutChartProps {
  data: DepartmentFallout[];
  loading?: boolean;
}

const COLORS = ['#d32f2f', '#f44336', '#e57373', '#ef5350', '#ff5252'];

const DepartmentFalloutChart: React.FC<DepartmentFalloutChartProps> = ({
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
        No fallout data available
      </Box>
    );
  }

  const chartData = data
    .sort((a, b) => b.fallout_count - a.fallout_count)
    .slice(0, 5)
    .map((item) => ({
      name: item.department_name,
      fallouts: item.fallout_count,
      rate: item.fallout_rate,
    }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" />
        <YAxis dataKey="name" type="category" width={100} />
        <Tooltip
          formatter={(value: any, name: string) => {
            if (name === 'fallouts') return [value, 'Fallouts'];
            return [value, name];
          }}
        />
        <Bar dataKey="fallouts" radius={[0, 8, 8, 0]}>
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default DepartmentFalloutChart;

// Made with Bob
