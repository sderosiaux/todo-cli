#!/usr/bin/env bun

import { homedir } from 'os';
import { join } from 'path';
import type { Priority, RecurringPattern } from './models/todo';
import { JsonStore } from './storage/json-store';
import { AddCommand } from './commands/add';
import { ListCommand } from './commands/list';
import { CompleteCommand } from './commands/complete';
import { DeleteCommand } from './commands/delete';
import { EditCommand } from './commands/edit';
import { ShowCommand } from './commands/show';
import { RecurringService } from './utils/recurring';
import { parseDayOfWeek } from './utils/date';
import {
  formatTodoLine,
  formatTodoDetails,
  formatStats,
  success,
  error,
  warn,
  info,
} from './utils/display';

const STORE_PATH = join(homedir(), '.todos.json');
const store = new JsonStore(STORE_PATH);

// Parse arguments
const args = process.argv.slice(2);
const command = args[0];

function parseArgs(args: string[]): Record<string, string | boolean | string[]> {
  const result: Record<string, string | boolean | string[]> = {};
  let positional: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg.startsWith('--')) {
      const [key, ...valueParts] = arg.slice(2).split('=');
      const value = valueParts.join('=');

      if (value) {
        result[key] = value;
      } else if (args[i + 1] && !args[i + 1].startsWith('-')) {
        result[key] = args[++i];
      } else {
        result[key] = true;
      }
    } else if (arg.startsWith('-') && arg.length === 2) {
      const key = arg.slice(1);
      if (args[i + 1] && !args[i + 1].startsWith('-')) {
        result[key] = args[++i];
      } else {
        result[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }

  result._positional = positional;
  return result;
}

function parseRecurring(args: Record<string, string | boolean | string[]>): RecurringPattern | undefined {
  const recurring = args.recurring as string | undefined;
  if (!recurring) return undefined;

  switch (recurring.toLowerCase()) {
    case 'daily':
      return { type: 'daily' };

    case 'weekly':
      const dayStr = args.day as string | undefined;
      if (dayStr) {
        return { type: 'weekly', dayOfWeek: parseDayOfWeek(dayStr) };
      }
      return { type: 'weekly' };

    case 'monthly':
      const dayOfMonth = args.day as string | undefined;
      if (dayOfMonth) {
        const day = parseInt(dayOfMonth, 10);
        if (day >= 1 && day <= 31) {
          return { type: 'monthly', dayOfMonth: day };
        }
      }
      return { type: 'monthly' };

    default:
      // Try parsing as custom interval: "3d", "5d", etc.
      const match = recurring.match(/^(\d+)d$/);
      if (match) {
        return { type: 'custom', intervalDays: parseInt(match[1], 10) };
      }
      error(`Invalid recurring pattern: ${recurring}`);
      process.exit(1);
  }
}

function parseTags(input: string | undefined): string[] {
  if (!input) return [];
  return input.split(',').map((t) => t.trim()).filter(Boolean);
}

async function main() {
  const parsed = parseArgs(args.slice(1));
  const positional = parsed._positional as string[];

  switch (command) {
    case 'add':
    case 'a': {
      const title = positional.join(' ') || (parsed.title as string);
      if (!title) {
        error('Usage: todo add "Task title" [-p project] [-t tag1,tag2] [-P priority] [-d due] [--recurring daily|weekly|monthly]');
        process.exit(1);
      }

      const cmd = new AddCommand(store);
      const result = await cmd.execute({
        title,
        project: (parsed.p || parsed.project) as string | undefined,
        tags: parseTags((parsed.t || parsed.tags) as string | undefined),
        priority: (parsed.P || parsed.priority) as Priority | undefined,
        dueDate: (parsed.d || parsed.due) as string | undefined,
        recurring: parseRecurring(parsed),
      });

      if (result.success) {
        success(`Added todo #${result.todo!.id}`);
        console.log(formatTodoLine(result.todo!));
      } else {
        error(result.error!);
        process.exit(1);
      }
      break;
    }

    case 'list':
    case 'ls':
    case 'l': {
      const cmd = new ListCommand(store);
      const result = await cmd.execute({
        project: (parsed.p || parsed.project) as string | undefined,
        tag: (parsed.t || parsed.tag) as string | undefined,
        priority: (parsed.P || parsed.priority) as Priority | undefined,
        dueDate: (parsed.d || parsed.due) as string | undefined,
        completed: parsed.completed === true ? true : parsed.completed === 'false' ? false : undefined,
        all: parsed.all === true || parsed.a === true,
        sortBy: (parsed.sort || parsed.s) as 'priority' | 'dueDate' | 'created' | undefined,
      });

      if (result.success) {
        if (result.todos!.length === 0) {
          info('No todos found');
        } else {
          for (const todo of result.todos!) {
            console.log(formatTodoLine(todo));
          }
          console.log(`\n${result.todos!.length} todo(s)`);
        }
      } else {
        error(result.error!);
        process.exit(1);
      }
      break;
    }

    case 'complete':
    case 'done':
    case 'c': {
      const id = parseInt(positional[0], 10);
      if (isNaN(id)) {
        error('Usage: todo complete <id>');
        process.exit(1);
      }

      const cmd = new CompleteCommand(store);
      const result = await cmd.execute({ id });

      if (result.success) {
        success(`Completed todo #${id}: ${result.todo!.title}`);
        if (result.nextInstance) {
          info(`Created next instance #${result.nextInstance.id} (due: ${result.nextInstance.dueDate})`);
        }
      } else {
        error(result.error!);
        process.exit(1);
      }
      break;
    }

    case 'delete':
    case 'rm':
    case 'd': {
      const id = parseInt(positional[0], 10);
      if (isNaN(id)) {
        error('Usage: todo delete <id> [--force]');
        process.exit(1);
      }

      const force = parsed.force === true || parsed.f === true;
      const cmd = new DeleteCommand(store);
      const result = await cmd.execute({ id, force, confirmed: force });

      if (result.success) {
        success(`Deleted todo #${id}`);
      } else if (result.requiresConfirmation) {
        warn(`Are you sure you want to delete "${result.todoTitle}"? Use --force to confirm.`);
        process.exit(1);
      } else {
        error(result.error!);
        process.exit(1);
      }
      break;
    }

    case 'edit':
    case 'e': {
      const id = parseInt(positional[0], 10);
      if (isNaN(id)) {
        error('Usage: todo edit <id> [--title "new title"] [-p project] [-P priority] [-d due]');
        process.exit(1);
      }

      const cmd = new EditCommand(store);
      const result = await cmd.execute({
        id,
        title: parsed.title as string | undefined,
        project: (parsed.p || parsed.project) as string | undefined,
        tags: parseTags((parsed.t || parsed.tags) as string | undefined),
        priority: (parsed.P || parsed.priority) as Priority | undefined,
        dueDate: (parsed.d || parsed.due) as string | undefined,
        recurring: parseRecurring(parsed),
        clearProject: parsed['clear-project'] === true,
        clearDueDate: parsed['clear-due'] === true,
        clearRecurring: parsed['clear-recurring'] === true,
      });

      if (result.success) {
        success(`Updated todo #${id}`);
        console.log(formatTodoLine(result.todo!));
      } else {
        error(result.error!);
        process.exit(1);
      }
      break;
    }

    case 'show':
    case 's': {
      const id = parseInt(positional[0], 10);
      if (isNaN(id)) {
        error('Usage: todo show <id>');
        process.exit(1);
      }

      const cmd = new ShowCommand(store);
      const result = await cmd.execute({ id });

      if (result.success) {
        console.log(formatTodoDetails(result.todo!));
      } else {
        error(result.error!);
        process.exit(1);
      }
      break;
    }

    case 'stats': {
      const stats = await store.getStats();
      console.log(formatStats(stats));
      break;
    }

    case 'process-recurring': {
      const service = new RecurringService(store);
      const generated = await service.processRecurringTodos();
      if (generated.length === 0) {
        info('No recurring todos to process');
      } else {
        success(`Generated ${generated.length} recurring todo(s)`);
        for (const todo of generated) {
          console.log(formatTodoLine(todo));
        }
      }
      break;
    }

    case 'help':
    case '--help':
    case '-h':
    case undefined: {
      console.log(`
todo-cli - A full-featured command-line todo application

Usage: todo <command> [options]

Commands:
  add, a       Add a new todo
  list, ls, l  List todos
  complete, c  Mark a todo as complete
  delete, rm   Delete a todo
  edit, e      Edit a todo
  show, s      Show todo details
  stats        Show statistics

Add Options:
  -p, --project <name>    Project name
  -t, --tags <t1,t2>      Comma-separated tags
  -P, --priority <p>      Priority: low, medium, high, critical
  -d, --due <date>        Due date: today, tomorrow, +3d, 2025-01-15
  --recurring <pattern>   Recurring: daily, weekly, monthly, 5d
  --day <day>             Day for weekly (mon-sun) or monthly (1-31)

List Options:
  -p, --project <name>    Filter by project
  -t, --tag <tag>         Filter by tag
  -P, --priority <p>      Filter by priority
  -d, --due <filter>      Filter: today, tomorrow, overdue, week
  --all                   Show all (including completed)
  --completed             Show only completed
  -s, --sort <field>      Sort by: priority, dueDate, created

Edit Options:
  --title <text>          New title
  --clear-project         Remove project
  --clear-due             Remove due date
  --clear-recurring       Remove recurring

Examples:
  todo add "Buy groceries"
  todo add "Daily standup" -p work -d tomorrow -P high --recurring daily
  todo list -p work --due today
  todo complete 3
  todo edit 1 --title "Updated title" -P critical
  todo stats
`);
      break;
    }

    default:
      error(`Unknown command: ${command}`);
      console.log('Run "todo help" for usage information');
      process.exit(1);
  }
}

main().catch((e) => {
  error(e.message);
  process.exit(1);
});
