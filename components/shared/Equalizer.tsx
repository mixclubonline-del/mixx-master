
import React, { useState, useEffect } from 'react';

const Equalizer: React.FC = () => {
  const [bars, setBars] = useState<number[]>(Array(16).fill(50));

  useEffect(() => {
    const interval = setInterval(() => {
      setBars(bars.map(() => Math.random() * 80 + 10)); // Random height between 10 and 90
    }, 200);
    return () => clearInterval(interval);
  }, [bars]);

  return (
    <div className="flex items-end justify-between h-40 bg-black/20 p-2 rounded-lg">
      {bars.map((height, i) => (
        <div
          key={i}
          className="w-[4%] rounded-t-sm bg-gradient-to-t from-[#00f2ea] to-cyan-600"
          style={{ height: `${height}%`, transition: 'height 0.15s ease-out' }}
        ></div>
      ))}
    </div>
  );
};

export default Equalizer;
