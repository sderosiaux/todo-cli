import { JsonStore } from '../storage/json-store';

export interface DeleteOptions {
  id: number;
  force?: boolean;
  confirmed?: boolean;
}

export interface DeleteResult {
  success: boolean;
  requiresConfirmation?: boolean;
  todoTitle?: string;
  error?: string;
}

export class DeleteCommand {
  constructor(private store: JsonStore) {}

  async execute(options: DeleteOptions): Promise<DeleteResult> {
    const todo = await this.store.get(options.id);

    if (!todo) {
      return {
        success: false,
        error: `Todo #${options.id} not found`,
      };
    }

    // Check if confirmation is needed
    if (options.force === false && options.confirmed !== true) {
      return {
        success: false,
        requiresConfirmation: true,
        todoTitle: todo.title,
      };
    }

    const deleted = await this.store.delete(options.id);

    if (!deleted) {
      return {
        success: false,
        error: `Failed to delete todo #${options.id}`,
      };
    }

    return {
      success: true,
    };
  }
}
