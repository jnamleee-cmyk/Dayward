import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { AppDatabase } from '@/database/client';
import { migrateDatabase } from '@/database/migrate';
import { openTestDatabase } from '../../../../test-utils/database';

import { createTestRecordRepository } from '../services/testRecordRepository';

const input = { title: 'Lunch', amountCents: 1250, date: '2027-01-02', note: null };

function setUp(db: AppDatabase) {
  let id = 0;
  let minute = 0;
  return createTestRecordRepository(db, {
    newId: () => `id-${++id}`,
    now: () => new Date(Date.UTC(2027, 0, 2, 10, minute++)),
  });
}

async function openRepository() {
  const { db } = openTestDatabase();
  await migrateDatabase(db);
  return { db, repository: setUp(db) };
}

test('creates and reads a record', async () => {
  const { repository } = await openRepository();
  const created = repository.create(input);
  expect(created).toEqual({
    ...input,
    id: 'id-1',
    createdAt: '2027-01-02T10:00:00.000Z',
    updatedAt: '2027-01-02T10:00:00.000Z',
  });
  expect(repository.get('id-1')).toEqual(created);
});

test('lists the newest first', async () => {
  const { repository } = await openRepository();
  repository.create(input);
  repository.create(input);
  expect((await repository.listQuery()).map((record) => record.id)).toEqual(['id-2', 'id-1']);
});

test('updates only the chosen record and keeps its creation time', async () => {
  const { repository } = await openRepository();
  const first = repository.create(input);
  const second = repository.create(input);
  const updated = repository.update(first.id, { ...input, title: 'Dinner', note: 'Late' });
  expect(updated).toMatchObject({ title: 'Dinner', note: 'Late', createdAt: first.createdAt });
  expect(updated.updatedAt > first.updatedAt).toBe(true);
  expect(repository.get(second.id)).toEqual(second);
});

test('updating a missing record is an error', async () => {
  const { repository } = await openRepository();
  expect(() => repository.update('missing', input)).toThrow('not found');
});

test('deletes only the chosen record', async () => {
  const { repository } = await openRepository();
  repository.create(input);
  repository.create(input);
  repository.remove('id-1');
  expect((await repository.listQuery()).map((record) => record.id)).toEqual(['id-2']);
});

test('records survive closing and reopening the database', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'dayward-'));
  try {
    const path = join(directory, 'test.db');
    const first = openTestDatabase(path);
    await migrateDatabase(first.db);
    const created = setUp(first.db).create(input);
    first.close();

    const second = openTestDatabase(path);
    await migrateDatabase(second.db);
    expect(setUp(second.db).get(created.id)).toEqual(created);
    second.close();
  } finally {
    rmSync(directory, { recursive: true });
  }
});
