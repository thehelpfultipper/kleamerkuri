import React from 'react';
import { MARKS, MarkName } from './marks';

interface MarkProps {
  name: MarkName;
  className?: string;
}

/**
 * Reserves the space where the pen draws a mark. The still copy inside shows only when
 * the pen isn't running (no JavaScript).
 */
const Mark: React.FC<MarkProps> = ({ name, className = '' }) => {
  const { d, width } = MARKS[name];
  return (
    <div className={`pen-mark ${className}`} data-pen-mark={name} aria-hidden="true">
      <svg className="pen-mark__still" viewBox={`0 -4 ${width} 112`}>
        <path d={d} />
      </svg>
    </div>
  );
};

export default Mark;
