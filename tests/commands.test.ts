import { describe, it, expect, beforeEach, afterEach, spyOn } from 'bun:test';
import { AddCommand } from '../src/commands/add';
import { ListCommand } from '../src/commands/list';
import { CompleteCommand } from '../src/commands/complete';
import { DeleteCommand } from '../src/commands/delete';
import { EditCommand } from '../src/commands/edit';
import { ShowCommand } from '../src/commands/show';
import { JsonStore } from '../src/storage/json-store';
import { unlink } from 'fs/promises';
import { randomUUID } from 'crypto';

describe('Commands', () => {
  let store: JsonStore;
  let testFile: string;

  beforeEach(async () => {
    // Use UUID for guaranteed uniqueness
    testFile = `/tmp/test-commands-${randomUUID()}.json`;
    store = new JsonStore(testFile);
  });

  afterEach(async () => {
    try {
      await unlink(testFile);
    } catch {
      // File may not exist
    }
  });

  describe('AddCommand', () => {
    it('should add a simple todo', async () => {
      const cmd = new AddCommand(store);
      const result = await cmd.execute({ title: 'Buy milk' });

      expect(result.success).toBe(true);
      expect(result.todo?.title).toBe('Buy milk');
      expect(result.todo?.priority).toBe('medium'); // default
    });

    it('should add todo with all options', async () => {
      const cmd = new AddCommand(store);
      const result = await cmd.execute({
        title: 'Important task',
        project: 'work',
        tags: ['urgent', 'review'],
        priority: 'critical',
        dueDate: '2024-12-31',
      });

      expect(result.success).toBe(true);
      expect(result.todo?.project).toBe('work');
      expect(result.todo?.tags).toEqual(['urgent', 'review']);
      expect(result.todo?.priority).toBe('critical');
    });

    it('should parse relative due dates', async () => {
      const cmd = new AddCommand(store);
      const result = await cmd.execute({
        title: 'Task due tomorrow',
        dueDate: 'tomorrow',
      });

      expect(result.success).toBe(true);
      expect(result.todo?.dueDate).toBeDefined();

      const dueDate = new Date(result.todo!.dueDate!);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(dueDate.toDateString()).toBe(tomorrow.toDateString());
    });

    it('should reject empty title', async () => {
      const cmd = new AddCommand(store);
      const result = await cmd.execute({ title: '' });

      expect(result.success).toBe(false);
      expect(result.error).toContain('title');
    });

    it('should add recurring todo', async () => {
      const cmd = new AddCommand(store);
      const result = await cmd.execute({
        title: 'Daily standup',
        recurring: { type: 'daily' },
      });

      expect(result.success).toBe(true);
      expect(result.todo?.recurring).toEqual({ type: 'daily' });
    });
  });

  describe('ListCommand', () => {
    beforeEach(async () => {
      const addCmd = new AddCommand(store);
      await addCmd.execute({ title: 'Task 1', project: 'work', priority: 'high' });
      await addCmd.execute({ title: 'Task 2', project: 'personal', tags: ['urgent'] });
      await addCmd.execute({ title: 'Task 3', project: 'work', priority: 'low' });
    });

    it('should list all todos', async () => {
      const cmd = new ListCommand(store);
      const result = await cmd.execute({});

      expect(result.success).toBe(true);
      expect(result.todos?.length).toBe(3);
    });

    it('should filter by project', async () => {
      const cmd = new ListCommand(store);
      const result = await cmd.execute({ project: 'work' });

      expect(result.success).toBe(true);
      expect(result.todos?.length).toBe(2);
    });

    it('should filter by tag', async () => {
      const cmd = new ListCommand(store);
      const result = await cmd.execute({ tag: 'urgent' });

      expect(result.success).toBe(true);
      expect(result.todos?.length).toBe(1);
    });

    it('should sort by priority', async () => {
      const cmd = new ListCommand(store);
      const result = await cmd.execute({ sortBy: 'priority' });

      expect(result.success).toBe(true);
      expect(result.todos?.[0].priority).toBe('high');
    });

    it('should sort by due date', async () => {
      const addCmd = new AddCommand(store);
      await addCmd.execute({ title: 'Due later', dueDate: '2025-12-31' });
      await addCmd.execute({ title: 'Due soon', dueDate: '2025-01-01' });

      const cmd = new ListCommand(store);
      const result = await cmd.execute({ sortBy: 'dueDate' });

      const withDue = result.todos?.filter((t) => t.dueDate);
      expect(withDue?.[0].title).toBe('Due soon');
    });
  });

  describe('CompleteCommand', () => {
    beforeEach(async () => {
      const addCmd = new AddCommand(store);
      await addCmd.execute({ title: 'Task to complete' });
    });

    it('should complete a todo', async () => {
      const cmd = new CompleteCommand(store);
      const result = await cmd.execute({ id: 1 });

      expect(result.success).toBe(true);
      expect(result.todo?.completed).toBe(true);
    });

    it('should fail for non-existent id', async () => {
      const cmd = new CompleteCommand(store);
      const result = await cmd.execute({ id: 999 });

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should generate next instance for recurring todo', async () => {
      const addCmd = new AddCommand(store);
      await addCmd.execute({
        title: 'Recurring task',
        recurring: { type: 'daily' },
      });

      const cmd = new CompleteCommand(store);
      const result = await cmd.execute({ id: 2 });

      expect(result.success).toBe(true);
      expect(result.nextInstance).toBeDefined();
      expect(result.nextInstance?.title).toBe('Recurring task');
    });
  });

  describe('DeleteCommand', () => {
    beforeEach(async () => {
      const addCmd = new AddCommand(store);
      await addCmd.execute({ title: 'Task to delete' });
    });

    it('should delete a todo', async () => {
      const cmd = new DeleteCommand(store);
      const result = await cmd.execute({ id: 1 });

      expect(result.success).toBe(true);
    });

    it('should fail for non-existent id', async () => {
      const cmd = new DeleteCommand(store);
      const result = await cmd.execute({ id: 999 });

      expect(result.success).toBe(false);
    });

    it('should confirm before deleting with --force=false', async () => {
      const cmd = new DeleteCommand(store);
      const result = await cmd.execute({ id: 1, force: false, confirmed: false });

      expect(result.success).toBe(false);
      expect(result.requiresConfirmation).toBe(true);
    });
  });

  describe('EditCommand', () => {
    beforeEach(async () => {
      const addCmd = new AddCommand(store);
      await addCmd.execute({ title: 'Original title', priority: 'low' });
    });

    it('should edit title', async () => {
      const cmd = new EditCommand(store);
      const result = await cmd.execute({ id: 1, title: 'New title' });

      expect(result.success).toBe(true);
      expect(result.todo?.title).toBe('New title');
    });

    it('should edit priority', async () => {
      const cmd = new EditCommand(store);
      const result = await cmd.execute({ id: 1, priority: 'critical' });

      expect(result.success).toBe(true);
      expect(result.todo?.priority).toBe('critical');
    });

    it('should edit multiple fields', async () => {
      const cmd = new EditCommand(store);
      const result = await cmd.execute({
        id: 1,
        title: 'Updated',
        project: 'work',
        tags: ['new-tag'],
      });

      expect(result.success).toBe(true);
      expect(result.todo?.title).toBe('Updated');
      expect(result.todo?.project).toBe('work');
      expect(result.todo?.tags).toEqual(['new-tag']);
    });

    it('should fail for non-existent id', async () => {
      const cmd = new EditCommand(store);
      const result = await cmd.execute({ id: 999, title: 'New' });

      expect(result.success).toBe(false);
    });
  });

  describe('ShowCommand', () => {
    beforeEach(async () => {
      const addCmd = new AddCommand(store);
      await addCmd.execute({
        title: 'Detailed task',
        project: 'work',
        tags: ['important'],
        priority: 'high',
        dueDate: '2025-01-15',
      });
    });

    it('should show todo details', async () => {
      const cmd = new ShowCommand(store);
      const result = await cmd.execute({ id: 1 });

      expect(result.success).toBe(true);
      expect(result.todo?.title).toBe('Detailed task');
      expect(result.todo?.project).toBe('work');
    });

    it('should fail for non-existent id', async () => {
      const cmd = new ShowCommand(store);
      const result = await cmd.execute({ id: 999 });

      expect(result.success).toBe(false);
    });
  });
});
