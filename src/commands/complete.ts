import type { Todo } from '../models/todo';
import { JsonStore } from '../storage/json-store';
import { RecurringService } from '../utils/recurring';

export interface CompleteOptions {
  id: number;
}

export interface CompleteResult {
  success: boolean;
  todo?: Todo;
  nextInstance?: Todo;
  error?: string;
}

export class CompleteCommand {
  private recurringService: RecurringService;

  constructor(private store: JsonStore) {
    this.recurringService = new RecurringService(store);
  }

  async execute(options: CompleteOptions): Promise<CompleteResult> {
    const todo = await this.store.get(options.id);

    if (!todo) {
      return {
        success: false,
        error: `Todo #${options.id} not found`,
      };
    }

    if (todo.completed) {
      return {
        success: false,
        error: `Todo #${options.id} is already completed`,
      };
    }

    const completed = await this.store.complete(options.id);

    if (!completed) {
      return {
        success: false,
        error: `Failed to complete todo #${options.id}`,
      };
    }

    // Generate next instance for recurring todos
    let nextInstance: Todo | undefined;
    if (todo.recurring) {
      const next = await this.recurringService.generateNextInstance(options.id);
      if (next) {
        nextInstance = next;
      }
    }

    return {
      success: true,
      todo: completed,
      nextInstance,
    };
  }
}
