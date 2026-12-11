import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CircleDot,
  MinusCircle,
} from 'lucide-react';
import {
  ComplaintStatus,
  ESCALATION_META,
  EscalationLevel,
  PRIORITY_META,
  Priority,
  STATUS_META,
} from '../types/resolvex';

export function PriorityText({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap" style={{ color: meta.color }}>
      {priority === 'CRITICAL' ? (
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      ) : priority === 'HIGH' ? (
        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <CircleDot className="w-3 h-3 shrink-0" />
      )}
      <span>{meta.label}</span>
    </span>
  );
}

export function StatusText({ status }: { status: ComplaintStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap" style={{ color: meta.color }}>
      {status === 'RESOLVED' ? (
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      ) : status === 'ESCALATED' ? (
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      ) : status === 'IN_PROGRESS' ? (
        <Clock className="w-3.5 h-3.5 shrink-0" />
      ) : status === 'CLOSED' ? (
        <MinusCircle className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <CircleDot className="w-3 h-3 shrink-0" />
      )}
      <span>{meta.label}</span>
    </span>
  );
}

export function EscalationText({ level }: { level: EscalationLevel }) {
  const meta = ESCALATION_META[level];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium whitespace-nowrap" style={{ color: meta.color }}>
      <span>{meta.shortLabel}</span>
    </span>
  );
}
