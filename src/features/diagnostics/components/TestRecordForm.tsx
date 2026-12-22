import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Alert } from 'react-native';

import { FormField } from '@/shared/components/FormField';
import { FormModal } from '@/shared/components/FormModal';

import { type TestRecordFormValues, testRecordSchema } from '../services/testRecordSchema';
import type { TestRecordInput } from '../services/testRecordRepository';

type Props = {
  title: string;
  initialValues: TestRecordFormValues;
  onSave: (input: TestRecordInput) => void;
  onClose: () => void;
};

const fields = [
  { name: 'title', label: 'Title' },
  { name: 'amount', label: 'Amount', keyboardType: 'decimal-pad' },
  {
    name: 'date',
    label: 'Date',
    placeholder: 'YYYY-MM-DD',
    keyboardType: 'numbers-and-punctuation',
  },
  { name: 'note', label: 'Note (optional)' },
] as const;

export function TestRecordForm({ title, initialValues, onSave, onClose }: Props) {
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(testRecordSchema),
    defaultValues: initialValues,
  });

  const save = handleSubmit((input) => {
    try {
      onSave(input);
      onClose();
    } catch {
      Alert.alert('Could not save', 'Nothing was changed. Please try again.');
    }
  });

  return (
    <FormModal title={title} onCancel={onClose} onSave={save} saving={formState.isSubmitting}>
      {fields.map(({ name, ...inputProps }) => (
        <Controller
          key={name}
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <FormField
              {...inputProps}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
            />
          )}
        />
      ))}
    </FormModal>
  );
}
