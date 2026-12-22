import { useState } from 'react';
import { Alert } from 'react-native';

import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow, ListSection } from '@/shared/components/List';
import { Screen } from '@/shared/components/Screen';
import { formatCents } from '@/shared/utils/money';

import { ReminderDiagnostics } from '../components/ReminderDiagnostics';
import { TestRecordForm } from '../components/TestRecordForm';
import { useTestRecords } from '../hooks/useTestRecords';
import { readDatabaseStatus, testRecordRepository } from '../services';
import { toFormValues } from '../services/testRecordSchema';

type Editing = { id: string | null };

export function DiagnosticsScreen() {
  const { records, error, isLoading } = useTestRecords();
  const [database] = useState(readDatabaseStatus);
  const [editing, setEditing] = useState<Editing | null>(null);
  const editedRecord = records.find((record) => record.id === editing?.id);

  function confirmDelete(id: string, title: string) {
    Alert.alert(`Delete "${title}"?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          try {
            testRecordRepository.remove(id);
          } catch {
            Alert.alert('Could not delete', 'Nothing was changed. Please try again.');
          }
        },
      },
    ]);
  }

  return (
    <Screen>
      <ListSection title="Database">
        <ListRow title="Migrations applied" value={String(database.migrationsApplied)} />
        <ListRow title="Foreign keys" value={database.foreignKeysEnabled ? 'On' : 'Off'} />
      </ListSection>

      <ReminderDiagnostics />

      <Button label="Add test record" onPress={() => setEditing({ id: null })} />
      {error ? (
        <EmptyState icon="exclamationmark.triangle" title="Could not load test records" />
      ) : isLoading ? null : records.length === 0 ? (
        <EmptyState icon="tray" title="No test records" message="Add one to try the database." />
      ) : (
        records.map((record) => (
          <ListSection key={record.id}>
            <ListRow
              title={record.title}
              subtitle={record.note ? `${record.date} · ${record.note}` : record.date}
              value={formatCents(record.amountCents)}
              onPress={() => setEditing({ id: record.id })}
            />
            <Button
              label="Delete"
              variant="danger"
              onPress={() => confirmDelete(record.id, record.title)}
            />
          </ListSection>
        ))
      )}

      {editing ? (
        <TestRecordForm
          title={editing.id ? 'Edit test record' : 'New test record'}
          initialValues={toFormValues(editedRecord)}
          onClose={() => setEditing(null)}
          onSave={(input) => {
            if (editing.id) testRecordRepository.update(editing.id, input);
            else testRecordRepository.create(input);
          }}
        />
      ) : null}
    </Screen>
  );
}
