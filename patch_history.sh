#!/bin/bash
sed -i 's/svg.selectAll('"'"'.era-circle'"'"')/svg.selectAll('"'"'.era-circle'"'"')\n      .classed('"'"'animate-ping opacity-50'"'"', (d: any) => activeEra === d.label)/g' src/components/HistoryTimeline.tsx
