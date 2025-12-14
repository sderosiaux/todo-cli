import type { Todo, Priority, RecurringPattern } from '../models/todo';
import { JsonStore } from '../storage/json-store';
import { parseDate, formatDate } from '../utils/date';

export interface AddOptions {
  title: string;
  project?: string;
  tags?: string[];
  priority?: Priority;
  dueDate?: string;
  recurring?: RecurringPattern;
}

export interface AddResult {
  success: boolean;
  todo?: Todo;
  error?: string;
}

export class AddCommand {
  constructor(private store: JsonStore) {}

  async execute(options: AddOptions): Promise<AddResult> {
    // Validate title
    if (!options.title || options.title.trim() === '') {
      return {
        success: false,
        error: 'title is required and cannot be empty',
      };
    }

    // Parse due date if provided
    let dueDate: string | undefined;
    if (options.dueDate) {
      try {
        const parsed = parseDate(options.dueDate);
        dueDate = formatDate(parsed);
      } catch (e) {
        return {
          success: false,
          error: `Invalid due date: ${options.dueDate}`,
        };
      }
    }

    const todo = await this.store.add({
      title: options.title.trim(),
      project: options.project?.trim(),
      tags: options.tags || [],
      priority: options.priority || 'medium',
      dueDate,
      recurring: options.recurring,
    });

    return {
      success: true,
      todo,
    };
  }
}
