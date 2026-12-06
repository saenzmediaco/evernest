import { warning } from './haptics';

/**
 * EverNest's own pop-ups, in the app's colors and type, in place of the plain phone alerts.
 * Same shape as React Native's Alert.alert so screens read the same:
 *   Dialog.alert('Delete this song?', 'It can’t be brought back.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress }])
 * Shown by <DialogHost /> (mounted once in the root layout), one at a time, in order.
 */
export type DialogButton = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: (value?: string) => void };

export type DialogRequest = {
  id: number;
  title: string;
  message?: string;
  buttons: DialogButton[];
  /** Shows a text box; its text goes to the buttons' onPress. */
  input?: { placeholder?: string; defaultValue?: string };
};

type Listener = (queue: DialogRequest[]) => void;

let queue: DialogRequest[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l(queue);
}

export function subscribeDialogs(l: Listener): () => void {
  listeners.add(l);
  l(queue);
  return () => {
    listeners.delete(l);
  };
}

/** Closes the dialog on screen. The host calls this when a button is pressed. */
export function finishDialog(id: number) {
  queue = queue.filter((d) => d.id !== id);
  emit();
}

function push(d: Omit<DialogRequest, 'id'>) {
  // A warning tap when the choice deletes something for good.
  if (d.buttons.some((b) => b.style === 'destructive')) warning();
  queue = [...queue, { ...d, id: nextId++ }];
  emit();
}

export const Dialog = {
  alert(title: string, message?: string, buttons?: DialogButton[]) {
    push({ title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] });
  },
  /** Ask for a short bit of text, like a name. onSubmit gets what they typed. */
  prompt(title: string, message: string | undefined, onSubmit: (text: string) => void, opts?: { placeholder?: string; defaultValue?: string; submitLabel?: string }) {
    push({
      title,
      message,
      input: { placeholder: opts?.placeholder, defaultValue: opts?.defaultValue },
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        { text: opts?.submitLabel ?? 'OK', onPress: (v) => onSubmit(v ?? '') },
      ],
    });
  },
};
