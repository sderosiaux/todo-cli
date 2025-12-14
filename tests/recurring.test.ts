import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { RecurringService } from '../src/utils/recurring';
import { JsonStore } from '../src/storage/json-store';
import type { Todo, RecurringPattern } from '../src/models/todo';
import { unlink } from 'fs/promises';
import { randomUUID } from 'crypto';

describe('RecurringService', () => {
  let store: JsonStore;
  let service: RecurringService;
  let testFile: string;

  beforeEach(async () => {
    // Use UUID for guaranteed uniqueness
    testFile = `/tmp/test-recurring-${randomUUID()}.json`;
    store = new JsonStore(testFile);
    service = new RecurringService(store);
  });

  afterEach(async () => {
    try {
      await unlink(testFile);
    } catch {
      // File may not exist
    }
  });

  describe('calculateNextDueDate', () => {
    it('should calculate next day for daily recurrence', () => {
      const today = new Date('2025-01-15');
      const pattern: RecurringPattern = { type: 'daily' };

      const nextDate = service.calculateNextDueDate(pattern, today);

      expect(nextDate.toISOString().split('T')[0]).toBe('2025-01-16');
    });

    it('should calculate next week for weekly recurrence', () => {
      const today = new Date('2025-01-15'); // Wednesday
      const pattern: RecurringPattern = { type: 'weekly' };

      const nextDate = service.calculateNextDueDate(pattern, today);

      expect(nextDate.toISOString().split('T')[0]).toBe('2025-01-22');
    });

    it('should calculate next specific day for weekly recurrence', () => {
      const today = new Date('2025-01-15'); // Wednesday
      const pattern: RecurringPattern = { type: 'weekly', dayOfWeek: 1 }; // Monday

      const nextDate = service.calculateNextDueDate(pattern, today);

      // Next Monday after Jan 15 (Wed) is Jan 20
      expect(nextDate.toISOString().split('T')[0]).toBe('2025-01-20');
    });

    it('should calculate next month for monthly recurrence', () => {
      const today = new Date('2025-01-15');
      const pattern: RecurringPattern = { type: 'monthly' };

      const nextDate = service.calculateNextDueDate(pattern, today);

      expect(nextDate.toISOString().split('T')[0]).toBe('2025-02-15');
    });

    it('should calculate specific day of month for monthly recurrence', () => {
      const today = new Date('2025-01-15');
      const pattern: RecurringPattern = { type: 'monthly', dayOfMonth: 1 };

      const nextDate = service.calculateNextDueDate(pattern, today);

      expect(nextDate.toISOString().split('T')[0]).toBe('2025-02-01');
    });

    it('should handle end of month edge case', () => {
      const today = new Date('2025-01-31');
      const pattern: RecurringPattern = { type: 'monthly' };

      const nextDate = service.calculateNextDueDate(pattern, today);

      // February doesn't have 31 days, should clamp to last day
      expect(nextDate.getMonth()).toBe(1); // February
      expect(nextDate.getDate()).toBeLessThanOrEqual(28);
    });

    it('should calculate custom interval', () => {
      const today = new Date('2025-01-15');
      const pattern: RecurringPattern = { type: 'custom', intervalDays: 3 };

      const nextDate = service.calculateNextDueDate(pattern, today);

      expect(nextDate.toISOString().split('T')[0]).toBe('2025-01-18');
    });
  });

  describe('generateNextInstance', () => {
    it('should create next instance with same properties', async () => {
      const originalTodo: Todo = {
        id: 1,
        title: 'Daily standup',
        completed: false,
        createdAt: new Date().toISOString(),
        project: 'work',
        tags: ['meeting'],
        priority: 'medium',
        recurring: { type: 'daily' },
        dueDate: '2025-01-15',
      };

      await store.add({
        title: originalTodo.title,
        project: originalTodo.project,
        tags: originalTodo.tags,
        priority: originalTodo.priority,
        recurring: originalTodo.recurring,
        dueDate: originalTodo.dueDate,
      });

      const nextInstance = await service.generateNextInstance(1);

      expect(nextInstance).not.toBeNull();
      expect(nextInstance!.title).toBe('Daily standup');
      expect(nextInstance!.project).toBe('work');
      expect(nextInstance!.tags).toEqual(['meeting']);
      expect(nextInstance!.priority).toBe('medium');
      expect(nextInstance!.recurring).toEqual({ type: 'daily' });
      expect(nextInstance!.parentId).toBe(1);
      expect(nextInstance!.completed).toBe(false);
    });

    it('should set correct due date for next instance', async () => {
      await store.add({
        title: 'Weekly review',
        tags: [],
        priority: 'medium',
        recurring: { type: 'weekly' },
        dueDate: '2025-01-15',
      });

      const nextInstance = await service.generateNextInstance(1);

      expect(nextInstance!.dueDate!.split('T')[0]).toBe('2025-01-22');
    });

    it('should return null for non-recurring todo', async () => {
      await store.add({
        title: 'One-time task',
        tags: [],
        priority: 'medium',
      });

      const nextInstance = await service.generateNextInstance(1);

      expect(nextInstance).toBeNull();
    });

    it('should return null for non-existent todo', async () => {
      const nextInstance = await service.generateNextInstance(999);

      expect(nextInstance).toBeNull();
    });
  });

  describe('processRecurringTodos', () => {
    it('should generate instances for all due recurring todos', async () => {
      // Add recurring todos with past due dates
      await store.add({
        title: 'Daily task',
        tags: [],
        priority: 'medium',
        recurring: { type: 'daily' },
        dueDate: '2025-01-10',
      });

      await store.add({
        title: 'Weekly task',
        tags: [],
        priority: 'medium',
        recurring: { type: 'weekly' },
        dueDate: '2025-01-08',
      });

      // Simulate completing both
      await store.complete(1);
      await store.complete(2);

      const generated = await service.processRecurringTodos();

      expect(generated.length).toBe(2);
    });
  });
});
