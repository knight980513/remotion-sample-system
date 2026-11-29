import React from 'react';

export const WindLines: React.FC = () => {
  return (
    <svg
      width="100%"
      height="100%"
      style={{ position: 'absolute' }}
    >
      <path
        d="M1200 450 C1000 430 700 470 400 450"
        stroke="#95a5a6"
        strokeWidth="4"
        fill="none"
        strokeDasharray="20 10"
      />
    </svg>
  );
};
