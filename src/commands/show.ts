import type { Todo } from '../models/todo';
import { JsonStore } from '../storage/json-store';

export interface ShowOptions {
  id: number;
}

export interface ShowResult {
  success: boolean;
  todo?: Todo;
  error?: string;
}

export class ShowCommand {
  constructor(private store: JsonStore) {}

  async execute(options: ShowOptions): Promise<ShowResult> {
    const todo = await this.store.get(options.id);

    if (!todo) {
      return {
        success: false,
        error: `Todo #${options.id} not found`,
      };
    }

    return {
      success: true,
      todo,
    };
  }
}
