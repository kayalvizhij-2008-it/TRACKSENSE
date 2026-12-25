import type { CSSProperties } from 'react';

export const AXIS_TICK = { fill: '#A0AAA1', fontSize: 10 };
export const AXIS_LINE = { stroke: 'rgba(145,217,178,0.18)' };
export const GRID_STROKE = 'rgba(145,217,178,0.08)';
export const TOOLTIP_STYLE: CSSProperties = {
  background: 'rgba(8,13,10,0.96)',
  border: '1px solid rgba(145,217,178,0.25)',
  borderRadius: 10,
  color: '#F3F3EA',
  fontSize: 12,
  boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
  padding: '8px 10px',
};
export const TOOLTIP_LABEL_STYLE: CSSProperties = { color: '#91D9B2', fontSize: 11, marginBottom: 2 };
export const TOOLTIP_ITEM_STYLE: CSSProperties = { color: '#F3F3EA', fontSize: 12 };
export const BAR_CURSOR = { fill: 'rgba(32,201,130,0.08)', stroke: 'rgba(145,217,178,0.2)' };
