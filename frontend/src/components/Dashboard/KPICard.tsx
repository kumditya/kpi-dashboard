import React from 'react';
import { Card, CardContent, Typography, Box, Skeleton } from '@mui/material';
import { TrendingUp, TrendingDown } from '@mui/icons-material';

interface KPICardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  change?: number;
  loading?: boolean;
  color?: 'primary' | 'success' | 'error' | 'warning' | 'info';
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtitle,
  change,
  loading = false,
  color = 'primary',
}) => {
  const getChangeColor = () => {
    if (!change) return 'text.secondary';
    return change > 0 ? 'success.main' : 'error.main';
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="40%" height={40} />
          <Skeleton variant="text" width="50%" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      sx={{
        height: '100%',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: 4,
        },
      }}
    >
      <CardContent>
        <Typography color="text.secondary" gutterBottom variant="body2">
          {title}
        </Typography>
        <Typography variant="h4" component="div" color={`${color}.main`} fontWeight="bold">
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {subtitle}
          </Typography>
        )}
        {change !== undefined && (
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
            {change > 0 ? (
              <TrendingUp sx={{ fontSize: 20, color: getChangeColor() }} />
            ) : change < 0 ? (
              <TrendingDown sx={{ fontSize: 20, color: getChangeColor() }} />
            ) : null}
            <Typography variant="body2" sx={{ ml: 0.5, color: getChangeColor() }}>
              {change > 0 ? '+' : ''}
              {change}% from yesterday
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default KPICard;

// Made with Bob
