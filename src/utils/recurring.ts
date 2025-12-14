import type { Todo, RecurringPattern } from '../models/todo';
import { JsonStore } from '../storage/json-store';
import { formatDate } from './date';

export class RecurringService {
  constructor(private store: JsonStore) {}

  /**
   * Calculate the next due date based on a recurring pattern
   */
  calculateNextDueDate(pattern: RecurringPattern, fromDate: Date = new Date()): Date {
    const next = new Date(fromDate);

    switch (pattern.type) {
      case 'daily':
        next.setDate(next.getDate() + 1);
        break;

      case 'weekly':
        if (pattern.dayOfWeek !== undefined) {
          // Find the next occurrence of the specified day
          const currentDay = next.getDay();
          let daysUntil = pattern.dayOfWeek - currentDay;
          if (daysUntil <= 0) daysUntil += 7;
          next.setDate(next.getDate() + daysUntil);
        } else {
          next.setDate(next.getDate() + 7);
        }
        break;

      case 'monthly':
        if (pattern.dayOfMonth !== undefined) {
          // Move to next month, set to specified day
          next.setMonth(next.getMonth() + 1);
          // Handle months with fewer days
          const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
          next.setDate(Math.min(pattern.dayOfMonth, maxDay));
        } else {
          const currentDay = next.getDate();
          // First set to day 1 to avoid overflow issues when changing months
          next.setDate(1);
          next.setMonth(next.getMonth() + 1);
          // Handle end of month edge cases
          const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
          next.setDate(Math.min(currentDay, maxDay));
        }
        break;

      case 'custom':
        next.setDate(next.getDate() + pattern.intervalDays);
        break;
    }

    return next;
  }

  /**
   * Generate the next instance of a recurring todo
   */
  async generateNextInstance(todoId: number): Promise<Todo | null> {
    const todo = await this.store.get(todoId);

    if (!todo || !todo.recurring) {
      return null;
    }

    const baseDate = todo.dueDate ? new Date(todo.dueDate) : new Date();
    const nextDueDate = this.calculateNextDueDate(todo.recurring, baseDate);

    const newTodo = await this.store.add({
      title: todo.title,
      project: todo.project,
      tags: [...todo.tags],
      priority: todo.priority,
      dueDate: formatDate(nextDueDate),
      recurring: todo.recurring,
    });

    // Set parentId after creation via update
    await this.store.update(newTodo.id, { parentId: todo.id });
    const updated = await this.store.get(newTodo.id);

    return updated;
  }

  /**
   * Process all completed recurring todos and generate next instances
   */
  async processRecurringTodos(): Promise<Todo[]> {
    const todos = await this.store.list({ completed: true });
    const generated: Todo[] = [];

    for (const todo of todos) {
      if (todo.recurring) {
        // Check if a next instance already exists
        const allTodos = await this.store.list();
        const hasNext = allTodos.some(
          (t) => t.parentId === todo.id && !t.completed
        );

        if (!hasNext) {
          const next = await this.generateNextInstance(todo.id);
          if (next) {
            generated.push(next);
          }
        }
      }
    }

    return generated;
  }
}
