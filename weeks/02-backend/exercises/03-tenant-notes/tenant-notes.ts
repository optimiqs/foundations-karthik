/**
 * Tenant-safe notes  ·  Medium
 *
 * Many clinics share one system. Each clinic is an organization, and one organization must never see
 * or change another's data. This is the most important rule in our backend. Build a notes store
 * that enforces it on every read and write.
 *
 * Examples
 *
 *   create("org-a", "p1", "first"); create("org-a", "p1", "second")
 *   listForPatient("org-a", "p1")  ->  ["second", "first"]
 *   get("org-b", idFromOrgA)       ->  undefined
 *   delete("org-b", idFromOrgA)    ->  false, and the note still exists
 *
 * Rules
 *
 *   - Every method checks the organization, not just the id.
 *   - Lists are newest first.
 *   - Ids and times come from the functions passed to the constructor, so tests control them.
 *   - Return copies, so callers cannot change stored notes.
 *
 * Check your answer:  pnpm learn   or   pnpm test tenant-notes
 * Stuck? Open HINTS.md in this folder, one hint at a time.
 */
export interface Note {
  id: string;
  organizationId: string;
  patientId: string;
  text: string;
  createdAt: Date;
}

export class NotesStore {
  private readonly notes = new Map<string, Note>();
  constructor(
    private readonly newId: () => string,
    private readonly now: () => Date,
  ) {}

  create(organizationId: string, patientId: string, text: string): Note {
    const note: Note = {
      id: this.newId(),
      organizationId,
      patientId,
      text,
      createdAt: new Date(this.now().getTime()),
    };
    this.notes.set(note.id, note);
    return copy(note);
  }

  get(organizationId: string, id: string): Note | undefined {
    const note = this.findOwned(organizationId, id);
    return note ? copy(note) : undefined;

  }

  listForPatient(organizationId: string, patientId: string): Note[] {
    // return [...this.notes.values()]
    //   .filter((n) => n.organizationId === organizationId && n.patientId === patientId)
    //   .reverse()
    //   .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    //   .map(copy);

    const result: Note[] = [];

    for (const note of this.notes.values()) {
      if (
        note.organizationId === organizationId &&
        note.patientId === patientId
      ) {
        let inserted = false;

        for (let i = 0; i < result.length; i++) {
          const existingNote = result[i];
          if (
    existingNote !== undefined &&
    note.createdAt.getTime() >= existingNote.createdAt.getTime()) {
            result.splice(i, 0, copy(note));
            inserted = true;
            break;
          }
        }

        if (!inserted) {
          result.push(copy(note));
        }
      }
    }

  return result;
  }

  delete(organizationId: string, id: string): boolean {
    if (!this.findOwned(organizationId, id)) return false;
    return this.notes.delete(id);
  }

  private findOwned(organizationId: string, id: string): Note | undefined {
    const note = this.notes.get(id);
    // return note && note.organizationId === organizationId ? note : undefined;

    if (!note || note.organizationId !== organizationId) {
      return undefined;
    }

    return note;
  }
}

function copy(note: Note): Note {
  return { ...note, createdAt: new Date(note.createdAt.getTime()) };
}
