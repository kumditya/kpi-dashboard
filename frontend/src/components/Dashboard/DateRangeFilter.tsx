import React, { useState } from 'react';
import {
  Box,
  Button,
  ButtonGroup,
  TextField,
  Popover,
  Stack,
} from '@mui/material';
import { CalendarToday } from '@mui/icons-material';
import { format, subDays, startOfMonth } from 'date-fns';
import { DateRange, DateRangePreset } from '../../types';

interface DateRangeFilterProps {
  dateRange: DateRange;
  onChange: (range: DateRange) => void;
}

const DateRangeFilter: React.FC<DateRangeFilterProps> = ({ dateRange, onChange }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [customFrom, setCustomFrom] = useState(dateRange.from);
  const [customTo, setCustomTo] = useState(dateRange.to);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);

  const handlePresetClick = (preset: DateRangePreset) => {
    const today = new Date();
    let from: string;
    let to: string = format(today, 'yyyy-MM-dd');

    switch (preset) {
      case 'today':
        from = format(today, 'yyyy-MM-dd');
        break;
      case 'yesterday':
        from = format(subDays(today, 1), 'yyyy-MM-dd');
        to = format(subDays(today, 1), 'yyyy-MM-dd');
        break;
      case 'last7days':
        from = format(subDays(today, 6), 'yyyy-MM-dd');
        break;
      case 'last30days':
        from = format(subDays(today, 29), 'yyyy-MM-dd');
        break;
      case 'thisMonth':
        from = format(startOfMonth(today), 'yyyy-MM-dd');
        break;
      default:
        return;
    }

    onChange({ from, to });
    handleClose();
  };

  const handleCustomApply = () => {
    onChange({ from: customFrom, to: customTo });
    handleClose();
  };

  return (
    <Box>
      <Button
        variant="outlined"
        startIcon={<CalendarToday />}
        onClick={handleClick}
      >
        {dateRange.from === dateRange.to
          ? format(new Date(dateRange.from), 'MMM dd, yyyy')
          : `${format(new Date(dateRange.from), 'MMM dd')} - ${format(new Date(dateRange.to), 'MMM dd, yyyy')}`}
      </Button>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <Box sx={{ p: 2, minWidth: 300 }}>
          <Stack spacing={2}>
            <ButtonGroup orientation="vertical" fullWidth>
              <Button onClick={() => handlePresetClick('today')}>Today</Button>
              <Button onClick={() => handlePresetClick('yesterday')}>Yesterday</Button>
              <Button onClick={() => handlePresetClick('last7days')}>Last 7 Days</Button>
              <Button onClick={() => handlePresetClick('last30days')}>Last 30 Days</Button>
              <Button onClick={() => handlePresetClick('thisMonth')}>This Month</Button>
            </ButtonGroup>

            <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
              <TextField
                label="From"
                type="date"
                fullWidth
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ mb: 2 }}
              />
              <TextField
                label="To"
                type="date"
                fullWidth
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ mb: 2 }}
              />
              <Button
                variant="contained"
                fullWidth
                onClick={handleCustomApply}
              >
                Apply Custom Range
              </Button>
            </Box>
          </Stack>
        </Box>
      </Popover>
    </Box>
  );
};

export default DateRangeFilter;

// Made with Bob
