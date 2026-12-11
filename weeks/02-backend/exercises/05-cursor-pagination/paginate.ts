/**
 * Cursor pagination  ·  Hard
 *
 * Lists in our API are paged with cursors, not page numbers, so pages stay correct when new rows
 * arrive. Return one page, newest first, and a cursor that points at where the next page starts.
 *
 * Examples
 *
 *   paginate(rows, { first: 2 })                   ->  2 newest rows, endCursor, hasNextPage: true
 *   paginate(rows, { first: 2, after: endCursor })  ->  the next 2 rows
 *   a new row added between pages                  ->  next page is unchanged
 *   paginate(rows, { first: 2, after: "junk" })     ->  throws InvalidCursorError
 *
 * Rules
 *
 *   - Order by createdAt newest first; when times are equal, the larger id comes first.
 *   - first is a whole number from 1 to 100, otherwise RangeError.
 *   - The cursor is opaque to the caller; decode it and reject anything you did not create.
 *
 * Check your answer:  pnpm learn   or   pnpm test cursor-pagination
 * Stuck? Open HINTS.md in this folder, one hint at a time.
 */

import { randomBytes } from "node:crypto";

export interface Row {
  id: string;
  createdAt: Date;
}

export interface Page<T> {
  nodes: T[];
  endCursor: string | null;
  hasNextPage: boolean;
}

export class InvalidCursorError extends Error {}

interface CursorPosition {
  time: number;
  id: string;
}
const cursorPositions = new Map<string, CursorPosition>();


export function paginate<T extends Row>(_rows: T[], _args: { first: number; after?: string }): Page<T> {
  // throw new Error("Not implemented");
  const first = _args.first;

  if (!Number.isInteger(first) || first < 1 || first > 100) {
    throw new RangeError("first must be an integer from 1 to 100");
  }

  let position: CursorPosition | undefined;

  if (_args.after !== undefined) {
    position = cursorPositions.get(_args.after);

    if (position === undefined) {
      throw new InvalidCursorError("Invalid cursor");
    }
  }

  const remaining: T[] = [];

  for (const row of _rows) {
    if (position === undefined) {
      remaining.push(row);
    } else {
      const time = row.createdAt.getTime();

      if (
        time < position.time ||
        (time === position.time && row.id < position.id)
      ) {
        remaining.push(row);
      }
    }
  }

  remaining.sort(function (a, b) {
    const aTime = a.createdAt.getTime();
    const bTime = b.createdAt.getTime();

    if (aTime !== bTime) {
      if (aTime < bTime) {
        return 1;
      }

      return -1;
    }

    if (a.id === b.id) {
      return 0;
    }

    if (a.id > b.id) {
      return -1;
    }

    return 1;
  });

  const nodes = remaining.slice(0, first);
  const last = nodes[nodes.length - 1];

  let endCursor: string | null = null;

  if (last !== undefined) {
    endCursor = randomBytes(16).toString("hex");

    cursorPositions.set(endCursor, {
      time: last.createdAt.getTime(),
      id: last.id,
    });
  }

  return {
    nodes,
    endCursor,
    hasNextPage: remaining.length > first,
  };
}
