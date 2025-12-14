import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { JsonStore } from '../src/storage/json-store';
import type { Todo, TodoStore } from '../src/models/todo';
import { unlink } from 'fs/promises';
import { randomUUID } from 'crypto';

describe('JsonStore', () => {
  let store: JsonStore;
  let testFile: string;

  beforeEach(async () => {
    // Use UUID for guaranteed uniqueness
    testFile = `/tmp/test-storage-${randomUUID()}.json`;
    store = new JsonStore(testFile);
  });

  afterEach(async () => {
    try {
      await unlink(testFile);
    } catch {
      // File may not exist
    }
  });

  describe('initialization', () => {
    it('should create empty store if file does not exist', async () => {
      const data = await store.load();
      expect(data.todos).toEqual([]);
      expect(data.nextId).toBe(1);
    });

    it('should load existing data from file', async () => {
      const testData: TodoStore = {
        todos: [
          {
            id: 1,
            title: 'Test todo',
            completed: false,
            createdAt: new Date().toISOString(),
            tags: [],
            priority: 'medium',
          },
        ],
        nextId: 2,
        version: 1,
      };
      await Bun.write(testFile, JSON.stringify(testData));
      // Create new store instance to load from file
      store = new JsonStore(testFile);

      const data = await store.load();
      expect(data.todos.length).toBe(1);
      expect(data.todos[0].title).toBe('Test todo');
      expect(data.nextId).toBe(2);
    });
  });

  describe('CRUD operations', () => {
    it('should add a new todo', async () => {
      const todo = await store.add({
        title: 'Buy groceries',
        tags: ['shopping'],
        priority: 'high',
      });

      expect(todo.id).toBe(1);
      expect(todo.title).toBe('Buy groceries');
      expect(todo.completed).toBe(false);
      expect(todo.tags).toEqual(['shopping']);
      expect(todo.priority).toBe('high');
    });

    it('should list all todos', async () => {
      await store.add({ title: 'Todo 1', tags: [], priority: 'low' });
      await store.add({ title: 'Todo 2', tags: [], priority: 'medium' });

      const todos = await store.list();
      expect(todos.length).toBe(2);
    });

    it('should get a todo by id', async () => {
      await store.add({ title: 'Test', tags: [], priority: 'low' });
      const todo = await store.get(1);

      expect(todo).not.toBeNull();
      expect(todo!.title).toBe('Test');
    });

    it('should return null for non-existent id', async () => {
      const todo = await store.get(999);
      expect(todo).toBeNull();
    });

    it('should update a todo', async () => {
      await store.add({ title: 'Original', tags: [], priority: 'low' });
      const updated = await store.update(1, { title: 'Updated' });

      expect(updated).not.toBeNull();
      expect(updated!.title).toBe('Updated');
    });

    it('should complete a todo', async () => {
      await store.add({ title: 'Test', tags: [], priority: 'low' });
      const completed = await store.complete(1);

      expect(completed).not.toBeNull();
      expect(completed!.completed).toBe(true);
      expect(completed!.completedAt).toBeDefined();
    });

    it('should delete a todo', async () => {
      await store.add({ title: 'Test', tags: [], priority: 'low' });
      const deleted = await store.delete(1);

      expect(deleted).toBe(true);
      const todo = await store.get(1);
      expect(todo).toBeNull();
    });

    it('should return false when deleting non-existent todo', async () => {
      const deleted = await store.delete(999);
      expect(deleted).toBe(false);
    });
  });

  describe('filtering', () => {
    beforeEach(async () => {
      // Format as YYYY-MM-DD for today
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      await store.add({
        title: 'Work task 1',
        project: 'work',
        tags: ['urgent'],
        priority: 'high',
        dueDate: todayStr,
      });
      await store.add({
        title: 'Personal task',
        project: 'personal',
        tags: ['shopping'],
        priority: 'low',
      });
      await store.add({
        title: 'Work task 2',
        project: 'work',
        tags: ['meeting'],
        priority: 'medium',
      });
    });

    it('should filter by project', async () => {
      const todos = await store.list({ project: 'work' });
      expect(todos.length).toBe(2);
      expect(todos.every((t) => t.project === 'work')).toBe(true);
    });

    it('should filter by tag', async () => {
      const todos = await store.list({ tag: 'urgent' });
      expect(todos.length).toBe(1);
      expect(todos[0].tags).toContain('urgent');
    });

    it('should filter by priority', async () => {
      const todos = await store.list({ priority: 'high' });
      expect(todos.length).toBe(1);
      expect(todos[0].priority).toBe('high');
    });

    it('should filter by due date (today)', async () => {
      const todos = await store.list({ dueDate: 'today' });
      expect(todos.length).toBe(1);
    });

    it('should filter by completion status', async () => {
      await store.complete(1);

      const incomplete = await store.list({ completed: false });
      expect(incomplete.length).toBe(2);

      const completed = await store.list({ completed: true });
      expect(completed.length).toBe(1);
    });

    it('should combine multiple filters', async () => {
      const todos = await store.list({ project: 'work', priority: 'high' });
      expect(todos.length).toBe(1);
      expect(todos[0].title).toBe('Work task 1');
    });
  });
});
