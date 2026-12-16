// Tinted fields with no outline, for search panels
export const filterFieldSx = {
  '& .MuiInputBase-input': {
    boxSizing: 'border-box',
    height: '3rem',
    padding: '0.75rem',
  },
  '& .MuiOutlinedInput-root': {
    backgroundColor: 'action.hover',
    borderRadius: '10px',
  },
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: 'transparent',
  },
  '& .Mui-error .MuiOutlinedInput-notchedOutline': {
    borderColor: 'error.main',
  },
};
