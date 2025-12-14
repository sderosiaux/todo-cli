import { existsSync } from 'fs';
import type { Todo, TodoStore, Priority, RecurringPattern } from '../models/todo';
import { DEFAULT_STORE } from '../models/todo';
import { isToday, startOfDay } from '../utils/date';

export interface TodoInput {
  title: string;
  project?: string;
  tags: string[];
  priority: Priority;
  dueDate?: string;
  recurring?: RecurringPattern;
}

export interface ListFilters {
  project?: string;
  tag?: string;
  priority?: Priority;
  dueDate?: 'today' | 'tomorrow' | 'overdue' | 'week' | string;
  completed?: boolean;
}

export class JsonStore {
  private filePath: string;
  private data: TodoStore | null = null;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async load(): Promise<TodoStore> {
    if (this.data) {
      return this.data;
    }

    if (!existsSync(this.filePath)) {
      // Deep copy to avoid shared state between instances
      this.data = { todos: [], nextId: 1, version: 1 };
      return this.data;
    }

    try {
      const content = await Bun.file(this.filePath).text();
      this.data = JSON.parse(content) as TodoStore;
      return this.data;
    } catch {
      // Deep copy to avoid shared state between instances
      this.data = { todos: [], nextId: 1, version: 1 };
      return this.data;
    }
  }

  private async save(): Promise<void> {
    if (!this.data) return;
    await Bun.write(this.filePath, JSON.stringify(this.data, null, 2));
  }

  async add(input: TodoInput): Promise<Todo> {
    const store = await this.load();

    const todo: Todo = {
      id: store.nextId++,
      title: input.title,
      completed: false,
      createdAt: new Date().toISOString(),
      project: input.project,
      tags: input.tags,
      priority: input.priority,
      dueDate: input.dueDate,
      recurring: input.recurring,
    };

    store.todos.push(todo);
    await this.save();

    return todo;
  }

  async list(filters?: ListFilters): Promise<Todo[]> {
    const store = await this.load();
    let todos = [...store.todos];

    if (filters) {
      if (filters.project) {
        todos = todos.filter((t) => t.project === filters.project);
      }

      if (filters.tag) {
        todos = todos.filter((t) => t.tags.includes(filters.tag!));
      }

      if (filters.priority) {
        todos = todos.filter((t) => t.priority === filters.priority);
      }

      if (filters.completed !== undefined) {
        todos = todos.filter((t) => t.completed === filters.completed);
      }

      if (filters.dueDate) {
        todos = todos.filter((t) => {
          if (!t.dueDate) return false;

          const due = new Date(t.dueDate);
          const today = startOfDay(new Date());

          if (filters.dueDate === 'today') {
            return isToday(due);
          }

          if (filters.dueDate === 'tomorrow') {
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            return startOfDay(due).getTime() === tomorrow.getTime();
          }

          if (filters.dueDate === 'overdue') {
            return startOfDay(due).getTime() < today.getTime();
          }

          if (filters.dueDate === 'week') {
            const weekFromNow = new Date(today);
            weekFromNow.setDate(weekFromNow.getDate() + 7);
            return startOfDay(due).getTime() <= weekFromNow.getTime();
          }

          // Specific date
          return t.dueDate.startsWith(filters.dueDate!);
        });
      }
    }

    return todos;
  }

  async get(id: number): Promise<Todo | null> {
    const store = await this.load();
    return store.todos.find((t) => t.id === id) ?? null;
  }

  async update(id: number, updates: Partial<Omit<Todo, 'id' | 'createdAt'>>): Promise<Todo | null> {
    const store = await this.load();
    const index = store.todos.findIndex((t) => t.id === id);

    if (index === -1) return null;

    store.todos[index] = { ...store.todos[index], ...updates };
    await this.save();

    return store.todos[index];
  }

  async complete(id: number): Promise<Todo | null> {
    return this.update(id, {
      completed: true,
      completedAt: new Date().toISOString(),
    });
  }

  async delete(id: number): Promise<boolean> {
    const store = await this.load();
    const index = store.todos.findIndex((t) => t.id === id);

    if (index === -1) return false;

    store.todos.splice(index, 1);
    await this.save();

    return true;
  }

  async getStats(): Promise<{
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    byProject: Record<string, number>;
    byPriority: Record<Priority, number>;
  }> {
    const todos = await this.list();
    const today = startOfDay(new Date());

    const stats = {
      total: todos.length,
      completed: 0,
      pending: 0,
      overdue: 0,
      byProject: {} as Record<string, number>,
      byPriority: { low: 0, medium: 0, high: 0, critical: 0 } as Record<Priority, number>,
    };

    for (const todo of todos) {
      if (todo.completed) {
        stats.completed++;
      } else {
        stats.pending++;
        if (todo.dueDate && startOfDay(new Date(todo.dueDate)).getTime() < today.getTime()) {
          stats.overdue++;
        }
      }

      if (todo.project) {
        stats.byProject[todo.project] = (stats.byProject[todo.project] || 0) + 1;
      }

      stats.byPriority[todo.priority]++;
    }

    return stats;
  }
}
