import React, { useState } from 'react';
import { ArrowRight, GitBranch, X } from 'lucide-react';
import { ComplaintLinkedList, ComplaintNode } from '../ds/ComplaintLinkedList';
import { Complaint, PRIORITY_META } from '../types/resolvex';

export function LinkedListModal({
  linkedList,
  onClose,
}: {
  linkedList: ComplaintLinkedList;
  onClose: () => void;
}) {
  const [sortMode, setSortMode] = useState<'current' | 'priority' | 'escalation' | 'date'>('current');

  const displayList = linkedList.clone();
  if (sortMode === 'priority') displayList.sortByPriorityAndEscalationDescending();
  else if (sortMode === 'escalation') displayList.sortByEscalationDescending();
  else if (sortMode === 'date') displayList.sortByDateDescending();

  const nodes: { index: number; data: Complaint; hasNext: boolean }[] = [];
  let curr: ComplaintNode | null = displayList.getHead();
  let idx = 0;
  while (curr !== null) {
    nodes.push({ index: idx++, data: curr.data, hasNext: curr.next !== null });
    curr = curr.next;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-[#26354D] rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#26354D] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <GitBranch className="w-5 h-5 text-[#3B82F6] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#F8FAFC] truncate">
                Singly Linked List Inspector ({displayList.size()} Nodes)
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Manual ComplaintLinkedList · O(1) head/tail insertion · O(n log n) node-pointer Merge Sort
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#17243A] cursor-pointer"
            aria-label="Close inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-[#26354D] flex flex-wrap items-center justify-between gap-3 bg-[#0B1120]">
          <span className="text-xs text-[#94A3B8]">Test O(n log n) Node Merge Sort on live memory chain:</span>
          <div className="flex items-center gap-1 p-1 bg-[#111827] border border-[#26354D] rounded-lg">
            {(
              [
                ['current', 'Current Order'],
                ['date', 'Newest Date'],
                ['priority', 'Priority Merge Sort'],
                ['escalation', 'Escalation Tier'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setSortMode(key)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortMode === key
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div className="flex flex-wrap items-center gap-3 bg-[#0B1120] border border-[#26354D] rounded-xl p-4">
            <span className="px-2.5 py-1 rounded bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-xs font-mono text-[#3B82F6]">
              HEAD
            </span>
            {nodes.map((node) => (
              <React.Fragment key={node.data.complaintId}>
                <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
                <div className="bg-[#17243A] border border-[#26354D] rounded-lg px-3.5 py-2.5 min-w-[165px]">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-[#3B82F6]">#{node.index}</span>
                    <span style={{ color: PRIORITY_META[node.data.priority].color }}>
                      {node.data.priority}
                    </span>
                  </div>
                  <div className="text-xs font-mono font-semibold text-[#F8FAFC] mt-1">
                    {node.data.complaintId}
                  </div>
                  <div className="text-xs text-[#94A3B8] truncate max-w-[155px]">
                    {node.data.customerName}
                  </div>
                </div>
              </React.Fragment>
            ))}
            <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
            <span className="px-2.5 py-1 rounded bg-[#17243A] border border-[#26354D] text-xs font-mono text-[#94A3B8]">
              NULL
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#94A3B8]">Pointer Traversal Representation</div>
            <pre className="bg-[#0B1120] border border-[#26354D] rounded-lg p-3.5 text-xs font-mono text-[#94A3B8] overflow-x-auto whitespace-pre-wrap break-all">
              {displayList.toTraversalDiagram()}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
