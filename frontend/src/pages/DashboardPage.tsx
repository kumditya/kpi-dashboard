import React, { useState } from 'react';
import { Box, Grid, Typography, Paper, CircularProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { kpiService } from '../services/kpiService';
import { QUERY_KEYS, REFRESH_INTERVAL } from '../config/api';
import { DateRange } from '../types';
import KPICard from '../components/Dashboard/KPICard';
import TrendChart from '../components/Dashboard/TrendChart';
import DepartmentFalloutChart from '../components/Dashboard/DepartmentFalloutChart';
import FalloutReasonsChart from '../components/Dashboard/FalloutReasonsChart';
import DateRangeFilter from '../components/Dashboard/DateRangeFilter';

const DashboardPage: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange>({
    from: format(new Date(), 'yyyy-MM-dd'),
    to: format(new Date(), 'yyyy-MM-dd'),
  });

  // Fetch daily summary
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: [QUERY_KEYS.DAILY_SUMMARY, dateRange],
    queryFn: () => kpiService.getDailySummary(dateRange),
    refetchInterval: REFRESH_INTERVAL,
  });

  // Fetch trends
  const { data: trends, isLoading: trendsLoading } = useQuery({
    queryKey: [QUERY_KEYS.TRENDS, dateRange],
    queryFn: () => kpiService.getTrends('7d', dateRange),
    refetchInterval: REFRESH_INTERVAL,
  });

  // Fetch department fallouts
  const { data: departmentFallouts, isLoading: deptLoading } = useQuery({
    queryKey: [QUERY_KEYS.DEPARTMENT_FALLOUTS, dateRange],
    queryFn: () => kpiService.getDepartmentFallouts(dateRange),
    refetchInterval: REFRESH_INTERVAL,
  });

  // Fetch fallout reasons
  const { data: falloutReasons, isLoading: reasonsLoading } = useQuery({
    queryKey: [QUERY_KEYS.FALLOUT_REASONS, dateRange],
    queryFn: () => kpiService.getFalloutReasons(undefined, dateRange),
    refetchInterval: REFRESH_INTERVAL,
  });

  const handleDateRangeChange = (newRange: DateRange) => {
    setDateRange(newRange);
  };

  if (summaryLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" component="h1" fontWeight="bold">
          Dashboard
        </Typography>
        <DateRangeFilter dateRange={dateRange} onChange={handleDateRangeChange} />
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            title="Total Orders"
            value={summary?.total_orders || 0}
            change={summary?.comparison?.total_orders_change}
            loading={summaryLoading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            title="Successful Orders"
            value={summary?.successful_orders || 0}
            subtitle={`${summary?.success_rate?.toFixed(1) || 0}% success rate`}
            loading={summaryLoading}
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            title="Fallout Orders"
            value={summary?.fallout_orders || 0}
            subtitle={`${(100 - (summary?.success_rate || 0)).toFixed(1)}% fallout rate`}
            loading={summaryLoading}
            color="error"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            title="Avg Processing Time"
            value={`${summary?.avg_processing_time_ms || 0}ms`}
            loading={summaryLoading}
            color="info"
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3}>
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Order Processing Trends
            </Typography>
            <TrendChart data={trends || []} loading={trendsLoading} />
          </Paper>
        </Grid>
        
        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Department Fallouts
            </Typography>
            <DepartmentFalloutChart data={departmentFallouts || []} loading={deptLoading} />
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Top Fallout Reasons
            </Typography>
            <FalloutReasonsChart data={falloutReasons || []} loading={reasonsLoading} />
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default DashboardPage;

// Made with Bob
