import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

const DepartmentsPage: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" component="h1" fontWeight="bold" gutterBottom>
        Departments
      </Typography>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="body1" color="text.secondary">
          Department management page - Coming soon
        </Typography>
      </Paper>
    </Box>
  );
};

export default DepartmentsPage;

// Made with Bob
