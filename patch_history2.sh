#!/bin/bash
cat << 'INNER_EOF' > src/components/HistoryTimeline.tsx
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

export const ERAS = [
  { id: 'bbs', label: 'BBS & Early Warez', start: 0, color: '#fbbc04' },
  { id: 'irc', label: 'The Scene & IRC', start: 0.2, color: '#ea4335' },
  { id: 'wow_vanilla', label: 'WoW Vanilla & Ventrilo', start: 0.4, color: '#4285f4' },
  { id: 'wow_expansions', label: 'Guild Drama & Raids', start: 0.6, color: '#34a853' },
  { id: 'classic', label: 'Classic Era Nostalgia', start: 0.8, color: '#9c27b0' }
];

interface HistoryTimelineProps {
  currentTime: number;
  duration: number;
  onChapterChange?: (chapter: string) => void;
}

export function HistoryTimeline({ currentTime, duration, onChapterChange }: HistoryTimelineProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeEra, setActiveEra] = useState<string>('');

  const progress = duration > 0 ? currentTime / duration : 0;

  useEffect(() => {
    // Determine active era
    let current = ERAS[0];
    for (let i = ERAS.length - 1; i >= 0; i--) {
      if (progress >= ERAS[i].start) {
        current = ERAS[i];
        break;
      }
    }
    
    if (current.label !== activeEra) {
      setActiveEra(current.label);
      if (onChapterChange) {
        onChapterChange(current.label);
      }
    }
  }, [progress, activeEra, onChapterChange]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 300;
    const height = 60;
    const margin = { top: 10, right: 20, bottom: 20, left: 20 };
    const innerWidth = width - margin.left - margin.right;

    // Scale
    const xScale = d3.scaleLinear()
      .domain([0, 1])
      .range([0, innerWidth]);

    const svg = d3.select(svgRef.current);
    
    // Initialize if not present
    if (svg.select('g').empty()) {
      svg.attr('width', '100%').attr('height', height);

      const g = svg.append('g')
        .attr('class', 'main-group')
        .attr('transform', `translate(${margin.left},${margin.top})`);

      // Draw baseline
      g.append('line')
        .attr('class', 'baseline')
        .attr('x1', 0)
        .attr('y1', 20)
        .attr('x2', innerWidth)
        .attr('y2', 20)
        .attr('stroke', '#ffffff')
        .attr('stroke-opacity', 0.2)
        .attr('stroke-width', 2);

      // Draw Eras
      const eraGroups = g.selectAll('.era')
        .data(ERAS)
        .enter()
        .append('g')
        .attr('class', 'era')
        .attr('transform', d => `translate(${xScale(d.start)}, 0)`);

      eraGroups.append('circle')
        .attr('class', 'era-pulse')
        .attr('cx', 0)
        .attr('cy', 20)
        .attr('r', 8)
        .attr('fill', d => d.color)
        .style('opacity', 0)
        .style('transform-origin', 'center');

      eraGroups.append('circle')
        .attr('class', 'era-circle')
        .attr('cx', 0)
        .attr('cy', 20)
        .attr('r', 4)
        .attr('fill', d => d.color)
        .attr('stroke', '#000')
        .attr('stroke-width', 2)
        .style('transition', 'r 0.3s ease');

      eraGroups.append('text')
        .attr('class', 'era-label')
        .attr('x', 0)
        .attr('y', 40)
        .attr('text-anchor', 'middle')
        .text(d => d.label)
        .attr('fill', '#ffffff80')
        .style('font-size', '9px')
        .style('font-family', 'monospace')
        .style('transition', 'fill 0.3s ease, font-weight 0.3s ease');

      g.append('polygon')
        .attr('class', 'progress-indicator')
        .attr('points', '-6,-8 6,-8 0,0')
        .attr('fill', '#fff')
        .attr('transform', `translate(0, 15)`);
    }

    // Update dimensions in case of resize
    svg.select('.baseline').attr('x2', innerWidth);
    svg.selectAll('.era').data(ERAS).attr('transform', d => `translate(${xScale(d.start)}, 0)`);

    // Update active state
    svg.selectAll('.era-circle')
      .attr('r', (d: any) => (activeEra === d.label ? 8 : 4));
    
    svg.selectAll('.era-pulse')
      .classed('animate-ping', (d: any) => activeEra === d.label)
      .style('opacity', (d: any) => activeEra === d.label ? 0.7 : 0);
    
    svg.selectAll('.era-label')
      .attr('fill', (d: any) => (activeEra === d.label ? '#fff' : '#ffffff80'))
      .style('font-weight', (d: any) => (activeEra === d.label ? 'bold' : 'normal'));

    // Update progress indicator
    svg.select('.progress-indicator')
      .attr('transform', `translate(${xScale(progress)}, 15)`);

  }, [progress, activeEra]);

  return (
    <div className="w-full flex flex-col items-center mt-6">
      <div className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/50 mb-2">
        History Timeline
      </div>
      <div ref={containerRef} className="w-full relative h-[60px]">
        <svg ref={svgRef} className="absolute inset-0" />
      </div>
    </div>
  );
}
INNER_EOF
