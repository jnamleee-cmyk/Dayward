import type { ComponentProps } from 'react';
import {
  type Control,
  type FieldPathByValue,
  type FieldValues,
  useController,
} from 'react-hook-form';

import { ChoiceField } from './ChoiceField';
import { DateField } from './DateField';
import { FormField } from './FormField';

// Form fields connected to React Hook Form.

type Connection<T extends FieldValues, Context, Output extends FieldValues, Value> = {
  control: Control<T, Context, Output>;
  name: FieldPathByValue<T, Value>;
};
type Managed = 'value' | 'onChange' | 'onChangeText' | 'onBlur' | 'error';

export function ControlledTextField<T extends FieldValues, Context, Output extends FieldValues>({
  control,
  name,
  ...props
}: Connection<T, Context, Output, string> & Omit<ComponentProps<typeof FormField>, Managed>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <FormField
      {...props}
      value={field.value}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
    />
  );
}

export function ControlledAmountField<T extends FieldValues, Context, Output extends FieldValues>(
  props: ComponentProps<typeof ControlledTextField<T, Context, Output>>,
) {
  return <ControlledTextField keyboardType="decimal-pad" placeholder="0.00" {...props} />;
}

export function ControlledDateField<T extends FieldValues, Context, Output extends FieldValues>({
  control,
  name,
  label,
}: Connection<T, Context, Output, string> & { label: string }) {
  const { field, fieldState } = useController({ control, name });
  return (
    <DateField
      label={label}
      value={field.value}
      onChange={field.onChange}
      error={fieldState.error?.message}
    />
  );
}

export function ControlledChoiceField<
  T extends FieldValues,
  Context,
  Output extends FieldValues,
  Value extends string | null,
>({
  control,
  name,
  label,
  options,
}: Connection<T, Context, Output, Value> & {
  label: string;
  options: { value: Value; label: string }[];
}) {
  const { field } = useController({ control, name });
  return (
    <ChoiceField<string | null>
      label={label}
      options={options}
      value={field.value}
      onChange={field.onChange}
    />
  );
}
