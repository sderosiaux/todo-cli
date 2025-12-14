import type { Todo, Priority, RecurringPattern } from '../models/todo';
import { JsonStore } from '../storage/json-store';
import { parseDate, formatDate } from '../utils/date';

export interface EditOptions {
  id: number;
  title?: string;
  project?: string;
  tags?: string[];
  priority?: Priority;
  dueDate?: string;
  recurring?: RecurringPattern;
  clearProject?: boolean;
  clearDueDate?: boolean;
  clearRecurring?: boolean;
}

export interface EditResult {
  success: boolean;
  todo?: Todo;
  error?: string;
}

export class EditCommand {
  constructor(private store: JsonStore) {}

  async execute(options: EditOptions): Promise<EditResult> {
    const todo = await this.store.get(options.id);

    if (!todo) {
      return {
        success: false,
        error: `Todo #${options.id} not found`,
      };
    }

    const updates: Partial<Todo> = {};

    if (options.title !== undefined) {
      if (options.title.trim() === '') {
        return {
          success: false,
          error: 'title cannot be empty',
        };
      }
      updates.title = options.title.trim();
    }

    if (options.project !== undefined) {
      updates.project = options.project.trim();
    }

    if (options.clearProject) {
      updates.project = undefined;
    }

    if (options.tags !== undefined) {
      updates.tags = options.tags;
    }

    if (options.priority !== undefined) {
      updates.priority = options.priority;
    }

    if (options.dueDate !== undefined) {
      try {
        const parsed = parseDate(options.dueDate);
        updates.dueDate = formatDate(parsed);
      } catch (e) {
        return {
          success: false,
          error: `Invalid due date: ${options.dueDate}`,
        };
      }
    }

    if (options.clearDueDate) {
      updates.dueDate = undefined;
    }

    if (options.recurring !== undefined) {
      updates.recurring = options.recurring;
    }

    if (options.clearRecurring) {
      updates.recurring = undefined;
    }

    const updated = await this.store.update(options.id, updates);

    if (!updated) {
      return {
        success: false,
        error: `Failed to update todo #${options.id}`,
      };
    }

    return {
      success: true,
      todo: updated,
    };
  }
}
