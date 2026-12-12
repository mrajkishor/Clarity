import { useState } from 'react';
import { Plus, Check, Search, ChevronRight, Minus } from 'lucide-react';
import { useProductivity } from '@/store/productivityStore';
import { ColorDot } from '@/components/ui/ColorPicker';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface SubCategorySelectorProps {
  waveId: string;
  existingRefs: string[];
}

export function SubCategorySelector({
  waveId,
  existingRefs,
}: SubCategorySelectorProps) {
  const { state, dispatch } = useProductivity();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  // Categories the user folded away (everything starts open)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const toggleCollapsed = (categoryId: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(categoryId)) next.add(categoryId);
      return next;
    });

  // A category is a parent: picking it picks (or clears) all of its tasks
  const handleSelectCategory = (categoryId: string, subIds: string[]) => {
    const allSelected = subIds.every((id) => existingRefs.includes(id));
    for (const subCategoryId of subIds) {
      const isSelected = existingRefs.includes(subCategoryId);
      if (allSelected && isSelected) {
        dispatch({ type: 'REMOVE_SUBCATEGORY_FROM_WAVE', payload: { waveId, subCategoryId } });
      } else if (!allSelected && !isSelected) {
        dispatch({ type: 'ADD_SUBCATEGORY_TO_WAVE', payload: { waveId, ref: { categoryId, subCategoryId } } });
      }
    }
  };

  const handleSelect = (categoryId: string, subCategoryId: string) => {
    if (existingRefs.includes(subCategoryId)) {
      dispatch({
        type: 'REMOVE_SUBCATEGORY_FROM_WAVE',
        payload: { waveId, subCategoryId },
      });
    } else {
      dispatch({
        type: 'ADD_SUBCATEGORY_TO_WAVE',
        payload: { waveId, ref: { categoryId, subCategoryId } },
      });
    }
  };

  // Strip HTML for display
  const getPlainText = (html: string) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent || '';
  };

  const allSubCategories = state.categories.flatMap((cat) =>
    cat.subCategories.map((sub) => ({
      ...sub,
      categoryId: cat.id,
      categoryName: cat.name,
      categoryColor: cat.color,
    }))
  );

  const needle = query.trim().toLowerCase();
  const groups = state.categories
    .map((category) => ({
      category,
      subs: category.subCategories.filter(
        (sub) => !needle || getPlainText(sub.title).toLowerCase().includes(needle)
      ),
    }))
    .filter((g) => g.subs.length > 0);
  const total = allSubCategories.length;
  const selectedCount = allSubCategories.filter((s) => existingRefs.includes(s.id)).length;

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) setQuery('');
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Plus className="w-4 h-4" />
          Add Tasks
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(22rem,calc(100vw-2rem))] p-0" align="start" collisionPadding={12}>
        <div className="p-3 border-b border-border">
          <h4 className="font-medium text-sm">Select tasks for this wave</h4>
          <p className="text-xs text-muted-foreground mt-1" data-testid="task-picker-count">
            {selectedCount} of {total} tasks selected
          </p>
          {total > 6 && (
            <div className="relative mt-2">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                data-testid="task-picker-search"
                className="w-full h-8 pl-7 pr-2 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          )}
        </div>
        <div className="max-h-[min(26rem,55vh)] overflow-y-auto" data-testid="task-picker-list">
          {allSubCategories.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No tasks available. Create tasks in Task Manager first.
            </div>
          ) : (
            <div className="p-2">
              {groups.length === 0 && (
                <div className="p-4 text-center text-sm text-muted-foreground" data-testid="task-picker-empty">
                  No tasks match "{query}".
                </div>
              )}
              {groups.map(({ category, subs }) => {
                const allIds = category.subCategories.map((sub) => sub.id);
                const pickedInCategory = allIds.filter((id) => existingRefs.includes(id)).length;
                const allPicked = allIds.length > 0 && pickedInCategory === allIds.length;
                // While searching, matches are always shown
                const isOpen = !!needle || !collapsed.has(category.id);
                return (
                  <div key={category.id} className="mb-1.5 last:mb-0" data-testid="task-picker-category">
                    <div className="flex items-center gap-1 rounded-md hover:bg-secondary/60">
                      <button
                        type="button"
                        onClick={() => toggleCollapsed(category.id)}
                        aria-expanded={isOpen}
                        aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${getPlainText(category.name)}`}
                        data-testid="task-picker-category-toggle"
                        className="flex flex-1 min-w-0 items-center gap-1.5 px-1.5 py-1.5 text-left text-sm font-medium"
                      >
                        <ChevronRight className={cn('w-4 h-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-90')} />
                        <ColorDot color={category.color} />
                        <span className="truncate">{getPlainText(category.name)}</span>
                        <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground tabular-nums">
                          {pickedInCategory}/{allIds.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={allPicked ? true : pickedInCategory > 0 ? 'mixed' : false}
                        aria-label={`${allPicked ? 'Remove' : 'Add'} all ${getPlainText(category.name)} tasks`}
                        data-testid="task-picker-category-select"
                        onClick={() => handleSelectCategory(category.id, allIds)}
                        className={cn(
                          'mr-1 grid place-items-center w-5 h-5 shrink-0 rounded border transition-colors',
                          pickedInCategory > 0 ? 'bg-brand border-transparent text-brand-foreground' : 'border-input bg-background hover:border-brand'
                        )}
                      >
                        {allPicked ? <Check className="w-3.5 h-3.5" /> : pickedInCategory > 0 ? <Minus className="w-3.5 h-3.5" /> : null}
                      </button>
                    </div>
                    {isOpen && (
                      <div className="ml-4 pl-2 border-l border-border/70" role="group">
                        {subs.map((sub) => {
                          const isSelected = existingRefs.includes(sub.id);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              data-testid="task-picker-item"
                              onClick={() => handleSelect(category.id, sub.id)}
                              className={cn(
                                'w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-sm transition-colors',
                                isSelected ? 'bg-accent text-accent-foreground' : 'hover:bg-secondary'
                              )}
                            >
                              <span className="flex-1 truncate">{getPlainText(sub.title)}</span>
                              {isSelected && <Check className="w-4 h-4 text-accent-foreground" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
