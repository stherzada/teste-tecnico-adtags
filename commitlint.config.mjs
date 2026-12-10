const HEADER_PATTERN = /^(TASK-\d{2,}) \| (\w+): (.+)$/;

export default {
  parserPreset: {
    parserOpts: {
      headerPattern: HEADER_PATTERN,
      headerCorrespondence: ['ticket', 'type', 'subject'],
    },
  },
  plugins: [
    {
      rules: {
        'header-match-task-pattern': ({ header }) => [
          HEADER_PATTERN.test(header ?? ''),
          'o cabeçalho deve seguir o padrão "TASK-NN | tipo: descrição" (ex.: TASK-04 | chore: add prettier config)',
        ],
      },
    },
  ],
  rules: {
    'header-match-task-pattern': [2, 'always'],
    'type-enum': [2, 'always', ['feat', 'fix', 'chore', 'docs', 'style', 'refactor', 'test', 'ci']],
    'type-case': [2, 'always', 'lower-case'],
    'type-empty': [2, 'never'],
    'subject-empty': [2, 'never'],
    'subject-full-stop': [2, 'never', '.'],
    'header-max-length': [2, 'always', 100],
    'body-leading-blank': [2, 'always'],
  },
};
