import { useState } from 'react';
import { Pencil, Check } from 'lucide-react';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { Button } from '@/components/ui/button';

interface EditableRichTextProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  minHeight?: string;
  testId: string;
}

/**
 * Text that reads as plain text until you press Edit. Only in edit mode do
 * the formatting toolbar and the cursor appear.
 */
export function EditableRichText({ label, value, onChange, placeholder, minHeight = '60px', testId }: EditableRichTextProps) {
  const [editing, setEditing] = useState(false);

  return (
    <div data-testid={testId} data-editing={editing}>
      <div className="mb-1.5 sm:mb-2 flex items-center justify-between gap-2">
        <label className="text-[10px] sm:text-xs text-muted-foreground">{label}</label>
        <Button
          type="button"
          variant={editing ? 'secondary' : 'ghost'}
          size="sm"
          className="h-7 gap-1.5 px-2 text-xs touch-manipulation"
          onClick={() => setEditing((e) => !e)}
          aria-pressed={editing}
          aria-label={`${editing ? 'Done editing' : 'Edit'} ${label}`}
          data-testid="edit-toggle"
        >
          {editing ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
          {editing ? 'Done' : 'Edit'}
        </Button>
      </div>
      {!editing && !value.replace(/<[^>]*>/g, "").trim() ? (
        <p className="px-1 py-1 text-sm text-muted-foreground italic" data-testid="empty-hint">
          Nothing here yet. Press Edit to add.
        </p>
      ) : (
        <RichTextEditor
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          minHeight={editing ? minHeight : "0px"}
          editing={editing}
        />
      )}
    </div>
  );
}
