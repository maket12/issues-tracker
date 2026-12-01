import { useRef } from 'react';
import styles from './RichTextEditor.module.css';

interface RichTextEditorProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function RichTextEditor({ id, value, onChange, placeholder }: RichTextEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const insertSnippet = (before: string, after = '') => {
    const el = ref.current;
    if (!el) {
      onChange(value + before + after);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar} role="toolbar" aria-label="Formatting toolbar">
        <button type="button" className={styles.toolBtn} onClick={() => insertSnippet('<b>', '</b>')}>
          <strong>B</strong>
        </button>
        <button type="button" className={styles.toolBtn} onClick={() => insertSnippet('<i>', '</i>')}>
          <em>I</em>
        </button>
        <button type="button" className={styles.toolBtn} onClick={() => insertSnippet('<u>', '</u>')}>
          <u>U</u>
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          onClick={() => insertSnippet('\n<ul>\n  <li>', '</li>\n</ul>')}
        >
          List
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          onClick={() =>
            insertSnippet('\n<table>\n  <tr><th>Col 1</th><th>Col 2</th></tr>\n  <tr><td>', '</td><td></td></tr>\n</table>')
          }
        >
          Table
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          onClick={() => insertSnippet('<img src="', '" alt="image" />')}
        >
          Image
        </button>
      </div>
      <textarea
        ref={ref}
        id={id}
        className={styles.textarea}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}