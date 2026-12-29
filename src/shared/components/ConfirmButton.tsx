import { confirmDestructive } from '@/shared/utils/alerts';

import { Button } from './Button';

type Props = { label: string; title: string; message: string; onConfirm: () => void };

/** A destructive button that asks first. */
export function ConfirmButton({ label, title, message, onConfirm }: Props) {
  return (
    <Button
      label={label}
      variant="danger"
      onPress={() => confirmDestructive(title, message, { label, onConfirm })}
    />
  );
}
