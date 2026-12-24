import { useId, type ComponentProps, type ReactNode } from 'react';
import styles from './Fields.module.css';

interface FieldProps {
  label: ReactNode;
  hint?: string;
  error?: string;
  id?: string;
  'aria-describedby'?: string;
}

interface ControlAttributes {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

interface FieldLayoutProps extends FieldProps {
  choice?: boolean;
  children: (attributes: ControlAttributes) => ReactNode;
}

function Field({
  id,
  label,
  hint,
  error,
  choice,
  children,
  'aria-describedby': describedBy,
}: FieldLayoutProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const messageId = controlId + '-message';
  const description = [describedBy, (error || hint) && messageId].filter(Boolean).join(' ');
  const control = children({
    id: controlId,
    'aria-describedby': description || undefined,
    'aria-invalid': error ? true : undefined,
  });

  return (
    <div className={styles.field}>
      <label htmlFor={controlId} className={choice ? styles.choice : styles.label}>
        {choice && control}
        <span>{label}</span>
      </label>
      {!choice && control}
      {(error || hint) && (
        <span
          id={messageId}
          className={error ? styles.error : styles.hint}
          role={error ? 'alert' : undefined}
        >
          {error || hint}
        </span>
      )}
    </div>
  );
}

type ControlProps<Tag extends 'input' | 'textarea' | 'select'> = FieldProps &
  Omit<ComponentProps<Tag>, 'aria-invalid'>;

export function Input({
  endAdornment,
  label,
  hint,
  error,
  id,
  'aria-describedby': description,
  className = '',
  ...props
}: ControlProps<'input'> & { endAdornment?: ReactNode }) {
  return (
    <Field label={label} hint={hint} error={error} id={id} aria-describedby={description}>
      {(attributes) => {
        const input = (
          <input {...props} {...attributes} className={`${styles.control} ${className}`} />
        );
        return endAdornment ? (
          <span className={styles.adorned}>
            {input}
            {endAdornment}
          </span>
        ) : (
          input
        );
      }}
    </Field>
  );
}

export function Textarea({
  label,
  hint,
  error,
  id,
  'aria-describedby': description,
  className = '',
  ...props
}: ControlProps<'textarea'>) {
  return (
    <Field label={label} hint={hint} error={error} id={id} aria-describedby={description}>
      {(attributes) => (
        <textarea
          rows={4}
          {...props}
          {...attributes}
          className={`${styles.control} ${className}`}
        />
      )}
    </Field>
  );
}

export function Select({
  label,
  hint,
  error,
  id,
  'aria-describedby': description,
  className = '',
  ...props
}: ControlProps<'select'>) {
  return (
    <Field label={label} hint={hint} error={error} id={id} aria-describedby={description}>
      {(attributes) => (
        <select {...props} {...attributes} className={`${styles.control} ${className}`} />
      )}
    </Field>
  );
}

type ChoiceProps = Omit<ControlProps<'input'>, 'type' | 'children'>;

function Choice({
  label,
  hint,
  error,
  id,
  'aria-describedby': description,
  ...props
}: ChoiceProps & { type: 'checkbox' | 'radio' }) {
  return (
    <Field label={label} hint={hint} error={error} id={id} aria-describedby={description} choice>
      {(attributes) => <input {...props} {...attributes} />}
    </Field>
  );
}

export function Checkbox(props: ChoiceProps) {
  return <Choice {...props} type="checkbox" />;
}

export function Radio(props: ChoiceProps) {
  return <Choice {...props} type="radio" />;
}
