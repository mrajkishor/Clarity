module.exports = {
  core: {
    paths: [
      'e2e/features/tasks_categories.feature',
      'e2e/features/waves_lifecycle.feature',
    ],
    import: [
      'e2e/support/world.ts',
      'e2e/step-definitions/common.steps.ts',
      'e2e/step-definitions/tasks_categories.steps.ts',
      'e2e/step-definitions/waves_lifecycle.steps.ts',
    ],
    format: ['progress-bar'],
    publishQuiet: true,
  },
};
