import type { Todo, Priority } from '../models/todo';
import { formatRelative, isOverdue } from './date';

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
  strikethrough: '\x1b[9m',
};

const priorityColors: Record<Priority, string> = {
  low: colors.gray,
  medium: colors.white,
  high: colors.yellow,
  critical: colors.red,
};

const priorityLabels: Record<Priority, string> = {
  low: 'LOW',
  medium: 'MED',
  high: 'HIGH',
  critical: 'CRIT',
};

export function formatTodoLine(todo: Todo): string {
  const parts: string[] = [];

  // ID
  parts.push(`${colors.dim}#${todo.id}${colors.reset}`);

  // Checkbox
  const checkbox = todo.completed
    ? `${colors.green}[x]${colors.reset}`
    : `${colors.dim}[ ]${colors.reset}`;
  parts.push(checkbox);

  // Priority badge
  const pColor = priorityColors[todo.priority];
  parts.push(`${pColor}[${priorityLabels[todo.priority]}]${colors.reset}`);

  // Title (strikethrough if completed)
  let title = todo.title;
  if (todo.completed) {
    title = `${colors.dim}${colors.strikethrough}${title}${colors.reset}`;
  }
  parts.push(title);

  // Project
  if (todo.project) {
    parts.push(`${colors.cyan}@${todo.project}${colors.reset}`);
  }

  // Tags
  if (todo.tags.length > 0) {
    const tagStr = todo.tags.map((t) => `${colors.magenta}#${t}${colors.reset}`).join(' ');
    parts.push(tagStr);
  }

  // Due date
  if (todo.dueDate) {
    const dueDate = new Date(todo.dueDate);
    const relative = formatRelative(dueDate);
    const dueColor = isOverdue(dueDate) && !todo.completed ? colors.red : colors.blue;
    parts.push(`${dueColor}(${relative})${colors.reset}`);
  }

  // Recurring indicator
  if (todo.recurring) {
    parts.push(`${colors.yellow}↻${colors.reset}`);
  }

  return parts.join(' ');
}

export function formatTodoDetails(todo: Todo): string {
  const lines: string[] = [];

  lines.push(`${colors.bold}Todo #${todo.id}${colors.reset}`);
  lines.push('─'.repeat(40));

  // Title
  lines.push(`${colors.bold}Title:${colors.reset} ${todo.title}`);

  // Status
  const status = todo.completed
    ? `${colors.green}Completed${colors.reset}`
    : `${colors.yellow}Pending${colors.reset}`;
  lines.push(`${colors.bold}Status:${colors.reset} ${status}`);

  // Priority
  const pColor = priorityColors[todo.priority];
  lines.push(`${colors.bold}Priority:${colors.reset} ${pColor}${todo.priority}${colors.reset}`);

  // Project
  if (todo.project) {
    lines.push(`${colors.bold}Project:${colors.reset} ${colors.cyan}${todo.project}${colors.reset}`);
  }

  // Tags
  if (todo.tags.length > 0) {
    const tagsStr = todo.tags.map((t) => `${colors.magenta}#${t}${colors.reset}`).join(', ');
    lines.push(`${colors.bold}Tags:${colors.reset} ${tagsStr}`);
  }

  // Due date
  if (todo.dueDate) {
    const dueDate = new Date(todo.dueDate);
    const relative = formatRelative(dueDate);
    const dueColor = isOverdue(dueDate) && !todo.completed ? colors.red : colors.blue;
    lines.push(`${colors.bold}Due:${colors.reset} ${dueColor}${todo.dueDate} (${relative})${colors.reset}`);
  }

  // Recurring
  if (todo.recurring) {
    let recStr = todo.recurring.type;
    if (todo.recurring.type === 'weekly' && todo.recurring.dayOfWeek !== undefined) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      recStr += ` (${days[todo.recurring.dayOfWeek]})`;
    }
    if (todo.recurring.type === 'monthly' && todo.recurring.dayOfMonth !== undefined) {
      recStr += ` (day ${todo.recurring.dayOfMonth})`;
    }
    if (todo.recurring.type === 'custom') {
      recStr += ` (every ${todo.recurring.intervalDays} days)`;
    }
    lines.push(`${colors.bold}Recurring:${colors.reset} ${colors.yellow}${recStr}${colors.reset}`);
  }

  // Dates
  lines.push(`${colors.bold}Created:${colors.reset} ${colors.dim}${todo.createdAt}${colors.reset}`);
  if (todo.completedAt) {
    lines.push(`${colors.bold}Completed:${colors.reset} ${colors.dim}${todo.completedAt}${colors.reset}`);
  }

  return lines.join('\n');
}

export function formatStats(stats: {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  byProject: Record<string, number>;
  byPriority: Record<Priority, number>;
}): string {
  const lines: string[] = [];

  lines.push(`${colors.bold}Todo Statistics${colors.reset}`);
  lines.push('─'.repeat(40));

  lines.push(`Total:     ${stats.total}`);
  lines.push(`Pending:   ${colors.yellow}${stats.pending}${colors.reset}`);
  lines.push(`Completed: ${colors.green}${stats.completed}${colors.reset}`);
  lines.push(`Overdue:   ${colors.red}${stats.overdue}${colors.reset}`);

  if (Object.keys(stats.byProject).length > 0) {
    lines.push('');
    lines.push(`${colors.bold}By Project:${colors.reset}`);
    for (const [project, count] of Object.entries(stats.byProject)) {
      lines.push(`  ${colors.cyan}@${project}${colors.reset}: ${count}`);
    }
  }

  lines.push('');
  lines.push(`${colors.bold}By Priority:${colors.reset}`);
  for (const priority of ['critical', 'high', 'medium', 'low'] as Priority[]) {
    const count = stats.byPriority[priority];
    if (count > 0) {
      lines.push(`  ${priorityColors[priority]}${priority}${colors.reset}: ${count}`);
    }
  }

  return lines.join('\n');
}

export function success(message: string): void {
  console.log(`${colors.green}✓${colors.reset} ${message}`);
}

export function error(message: string): void {
  console.error(`${colors.red}✗${colors.reset} ${message}`);
}

export function warn(message: string): void {
  console.log(`${colors.yellow}!${colors.reset} ${message}`);
}

export function info(message: string): void {
  console.log(`${colors.blue}ℹ${colors.reset} ${message}`);
}
