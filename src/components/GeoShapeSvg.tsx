import React from 'react';
import { GeoShapeType } from '../types/studio';

interface GeoShapeSvgProps {
  geoType?: GeoShapeType;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
}

export const GeoShapeSvg: React.FC<GeoShapeSvgProps> = ({
  geoType = 'rect',
  fill = '#a855f7',
  stroke = '#ffffff',
  strokeWidth = 0,
  className = 'w-full h-full block',
}) => {
  const f = fill === 'transparent' ? 'none' : fill;
  const sw = Number(strokeWidth) || 0;
  const s = sw > 0 ? stroke : 'none';
  const common = {
    fill: f,
    stroke: s,
    strokeWidth: sw,
    strokeLinejoin: 'round' as const,
    vectorEffect: 'non-scaling-stroke' as const,
  };
  const par = geoType === 'rect' ? 'none' : 'xMidYMid meet';

  if (geoType === 'circle') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio={par} className={className}>
        <ellipse cx="50" cy="50" rx="48" ry="48" {...common} />
      </svg>
    );
  }
  if (geoType === 'triangle') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio={par} className={className}>
        <polygon points="50,4 96,96 4,96" {...common} />
      </svg>
    );
  }
  if (geoType === 'diamond') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio={par} className={className}>
        <polygon points="50,4 96,50 50,96 4,50" {...common} />
      </svg>
    );
  }
  if (geoType === 'hexagon') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio={par} className={className}>
        <polygon points="25,4 75,4 98,50 75,96 25,96 2,50" {...common} />
      </svg>
    );
  }
  if (geoType === 'star') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio={par} className={className}>
        <polygon points="50,4 63,36 97,38 71,60 79,94 50,75 21,94 29,60 3,38 37,36" {...common} />
      </svg>
    );
  }
  if (geoType === 'heart') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio={par} className={className}>
        <path
          d="M50,88 C50,88 8,60 8,32 C8,16 20,6 34,6 C43,6 48,12 50,18 C52,12 57,6 66,6 C80,6 92,16 92,32 C92,60 50,88 50,88 Z"
          {...common}
        />
      </svg>
    );
  }
  if (geoType === 'arrow') {
    return (
      <svg viewBox="0 0 120 80" preserveAspectRatio={par} className={className}>
        <polygon points="4,40 42,6 42,24 116,24 116,56 42,56 42,74" {...common} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio={par} className={className}>
      <rect x="2" y="2" width="96" height="96" rx="4" {...common} />
    </svg>
  );
};
