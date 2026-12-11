import { ComplaintLinkedList } from '../ds/ComplaintLinkedList';
import { ESCALATION_META, PRIORITY_META, STATUS_META } from '../types/resolvex';

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function exportComplaintsToCsv(list: ComplaintLinkedList, filename = 'resolvex_complaints.csv') {
  const headers = [
    'Complaint ID',
    'Customer Name',
    'Contact',
    'Email',
    'Category',
    'Priority',
    'Escalation Level',
    'Status',
    'Assigned Officer',
    'Submission Date',
    'SLA Due Date',
    'Description',
  ];

  const lines: string[] = [headers.join(',')];
  let node = list.getHead();
  while (node !== null) {
    const c = node.data;
    lines.push(
      [
        csvCell(c.complaintId),
        csvCell(c.customerName),
        csvCell(c.customerContact),
        csvCell(c.customerEmail || ''),
        csvCell(c.category),
        csvCell(PRIORITY_META[c.priority].label),
        csvCell(ESCALATION_META[c.escalationLevel].label),
        csvCell(STATUS_META[c.status].label),
        csvCell(c.assignedOfficerName || 'Unassigned'),
        csvCell(c.submissionDate),
        csvCell(c.slaDueDate),
        csvCell(c.description),
      ].join(','),
    );
    node = node.next;
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
