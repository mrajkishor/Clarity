import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Goal } from '@/types/productivity';
import { useProductivity } from '@/store/productivityStore';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { Button } from '@/components/ui/button';
import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';

interface GoalCardProps {
  goal: Goal;
}

export function GoalCard({ goal }: GoalCardProps) {
  const { dispatch } = useProductivity();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = () => {
    dispatch({ type: 'DELETE_GOAL', payload: { id: goal.id } });
    setShowDeleteConfirm(false);
  };

  return (
    <>
      <div className="group relative overflow-hidden bg-card/90 border border-border/80 rounded-xl p-4 sm:p-4 shadow-sm card-lift">
        <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full bg-brand-gradient opacity-60 group-hover:opacity-100 transition-opacity" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <RichTextEditor
              value={goal.content}
              onChange={(content) =>
                dispatch({
                  type: 'UPDATE_GOAL',
                  payload: { id: goal.id, content },
                })
              }
              placeholder="Write your goal here... Use headings, lists, and formatting to express your vision."
              minHeight="120px"
            />
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 sm:h-8 sm:w-8 flex-shrink-0 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10 touch-manipulation rounded-lg"
            onClick={() => setShowDeleteConfirm(true)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <DeleteConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        onConfirm={handleDelete}
        title="Delete Goal"
        description="Are you sure? This action cannot be undone."
      />
    </>
  );
}
