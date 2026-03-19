import React, { useState, useEffect } from 'react';

/**
 * Top-right status area displaying:
 * 1. Live clock showing time + date (e.g., "01:17:08am 02/14/2024")
 * 2. Background task status (e.g., "No Running Background Tasks")
 *
 * Positioned absolutely in the top-right corner of the app,
 * overlaying the navigation bar area.
 */

const StatusBar: React.FC = () => {
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  // Update the clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  /**
   * Format time as "hh:mm:ssam/pm" (e.g., "01:17:08am")
   * Format date as "MM/DD/YYYY" (e.g., "02/14/2024")
   */
  const formatTime = (date: Date): string => {
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12;
    hours = hours === 0 ? 12 : hours;
    const hoursStr = hours.toString().padStart(2, '0');
    return `${hoursStr}:${minutes}:${seconds}${ampm}`;
  };

  const formatDate = (date: Date): string => {
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${month}/${day}/${year}`;
  };

  return (
    <div className="flex flex-col items-end text-right no-select">
      {/* Time and date on one line */}
      <span className="text-base text-text-primary font-medium">
        {formatTime(currentTime)} {formatDate(currentTime)}
      </span>
      {/* Task status */}
      <span className="text-sm text-text-secondary">
        No Running Background Tasks
      </span>
    </div>
  );
};

export default StatusBar;
