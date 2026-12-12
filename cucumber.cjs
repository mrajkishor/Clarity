module.exports = {
  core: {
    paths: [
      'e2e/features/tasks_categories.feature',
      'e2e/features/waves_lifecycle.feature', 'e2e/features/goals_drawing.feature', 'e2e/features/waves_responsive.feature', 'e2e/features/waves_scheduling.feature', 'e2e/features/waves_sort_filter.feature', 'e2e/features/waves_task_picker.feature', 'e2e/features/waves_item_view.feature', 'e2e/features/waves_edit_mode.feature', 'e2e/features/history_help.feature', 'e2e/features/help_faq.feature',
    ],
    import: [
      'e2e/support/world.ts',
      'e2e/step-definitions/common.steps.ts',
      'e2e/step-definitions/tasks_categories.steps.ts',
      'e2e/step-definitions/waves_lifecycle.steps.ts', 'e2e/step-definitions/goals_drawing.steps.ts', 'e2e/step-definitions/waves_responsive.steps.ts', 'e2e/step-definitions/waves_scheduling.steps.ts', 'e2e/step-definitions/waves_sort_filter.steps.ts', 'e2e/step-definitions/waves_task_picker.steps.ts', 'e2e/step-definitions/waves_item_view.steps.ts', 'e2e/step-definitions/waves_edit_mode.steps.ts', 'e2e/step-definitions/history_help.steps.ts', 'e2e/step-definitions/help_faq.steps.ts',
    ],
    format: ['progress-bar'],
    publishQuiet: true,
  },
};
