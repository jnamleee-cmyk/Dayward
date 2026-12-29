import { Alert } from 'react-native';

/** Runs a database write. Returns false and tells the user if it fails. */
export function tryToSave(write: () => void): boolean {
  try {
    write();
    return true;
  } catch (error) {
    console.error('Save failed', error);
    Alert.alert('Could not save', 'Nothing was changed. Please try again.');
    return false;
  }
}

export function confirmDestructive(
  title: string,
  message: string,
  action: { label: string; onConfirm: () => void },
): void {
  Alert.alert(title, message, [
    { text: 'Not now', style: 'cancel' },
    { text: action.label, style: 'destructive', onPress: action.onConfirm },
  ]);
}
