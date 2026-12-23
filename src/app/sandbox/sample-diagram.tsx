"use client";

import {
  Background,
  Controls,
  type Edge,
  type Node,
  Position,
  ReactFlow,
} from "@xyflow/react";

import { sampleSteps } from "./sample-data";

const nodes: Node[] = sampleSteps.map((label, index) => ({
  id: label,
  position: { x: index * 200, y: 0 },
  data: { label },
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
  type:
    index === 0
      ? "input"
      : index === sampleSteps.length - 1
        ? "output"
        : "default",
}));

const edges: Edge[] = sampleSteps.slice(1).map((label, index) => ({
  id: `${sampleSteps[index]}-${label}`,
  source: sampleSteps[index],
  target: label,
}));

export function SampleDiagram() {
  return (
    <div className="h-72 overflow-hidden rounded-lg border">
      <ReactFlow
        defaultNodes={nodes}
        defaultEdges={edges}
        fitView
        preventScrolling={false}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
