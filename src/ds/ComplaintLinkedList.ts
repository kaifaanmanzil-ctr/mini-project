import {
  Complaint,
  ComplaintStatus,
  ESCALATION_META,
  EscalationLevel,
  PRIORITY_META,
  Priority,
} from '../types/resolvex';

/**
 * Node element for the manually implemented Singly Linked List.
 */
export class ComplaintNode {
  public data: Complaint;
  public next: ComplaintNode | null;

  constructor(data: Complaint) {
    this.data = data;
    this.next = null;
  }
}

/**
 * Manually implemented Singly Linked List data structure for managing Complaint records.
 * Supports O(1) head/tail insertion, O(n) linear search/update/deletion,
 * filtered sub-lists, and O(n log n) node-pointer Merge Sort.
 */
export class ComplaintLinkedList {
  private head: ComplaintNode | null = null;
  private tail: ComplaintNode | null = null;
  private _size = 0;

  public getHead(): ComplaintNode | null {
    return this.head;
  }

  public size(): number {
    return this._size;
  }

  public isEmpty(): boolean {
    return this._size === 0;
  }

  /**
   * Inserts a complaint at the head (front) of the singly linked list in O(1) time.
   */
  public insertAtHead(complaint: Complaint): void {
    const newNode = new ComplaintNode(complaint);
    if (this.head === null) {
      this.head = newNode;
      this.tail = newNode;
    } else {
      newNode.next = this.head;
      this.head = newNode;
    }
    this._size++;
  }

  /**
   * Appends a complaint at the tail (end) of the singly linked list in O(1) time.
   */
  public insertAtEnd(complaint: Complaint): void {
    const newNode = new ComplaintNode(complaint);
    if (this.head === null) {
      this.head = newNode;
      this.tail = newNode;
    } else {
      this.tail!.next = newNode;
      this.tail = newNode;
    }
    this._size++;
  }

  /**
   * Linear traversal search by Complaint ID in O(n) time.
   */
  public findById(complaintId: string): Complaint | null {
    const target = complaintId.trim().toLowerCase();
    let current = this.head;
    while (current !== null) {
      if (current.data.complaintId.toLowerCase() === target) {
        return current.data;
      }
      current = current.next;
    }
    return null;
  }

  /**
   * Updates a matching node payload in-place by Complaint ID.
   */
  public update(updated: Complaint): boolean {
    const target = updated.complaintId.toLowerCase();
    let current = this.head;
    while (current !== null) {
      if (current.data.complaintId.toLowerCase() === target) {
        current.data = updated;
        return true;
      }
      current = current.next;
    }
    return false;
  }

  /**
   * Deletes a node by Complaint ID via pointer relinking in O(n) time.
   */
  public deleteById(complaintId: string): boolean {
    if (this.head === null) return false;
    const target = complaintId.toLowerCase();

    if (this.head.data.complaintId.toLowerCase() === target) {
      this.head = this.head.next;
      if (this.head === null) {
        this.tail = null;
      }
      this._size--;
      return true;
    }

    let prev = this.head;
    let current = this.head.next;
    while (current !== null) {
      if (current.data.complaintId.toLowerCase() === target) {
        prev.next = current.next;
        if (current === this.tail) {
          this.tail = prev;
        }
        this._size--;
        return true;
      }
      prev = current;
      current = current.next;
    }
    return false;
  }

  public clear(): void {
    this.head = null;
    this.tail = null;
    this._size = 0;
  }

  public clone(): ComplaintLinkedList {
    const copy = new ComplaintLinkedList();
    let current = this.head;
    while (current !== null) {
      copy.insertAtEnd({ ...current.data });
      current = current.next;
    }
    return copy;
  }

  public static fromRecords(records: Complaint[]): ComplaintLinkedList {
    const list = new ComplaintLinkedList();
    for (let i = 0; i < records.length; i++) {
      list.insertAtEnd(records[i]);
    }
    return list;
  }

  public filter(
    query: string,
    statusFilter: ComplaintStatus | 'ALL',
    priorityFilter: Priority | 'ALL',
    levelFilter: EscalationLevel | 'ALL' = 'ALL',
  ): ComplaintLinkedList {
    const result = new ComplaintLinkedList();
    const q = query.trim().toLowerCase();
    let current = this.head;

    while (current !== null) {
      const c = current.data;
      const matchesQuery =
        q.length === 0 ||
        c.complaintId.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.customerContact.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.assignedOfficerName.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      const matchesPriority = priorityFilter === 'ALL' || c.priority === priorityFilter;
      const matchesLevel = levelFilter === 'ALL' || c.escalationLevel === levelFilter;

      if (matchesQuery && matchesStatus && matchesPriority && matchesLevel) {
        result.insertAtEnd(c);
      }
      current = current.next;
    }
    return result;
  }

  public getCriticalActive(limit: number): ComplaintLinkedList {
    const filtered = new ComplaintLinkedList();
    let current = this.head;
    while (current !== null) {
      const c = current.data;
      if (
        c.status !== 'RESOLVED' &&
        c.status !== 'CLOSED' &&
        (c.priority === 'CRITICAL' || c.status === 'ESCALATED')
      ) {
        filtered.insertAtEnd(c);
      }
      current = current.next;
    }
    filtered.sortByPriorityAndEscalationDescending();

    const capped = new ComplaintLinkedList();
    let node = filtered.getHead();
    let count = 0;
    while (node !== null && count < limit) {
      capped.insertAtEnd(node.data);
      node = node.next;
      count++;
    }
    return capped;
  }

  public take(limit: number): ComplaintLinkedList {
    const result = new ComplaintLinkedList();
    let current = this.head;
    let count = 0;
    while (current !== null && count < limit) {
      result.insertAtEnd(current.data);
      current = current.next;
      count++;
    }
    return result;
  }

  /**
   * O(n log n) Node-Pointer Merge Sort by Submission Date descending.
   */
  public sortByDateDescending(): void {
    this.sort((a, b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime());
  }

  /**
   * O(n log n) Node-Pointer Merge Sort by Priority weight then Escalation rank descending.
   */
  public sortByPriorityAndEscalationDescending(): void {
    this.sort((a, b) => {
      const pDiff = PRIORITY_META[b.priority].weight - PRIORITY_META[a.priority].weight;
      if (pDiff !== 0) return pDiff;
      const eDiff = ESCALATION_META[b.escalationLevel].rank - ESCALATION_META[a.escalationLevel].rank;
      if (eDiff !== 0) return eDiff;
      return new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime();
    });
  }

  /**
   * O(n log n) Node-Pointer Merge Sort by Escalation tier descending.
   */
  public sortByEscalationDescending(): void {
    this.sort((a, b) => {
      const eDiff = ESCALATION_META[b.escalationLevel].rank - ESCALATION_META[a.escalationLevel].rank;
      if (eDiff !== 0) return eDiff;
      return PRIORITY_META[b.priority].weight - PRIORITY_META[a.priority].weight;
    });
  }

  public sort(comparator: (a: Complaint, b: Complaint) => number): void {
    if (this.head === null || this.head.next === null) return;
    this.head = this.mergeSort(this.head, comparator);
    let current: ComplaintNode | null = this.head;
    while (current !== null && current.next !== null) {
      current = current.next;
    }
    this.tail = current;
  }

  private mergeSort(node: ComplaintNode | null, comparator: (a: Complaint, b: Complaint) => number): ComplaintNode | null {
    if (node === null || node.next === null) {
      return node;
    }
    const middle = this.getMiddle(node);
    const nextOfMiddle = middle.next;
    middle.next = null;

    const left = this.mergeSort(node, comparator);
    const right = this.mergeSort(nextOfMiddle, comparator);
    return this.sortedMerge(left, right, comparator);
  }

  private sortedMerge(
    a: ComplaintNode | null,
    b: ComplaintNode | null,
    comparator: (a: Complaint, b: Complaint) => number,
  ): ComplaintNode | null {
    if (a === null) return b;
    if (b === null) return a;

    let result: ComplaintNode;
    if (comparator(a.data, b.data) <= 0) {
      result = a;
      result.next = this.sortedMerge(a.next, b, comparator);
    } else {
      result = b;
      result.next = this.sortedMerge(a, b.next, comparator);
    }
    return result;
  }

  private getMiddle(node: ComplaintNode): ComplaintNode {
    let slow = node;
    let fast: ComplaintNode | null = node.next;
    while (fast !== null && fast.next !== null) {
      slow = slow.next!;
      fast = fast.next.next;
    }
    return slow;
  }

  /**
   * Traverses the linked list nodes into a fixed-length snapshot for React table rendering.
   */
  public toArray(): Complaint[] {
    const snapshot: Complaint[] = new Array(this._size);
    let current = this.head;
    let i = 0;
    while (current !== null) {
      snapshot[i++] = current.data;
      current = current.next;
    }
    return snapshot;
  }

  public toTraversalDiagram(): string {
    if (this.head === null) return 'HEAD -> NULL';
    const segments: string[] = ['HEAD'];
    let current: ComplaintNode | null = this.head;
    while (current !== null) {
      const c = current.data;
      segments.push(`[${c.complaintId} | ${c.priority} | ${c.escalationLevel}]`);
      current = current.next;
    }
    segments.push('NULL');
    return segments.join(' -> ');
  }
}
