export type Priority = 'low' | 'medium' | 'high' | 'critical';

export type RecurringPattern =
  | { type: 'daily' }
  | { type: 'weekly'; dayOfWeek?: number } // 0=Sunday, 1=Monday, etc.
  | { type: 'monthly'; dayOfMonth?: number }
  | { type: 'custom'; intervalDays: number };

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
  createdAt: string; // ISO date string
  completedAt?: string;
  project?: string;
  tags: string[];
  dueDate?: string; // ISO date string
  priority: Priority;
  recurring?: RecurringPattern;
  parentId?: number; // For recurring task instances
}

export interface TodoStore {
  todos: Todo[];
  nextId: number;
  version: number;
}

export const DEFAULT_STORE: TodoStore = {
  todos: [],
  nextId: 1,
  version: 1,
};
