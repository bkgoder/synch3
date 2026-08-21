import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

export const ERAS = [
  { id: 'bbs', label: 'BBS & Early Warez', desc: 'Mailboxen & 90er NFO Scene', start: 0, color: '#fbbc04' },
  { id: 'irc', label: 'The Scene & IRC', desc: '0-Day Release Groups & Chiptunes', start: 0.2, color: '#ea4335' },
  { id: 'wow_vanilla', label: 'WoW Vanilla & Ventrilo', desc: '40-Mann Raids & DKP Drama', start: 0.4, color: '#4285f4' },
  { id: 'wow_expansions', label: 'Guild Drama & Boss Kills', desc: 'First Kills & Raid Rage', start: 0.6, color: '#34a853' },
  { id: 'classic', label: 'Classic Era Nostalgia', desc: 'Legenden & Retrospektive', start: 0.8, color: '#9c27b0' }
];

interface HistoryTimelineProps {
  currentTime: number;
  duration: number;
  onChapterChange?: (chapter: string) => void;
}

export function HistoryTimeline({ currentTime, duration, onChapterChange }: HistoryTimelineProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeEra, setActiveEra] = useState<string>(ERAS[0].label);

  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  useEffect(() => {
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

    const width = containerRef.current.clientWidth || 320;
    const height = 75;
    const margin = { top: 15, right: 30, bottom: 25, left: 30 };
    const innerWidth = width - margin.left - margin.right;

    const xScale = d3.scaleLinear()
      .domain([0, 1])
      .range([0, innerWidth]);

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clean redraw on resize or mount

    svg.attr('width', width).attr('height', height);

    // Defs for glow filters
    const defs = svg.append('defs');
    
    // Glow filter
    const filter = defs.append('filter')
      .attr('id', 'timeline-glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');

    filter.append('feGaussianBlur')
      .attr('stdDeviation', '4')
      .attr('result', 'coloredBlur');

    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    const g = svg.append('g')
      .attr('class', 'main-group')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Baseline background
    g.append('line')
      .attr('class', 'baseline-bg')
      .attr('x1', 0)
      .attr('y1', 20)
      .attr('x2', innerWidth)
      .attr('y2', 20)
      .attr('stroke', '#ffffff')
      .attr('stroke-opacity', 0.15)
      .attr('stroke-width', 3)
      .attr('stroke-linecap', 'round');

    // Active progress line
    g.append('line')
      .attr('class', 'baseline-active')
      .attr('x1', 0)
      .attr('y1', 20)
      .attr('x2', xScale(progress))
      .attr('y2', 20)
      .attr('stroke', 'url(#timeline-gradient)')
      .attr('stroke-width', 3.5)
      .attr('stroke-linecap', 'round');

    // Timeline Gradient
    const gradient = defs.append('linearGradient')
      .attr('id', 'timeline-gradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');

    gradient.append('stop').attr('offset', '0%').attr('stop-color', '#4285f4');
    gradient.append('stop').attr('offset', '50%').attr('stop-color', '#34a853');
    gradient.append('stop').attr('offset', '100%').attr('stop-color', '#fbbc04');

    // Draw Eras
    const eraGroups = g.selectAll('.era')
      .data(ERAS)
      .enter()
      .append('g')
      .attr('class', 'era')
      .attr('transform', d => `translate(${xScale(d.start)}, 0)`);

    // Outer pulsing ring for active era
    eraGroups.each(function(d) {
      const group = d3.select(this);
      const isActive = d.label === activeEra;

      if (isActive) {
        // Pulsing ripple 1
        group.append('circle')
          .attr('cx', 0)
          .attr('cy', 20)
          .attr('r', 16)
          .attr('fill', 'none')
          .attr('stroke', d.color)
          .attr('stroke-width', 1.5)
          .attr('opacity', 0.8)
          .style('transform-origin', '0px 20px')
          .append('animate')
          .attr('attributeName', 'r')
          .attr('values', '6;22')
          .attr('dur', '1.8s')
          .attr('repeatCount', 'indefinite');

        // Pulsing ripple 2
        group.append('circle')
          .attr('cx', 0)
          .attr('cy', 20)
          .attr('r', 6)
          .attr('fill', d.color)
          .attr('opacity', 0.25)
          .append('animate')
          .attr('attributeName', 'opacity')
          .attr('values', '0.4;0.05;0.4')
          .attr('dur', '1.8s')
          .attr('repeatCount', 'indefinite');
      }
    });

    // Core circle
    eraGroups.append('circle')
      .attr('class', 'era-circle')
      .attr('cx', 0)
      .attr('cy', 20)
      .attr('r', d => (d.label === activeEra ? 7 : 4.5))
      .attr('fill', d => (d.label === activeEra ? '#ffffff' : d.color))
      .attr('stroke', d => d.color)
      .attr('stroke-width', d => (d.label === activeEra ? 3 : 1.5))
      .attr('filter', d => (d.label === activeEra ? 'url(#timeline-glow)' : 'none'))
      .style('cursor', 'pointer');

    // Labels
    eraGroups.append('text')
      .attr('class', 'era-label')
      .attr('x', 0)
      .attr('y', 42)
      .attr('text-anchor', 'middle')
      .text(d => d.label)
      .attr('fill', d => (d.label === activeEra ? '#ffffff' : 'rgba(255,255,255,0.45)'))
      .style('font-size', d => (d.label === activeEra ? '10px' : '8.5px'))
      .style('font-weight', d => (d.label === activeEra ? 'bold' : 'normal'))
      .style('font-family', 'monospace')
      .style('letter-spacing', '0.05em');

    // Progress pointer triangle
    g.append('polygon')
      .attr('class', 'progress-indicator')
      .attr('points', '-6,-10 6,-10 0,0')
      .attr('fill', '#ffffff')
      .attr('filter', 'url(#timeline-glow)')
      .attr('transform', `translate(${xScale(progress)}, 14)`);

  }, [progress, activeEra]);

  return (
    <div className="w-full flex flex-col items-center mt-6 bg-black/40 border border-white/10 p-4 rounded-2xl backdrop-blur-md">
      <div className="flex items-center justify-between w-full mb-1">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
          </span>
          <span className="text-[10px] uppercase tracking-[0.25em] font-extrabold text-white/80 font-mono">
            D3.js Epochen-Timeline
          </span>
        </div>
        <span className="text-[10px] font-mono text-emerald-400 font-bold px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 animate-pulse">
          AKTIV: {activeEra}
        </span>
      </div>

      <div ref={containerRef} className="w-full relative h-[75px]">
        <svg ref={svgRef} className="w-full h-full" />
      </div>
    </div>
  );
}
