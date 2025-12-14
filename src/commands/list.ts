import type { Todo, Priority } from '../models/todo';
import { JsonStore, ListFilters } from '../storage/json-store';

export interface ListOptions {
  project?: string;
  tag?: string;
  priority?: Priority;
  dueDate?: string;
  completed?: boolean;
  all?: boolean;
  sortBy?: 'priority' | 'dueDate' | 'created';
}

export interface ListResult {
  success: boolean;
  todos?: Todo[];
  error?: string;
}

const priorityOrder: Record<Priority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export class ListCommand {
  constructor(private store: JsonStore) {}

  async execute(options: ListOptions): Promise<ListResult> {
    const filters: ListFilters = {};

    if (options.project) {
      filters.project = options.project;
    }

    if (options.tag) {
      filters.tag = options.tag;
    }

    if (options.priority) {
      filters.priority = options.priority;
    }

    if (options.dueDate) {
      filters.dueDate = options.dueDate as ListFilters['dueDate'];
    }

    // By default, show only pending tasks unless --all or --completed specified
    if (options.all) {
      // Show all - don't filter by completed
    } else if (options.completed !== undefined) {
      filters.completed = options.completed;
    } else {
      filters.completed = false;
    }

    let todos = await this.store.list(filters);

    // Sort
    if (options.sortBy === 'priority') {
      todos.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    } else if (options.sortBy === 'dueDate') {
      todos.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
    } else if (options.sortBy === 'created') {
      todos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      // Default: sort by priority, then due date
      todos.sort((a, b) => {
        const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (pDiff !== 0) return pDiff;

        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
    }

    return {
      success: true,
      todos,
    };
  }
}
